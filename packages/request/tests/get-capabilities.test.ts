import { describe, expect, it } from "vitest";

import { getCapabilitiesUrl } from "../src/index.js";

const QUERY = "SERVICE=WMTS&REQUEST=GetCapabilities&ACCEPTVERSIONS=1.0.0";

describe("getCapabilitiesUrl", () => {
  it.each([
    ["https://example.com/wmts", `https://example.com/wmts?${QUERY}`],
    ["/wmts?map=/a.map&request=GetTile&version=1.0.0#top", `/wmts?map=/a.map&${QUERY}`],
    [{ href: "https://example.com/wmts?" }, `https://example.com/wmts?${QUERY}`],
  ])("adds its parameters to %s", (base, url) => {
    expect(getCapabilitiesUrl(base)).toBe(url);
  });

  it("has other parameters, which replace its own", () => {
    expect(getCapabilitiesUrl("/wmts", { params: { key: "a b", acceptversions: "1.0" } })).toBe(
      "/wmts?SERVICE=WMTS&REQUEST=GetCapabilities&key=a%20b&acceptversions=1.0",
    );
  });
});
