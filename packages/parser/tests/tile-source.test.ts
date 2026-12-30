import { getFeatureInfoUrl, getTileUrl, type TileSource } from "@wmts-ts/request";
import { fastXmlParserAdapter as adapter } from "@xmlez/adapter-fast-xml-parser";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  parseCapabilities,
  tileGridOf,
  tileSourceOf,
  type TileSourceOptions,
} from "../src/index.js";
import {
  capabilitiesXml,
  matrixSet,
  MERCATOR,
  OPERATIONS,
  RIVERS,
  ROADS,
  TILES,
  WHOLE,
} from "./helpers/capabilities-xml.js";

const capabilities = parseCapabilities(WHOLE, adapter);
const tile = { z: 1, x: 1, y: 1 };
const urlOf = (layer: string, options: Partial<TileSourceOptions> = {}, xml = WHOLE) =>
  getTileUrl(
    tileSourceOf(parseCapabilities(xml, adapter), layer, { grid: "PM", ...options }),
    tile,
  );

/** Limits of one tile of a level. */
const part = (level: string, row: number, column: number): string =>
  `<TileMatrixLimits><TileMatrix>PM:${level}</TileMatrix><MinTileRow>${row}</MinTileRow><MaxTileRow>${row}</MaxTileRow><MinTileCol>${column}</MinTileCol><MaxTileCol>${column}</MaxTileCol></TileMatrixLimits>`;

describe("tileSourceOf", () => {
  it("takes the template with the defaults of the document", () => {
    const source = tileSourceOf(capabilities, "roads", { grid: "PM" });
    expectTypeOf(source).toEqualTypeOf<TileSource>();
    expect(source).toMatchObject({
      grid: { id: "PM" },
      template: `${TILES}/{Time}/{TileMatrix}/{TileRow}/{TileCol}.png`,
      layer: "roads",
      style: "night",
      format: "image/png",
      dimensions: { Time: "2026-01-02" },
    });
    expect(getTileUrl(source, tile)).toBe(`${TILES}/2026-01-02/PM:1/1/1.png`);
    expect(JSON.parse(JSON.stringify(source))).toEqual(source);
  });

  it("has the tiles of the layer only", () => {
    const source = tileSourceOf(capabilities, "roads", { grid: "PM" });
    expect(source.limits).toEqual({ "PM:1": { columns: [0, 1], rows: [1, 1] } });
    expect(getTileUrl(source, { z: 1, x: 1, y: 0 })).toBeUndefined();
    expect(getTileUrl(source, { z: 0, x: 0, y: 0 })).toBeUndefined();
  });

  it("has all parts of a level that has several limits, as NASA writes them", () => {
    const link = `PM</TileMatrixSet><TileMatrixSetLimits>${part("1", 0, 0)}${part("0", 0, 0)}${part("1", 1, 1)}</TileMatrixSetLimits>`;
    const xml = capabilitiesXml(RIVERS.replace("PM</TileMatrixSet>", link) + MERCATOR);
    const source = tileSourceOf(parseCapabilities(xml, adapter), "rivers", { grid: "PM" });
    expect(source.limits).toEqual({
      "PM:0": { columns: [0, 0], rows: [0, 0] },
      "PM:1": [
        { columns: [0, 0], rows: [0, 0] },
        { columns: [1, 1], rows: [1, 1] },
      ],
    });
    expect(getTileUrl(source, { z: 1, x: 0, y: 0 })).toBeDefined();
    expect(getTileUrl(source, { z: 1, x: 1, y: 1 })).toBeDefined();
    expect(getTileUrl(source, { z: 1, x: 1, y: 0 })).toBeUndefined();
    expect(JSON.parse(JSON.stringify(source))).toEqual(source);
  });

  it("takes another style, format and time", () => {
    expect(urlOf("roads", { format: "image/jpeg", style: "day" })).toBe(
      `${TILES}/day/PM/PM:1/1/1.jpg`,
    );
    expect(urlOf("roads", { dimensions: { time: "2026-01-01" } })).toBe(
      `${TILES}/2026-01-01/PM:1/1/1.png`,
    );
  });

  it("asks with parameters when there is no template, or when told to", () => {
    expect(urlOf("rivers")).toBe(
      "https://example.com/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=rivers&STYLE=&FORMAT=image%2Fpng&TILEMATRIXSET=PM&TILEMATRIX=PM%3A1&TILEROW=1&TILECOL=1",
    );
    expect(urlOf("roads", { encoding: "kvp" })).toMatch(
      /^https:\/\/example\.com\/wmts\?.*STYLE=night&.*&Time=2026-01-02$/,
    );
  });

  it("takes a URL that does not say its encoding as one for parameters", () => {
    const operations = OPERATIONS.replaceAll(/<ows:Constraint.*?<\/ows:Constraint>/g, "").replace(
      '<ows:Get xlink:href="https://example.com/rest/"></ows:Get>',
      "",
    );
    const xml = capabilitiesXml(RIVERS + MERCATOR, operations);
    expect(urlOf("rivers", {}, xml)).toMatch(/^https:\/\/example\.com\/wmts\?/);
  });

  it("asks for feature info with a template, or with parameters", () => {
    const options = { tile, i: 3, j: 4, infoFormat: "text/xml" };
    const source = tileSourceOf(capabilities, "roads", { grid: "PM" });
    expect(getFeatureInfoUrl(source, options)).toBe(`${TILES}/PM:1/1/1/4/3.xml`);
    expect(getFeatureInfoUrl(source, { ...options, infoFormat: "text/html" })).toMatch(
      /^https:\/\/example\.com\/info\?.*&I=3&J=4&INFOFORMAT=text%2Fhtml$/,
    );
    const kvp = tileSourceOf(capabilities, "roads", { grid: "PM", encoding: "kvp" });
    expect(getFeatureInfoUrl(kvp, options)).toMatch(/^https:\/\/example\.com\/info\?/);
  });

  it("takes a grid that was made with options", () => {
    const xml = capabilitiesXml(
      RIVERS.replace("PM", "F") + matrixSet("F", "IGNF:WGS84G", "-180 90"),
    );
    const other = parseCapabilities(xml, adapter);
    const grid = tileGridOf(other, "F", { axisOrder: "east-north", metersPerUnit: 1 });
    expect(tileSourceOf(other, "rivers", { grid }).grid).toBe(grid);
  });

  it("leaves out a template whose dimension has no value, when there is another", () => {
    const xml = WHOLE.replace("<Default>2026-01-02</Default>", "");
    expect(urlOf("roads", {}, xml)).toBe(`${TILES}/PM:1/1/1.png`);
  });

  it.each<[string, string, Partial<TileSourceOptions>, string]>([
    ["layer", "road", {}, 'There is no layer "road", only "roads", "rivers"'],
    ["grid", "roads", { grid: "X" }, 'The layer "roads" has no tile matrix set "X", only "PM"'],
    ["style", "roads", { style: "x" }, 'The layer "roads" has no style "x", only "day", "night"'],
    [
      "format",
      "roads",
      { format: "image/gif" },
      'The layer "roads" has no format "image/gif", only "image/png", "image/jpeg"',
    ],
    [
      "dimension",
      "roads",
      { dimensions: { Tme: "x" } },
      'The layer "roads" has no dimension "Tme", only "Time"',
    ],
    ["template", "rivers", { encoding: "rest" }, 'The layer "rivers" has no template for'],
  ])("says what there is when the document has no such %s", (_what, layer, options, message) => {
    expect(() => urlOf(layer, options)).toThrow(message);
  });

  it("says when there is no way to ask", () => {
    const xml = capabilitiesXml(ROADS + RIVERS + MERCATOR, "");
    expect(() => urlOf("rivers", {}, xml)).toThrow("no URL for GetTile with parameters");
    expect(urlOf("roads", {}, xml)).toBeDefined();
  });
});
