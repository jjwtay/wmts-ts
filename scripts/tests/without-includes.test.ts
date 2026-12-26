import { describe, expect, it } from "vitest";

import { withoutIncludes } from "../generate/without-includes.ts";

describe("withoutIncludes", () => {
  it("leaves out every include, and nothing else", () => {
    const schema = `<xs:schema><xs:include schemaLocation="a.xsd"/><xs:import namespace="n"/><xs:include
      schemaLocation="b.xsd"><xs:annotation/></xs:include><xs:element name="include"/></xs:schema>`;
    expect(withoutIncludes(schema, "a")).toBe(
      '<xs:schema><xs:import namespace="n"/><xs:element name="include"/></xs:schema>',
    );
  });

  it("says when there is none, so that the target does not outlive its reason", () => {
    expect(() => withoutIncludes("<schema/>", "http://example.com/a.xsd")).toThrow(
      "http://example.com/a.xsd has no includes to leave out",
    );
  });
});
