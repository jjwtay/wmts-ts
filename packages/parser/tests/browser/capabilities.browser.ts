/** Runs in a real browser, with `npm run test:browser`: its `DOMParser` is not that of the other tests. */
import { domParserAdapter } from "@xmlez/adapter-domparser";
import { saxAdapter } from "@xmlez/adapter-sax";
import { describe, expect, it } from "vitest";

import { buildCapabilities, parseCapabilities, parseException } from "../../src/index.js";
import { WHOLE } from "../helpers/capabilities-xml.js";
import { xmldomAdapter } from "../helpers/xmldom-adapter.js";

describe("in a browser", () => {
  it("capabilities are read as elsewhere, and written", () => {
    const capabilities = parseCapabilities(WHOLE, domParserAdapter, { errors: "throw" });
    expect(capabilities).toEqual(parseCapabilities(WHOLE, xmldomAdapter));
    expect(capabilities).toEqual(parseCapabilities(WHOLE, saxAdapter));
    const built = buildCapabilities(capabilities, domParserAdapter);
    expect(parseCapabilities(built, domParserAdapter, { errors: "throw" })).toEqual(capabilities);
  });

  it("an exception is read", () => {
    const xml = `<ExceptionReport xmlns="http://www.opengis.net/ows/1.1"><Exception exceptionCode="A">b</Exception></ExceptionReport>`;
    expect(parseException(xml, domParserAdapter)).toEqual([{ code: "A", texts: ["b"] }]);
  });
});
