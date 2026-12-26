import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseException, type ServerException, ServerExceptionError } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const report = (content: string, namespace = "http://www.opengis.net/ows/1.1"): string =>
  `<?xml version="1.0"?><ows:ExceptionReport xmlns:ows="${namespace}" version="1.0.0">${content}</ows:ExceptionReport>`;

describe.each(ADAPTERS)("parseException with %s", (_name, adapter) => {
  it("reads each exception, with its code, locator and texts", () => {
    const xml = report(
      `<ows:Exception exceptionCode="TileOutOfRange" locator="TILECOL"><ows:ExceptionText> too far </ows:ExceptionText><ows:ExceptionText>3</ows:ExceptionText></ows:Exception><ows:Exception exceptionCode="B"/>`,
    );
    const exceptions = parseException(xml, adapter);
    expectTypeOf(exceptions).toEqualTypeOf<readonly ServerException[]>();
    expect(exceptions).toEqual([
      { code: "TileOutOfRange", locator: "TILECOL", texts: ["too far", "3"] },
      { code: "B", texts: [] },
    ]);
  });

  it("reads one without a version, and with the text right in it, as a server in France writes it", () => {
    const xml = `<ExceptionReport xmlns="http://www.opengis.net/ows/1.1"><Exception exceptionCode="InvalidParameterValue" >Layer NOPE unknown</Exception></ExceptionReport>`;
    expect(parseException(xml, adapter)).toEqual([
      { code: "InvalidParameterValue", texts: ["Layer NOPE unknown"] },
    ]);
  });

  it.each(["http://www.opengis.net/ows", "http://www.opengis.net/ows/2.0"])(
    "reads those of %s",
    (namespace) => {
      const xml = report('<ows:Exception exceptionCode="A"/>', namespace);
      expect(parseException(xml, adapter)).toEqual([{ code: "A", texts: [] }]);
    },
  );

  it("reads those of WMS, which a proxy in front of a server can give", () => {
    const xml = `<ServiceExceptionReport xmlns="http://www.opengis.net/ogc"><ServiceException code="A" locator="b"> not
 found </ServiceException></ServiceExceptionReport>`;
    expect(parseException(xml, adapter)).toEqual([
      { code: "A", locator: "b", texts: ["not\n found"] },
    ]);
  });

  it("throws for another document", () => {
    expect(() => parseException("<html/>", adapter)).toThrow(XmlDataError);
    expect(() => parseException("<html/>", adapter)).toThrow(/<html>/);
  });
});

describe("ServerExceptionError", () => {
  it("says what the server says", () => {
    const exceptions = [{ code: "A", texts: ["one", "two"] }, { texts: ["three"] }, { texts: [] }];
    const error = new ServerExceptionError(exceptions);
    expect(error).toBeInstanceOf(XmlDataError);
    expect(error.name).toBe("ServerExceptionError");
    expect(error.exceptions).toBe(exceptions);
    expect(error.message).toContain("the server reports an error: A: one, two; three");
    expect(new ServerExceptionError([]).message).toContain("does not say which");
  });
});
