import { webMercatorQuad } from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  getFeatureInfoUrl,
  type GetFeatureInfoOptions,
  type KvpTileSource,
  type RestTileSource,
} from "../src/index.js";

const kvp: KvpTileSource = {
  grid: webMercatorQuad,
  url: "/wmts",
  layer: "roads",
  format: "image/png",
};
const rest: RestTileSource = {
  grid: webMercatorQuad,
  template: "/{TileMatrix}/{TileRow}/{TileCol}.png",
  infoTemplates: { "text/xml": "/{TileMatrix}/{TileRow}/{TileCol}/{J}/{I}.xml" },
};
const options: GetFeatureInfoOptions = {
  tile: { z: 5, x: 16, y: 10 },
  i: 120,
  j: 80,
  infoFormat: "text/xml",
};
const QUERY =
  "SERVICE=WMTS&REQUEST=GetFeatureInfo&VERSION=1.0.0&LAYER=roads&STYLE=&FORMAT=image%2Fpng&TILEMATRIXSET=WebMercatorQuad&TILEMATRIX=5&TILEROW=10&TILECOL=16&I=120&J=80&INFOFORMAT=text%2Fxml";

describe("getFeatureInfoUrl", () => {
  it("asks for a pixel of a tile, with parameters", () => {
    const url = getFeatureInfoUrl(kvp, options);
    expectTypeOf(url).toEqualTypeOf<string | undefined>();
    expect(url).toBe(`/wmts?${QUERY}`);
  });

  it("asks with the template for the format", () => {
    expect(getFeatureInfoUrl(rest, options)).toBe("/5/10/16/80/120.xml");
  });

  it("asks with parameters when there is no template for the format", () => {
    const source = { ...rest, infoTemplates: {}, layer: "roads", format: "image/png" };
    expect(getFeatureInfoUrl({ ...source, infoUrl: "/info" }, options)).toBe(`/info?${QUERY}`);
  });

  it("can ask another URL than that of the tiles", () => {
    expect(getFeatureInfoUrl({ ...kvp, infoUrl: "/info" }, options)).toBe(`/info?${QUERY}`);
  });

  it("says what the source does not have", () => {
    expect(() => getFeatureInfoUrl(rest, { ...options, infoFormat: "text/html" })).toThrow(
      'The source has no template for "text/html", and no "infoUrl" with a "layer" and a "format"',
    );
    expect(() =>
      getFeatureInfoUrl({ ...rest, infoTemplates: {}, infoUrl: "/info" }, options),
    ).toThrow('no "infoUrl" with a "layer" and a "format"');
  });

  it("rounds a position between two pixels down", () => {
    expect(getFeatureInfoUrl(rest, { ...options, i: 0.9, j: 255.5 })).toBe("/5/10/16/255/0.xml");
  });

  it.each([
    { i: 256, j: 0 },
    { i: 0, j: -1 },
    { i: Number.NaN, j: 0 },
  ])("refuses a pixel outside of the tile: %o", (pixel) => {
    expect(() => getFeatureInfoUrl(rest, { ...options, ...pixel })).toThrow(RangeError);
  });

  it("gives undefined for a tile that the layer does not have", () => {
    expect(getFeatureInfoUrl(kvp, { ...options, tile: { z: 0, x: 1, y: 0 } })).toBeUndefined();
    expect(getFeatureInfoUrl({ ...kvp, limits: {} }, options)).toBeUndefined();
    const here = { columns: [16, 16], rows: [10, 10] } as const;
    const there = { columns: [0, 1], rows: [10, 10] } as const;
    expect(getFeatureInfoUrl({ ...kvp, limits: { "5": [there, here] } }, options)).toBeDefined();
    expect(getFeatureInfoUrl({ ...kvp, limits: { "5": [there] } }, options)).toBeUndefined();
  });
});
