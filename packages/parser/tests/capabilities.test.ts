import type { Capabilities, Layer } from "@wmts-ts/wmts100";
import { XmlDataError, type XmlReadReport } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  buildCapabilities,
  layersOf,
  parseCapabilities,
  ServerExceptionError,
} from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml, MERCATOR, RIVERS, ROADS, WHOLE } from "./helpers/capabilities-xml.js";

const UNNAMED = "<Layer><Format>image/png</Format></Layer>";
const namesOf = (capabilities: Capabilities): readonly string[] =>
  layersOf(capabilities).map(({ Identifier }) => Identifier.value);

describe.each(ADAPTERS)("capabilities with %s", (_name, adapter) => {
  it("reads the document as it is", () => {
    const capabilities = parseCapabilities(WHOLE, adapter, { errors: "throw" });
    expectTypeOf(capabilities).toEqualTypeOf<Capabilities>();
    expect(capabilities.version).toBe("1.0.0");
    expect(capabilities.Contents?.TileMatrixSet).toMatchObject([
      {
        Identifier: { value: "PM" },
        SupportedCRS: "urn:ogc:def:crs:EPSG:6.18:3:3857",
        TileMatrix: [{ TileWidth: 256 }, { MatrixWidth: 2 }],
      },
    ]);
  });

  it("gives the layers", () => {
    const layers = layersOf(parseCapabilities(WHOLE, adapter));
    expectTypeOf(layers).toEqualTypeOf<readonly Layer[]>();
    expect(layers).toMatchObject([
      { kind: "Layer", Identifier: { value: "roads" }, Format: ["image/png", "image/jpeg"] },
      { kind: "Layer", Identifier: { value: "rivers" } },
    ]);
  });

  it("gives the layers in other layers after them, and none without contents", () => {
    const xml = capabilitiesXml(ROADS.replace("<Style>", `${RIVERS}<Style>`));
    expect(namesOf(parseCapabilities(xml, adapter))).toEqual(["roads", "rivers"]);
    const empty = xml.replace(/<Contents>.*<\/Contents>/s, "");
    expect(layersOf(parseCapabilities(empty, adapter))).toEqual([]);
  });

  it("leaves out what it cannot read, and reports it", () => {
    const reports: XmlReadReport[] = [];
    const xml = capabilitiesXml(`${UNNAMED}${ROADS}<x:Extra xmlns:x="urn:x"/>${MERCATOR}`);
    const capabilities = parseCapabilities(xml, adapter, {
      onReport: (report) => reports.push(report),
    });
    expect(namesOf(capabilities)).toEqual(["roads"]);
    expect(reports.map(({ name }) => name).toSorted()).toEqual([
      "{http://www.opengis.net/wmts/1.0}Layer",
      "{urn:x}Extra",
    ]);
    expect(() => parseCapabilities(xml, adapter)).not.toThrow();
  });

  it("counts the elements of one name in the path of a report", () => {
    const paths: string[] = [];
    const xml = capabilitiesXml(
      ROADS.replace("<ows:Identifier>", "<ows:BoundingBox/><ows:Identifier>"),
    );
    parseCapabilities(xml, adapter, { onReport: ({ path }) => paths.push(path) });
    expect(paths).toEqual(["/Capabilities/Contents/Layer[0]/BoundingBox[0]"]);
  });

  it("throws at the first error when asked to", () => {
    const xml = capabilitiesXml(UNNAMED);
    expect(() => parseCapabilities(xml, adapter, { errors: "throw" })).toThrow(XmlDataError);
  });

  it("throws for another document", () => {
    expect(() => parseCapabilities("<html><body/></html>", adapter)).toThrow(XmlDataError);
  });

  it("throws what the server says in place of capabilities", () => {
    const xml = `<ExceptionReport xmlns="http://www.opengis.net/ows/1.1"><Exception exceptionCode="NoApplicableCode">Closed</Exception></ExceptionReport>`;
    expect(() => parseCapabilities(xml, adapter)).toThrow(ServerExceptionError);
    expect(() => parseCapabilities(xml, adapter)).toThrow("NoApplicableCode: Closed");
  });

  it("writes a document that is read back the same", () => {
    const capabilities = parseCapabilities(WHOLE, adapter);
    const xml = buildCapabilities(capabilities, adapter);
    expect(xml).toMatch(/^<Capabilities /);
    expect(xml).toContain("<Layer>");
    expect(parseCapabilities(xml, adapter, { errors: "throw" })).toEqual(capabilities);
  });
});
