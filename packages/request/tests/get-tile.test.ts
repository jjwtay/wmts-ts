import { nasaArctic, webMercatorQuad } from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

import {
  getTileUrl,
  type KvpTileSource,
  type RestTileSource,
  type TileLimits,
  type TileSource,
} from "../src/index.js";

const tile = { z: 5, x: 16, y: 10 };
const rest: RestTileSource = {
  grid: webMercatorQuad,
  template:
    "https://example.com/roads/{Style}/{TileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}.png",
  style: "night",
};
const kvp: KvpTileSource = {
  grid: webMercatorQuad,
  url: "https://example.com/wmts",
  layer: "roads",
  format: "image/png",
};
const KVP =
  "SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=roads&STYLE=&FORMAT=image%2Fpng&TILEMATRIXSET=WebMercatorQuad&TILEMATRIX=5&TILEROW=10&TILECOL=16";

describe("getTileUrl with a template", () => {
  it("fills in the template", () => {
    const url = getTileUrl(rest, tile);
    expectTypeOf(url).toEqualTypeOf<string | undefined>();
    expect(url).toBe("https://example.com/roads/night/WebMercatorQuad/5/10/16.png");
    expect(getTileUrl(rest, { level: "5", column: 16, row: 10 })).toBe(url);
  });

  it("takes the names of variables in any case, as GeoServer writes {style}", () => {
    const template = "/{layer}/{style}/{tilematrixset}/{TILEMATRIX}/{TileRow}/{TileCol}";
    expect(getTileUrl({ ...rest, template, layer: "a:b" }, tile)).toBe(
      "/a:b/night/WebMercatorQuad/5/10/16",
    );
  });

  it("escapes what would change the path, but not what a path can have", () => {
    const source = { ...rest, style: "a/b?c, d:e", template: "/{Style}/{TileMatrix}" };
    expect(getTileUrl(source, tile)).toBe("/a%2Fb%3Fc,%20d:e/5");
  });

  it("does not read a value as another variable or pattern", () => {
    expect(getTileUrl({ ...rest, style: "$&{TileRow}", template: "/{Style}" }, tile)).toBe(
      "/%24%26%7BTileRow%7D",
    );
  });

  it("has the values of dimensions, whatever the case of their names", () => {
    const template = "/{Time}/{TileMatrix}/{TileRow}/{TileCol}";
    expect(getTileUrl({ ...rest, template, dimensions: { time: "2026-01-01" } }, tile)).toBe(
      "/2026-01-01/5/10/16",
    );
  });

  it("has the name of the grid on the server, when that is another one", () => {
    const source = { ...rest, template: "/{TileMatrixSet}", matrixSet: "GoogleMapsCompatible" };
    expect(getTileUrl(source, tile)).toBe("/GoogleMapsCompatible");
  });

  it("adds other parameters", () => {
    expect(getTileUrl({ ...rest, template: "/{TileMatrix}", params: { key: "a&b" } }, tile)).toBe(
      "/5?key=a%26b",
    );
    expect(
      getTileUrl({ ...rest, template: "/{TileMatrix}?format=x", params: { key: 1 } }, tile),
    ).toBe("/5?format=x&key=1");
  });

  it("says which variable has no value", () => {
    expect(() => getTileUrl({ ...rest, template: "/{Time}/{TileMatrix}" }, tile)).toThrow(
      'The template has {Time}, and the source has no value for it: add it to "dimensions"',
    );
    expect(() => getTileUrl({ grid: webMercatorQuad, template: "/{Style}" }, tile)).toThrow(
      'The template has {Style}, and the source has no value for it: add "style"',
    );
  });
});

describe("getTileUrl with parameters", () => {
  it("writes the request", () => {
    expect(getTileUrl(kvp, tile)).toBe(`https://example.com/wmts?${KVP}`);
  });

  it("keeps the query of the server, apart from what the request has", () => {
    expect(getTileUrl({ ...kvp, url: "/wmts?map=/a.map&service=WMTS&" }, tile)).toBe(
      `/wmts?map=/a.map&${KVP}`,
    );
  });

  it("has the style, the dimensions and other parameters", () => {
    const source = {
      ...kvp,
      style: "a b",
      dimensions: { Time: "2026-01-01", Elevation: "5" },
      params: { apikey: "x", tilematrixset: "PM" },
    };
    expect(getTileUrl(source, tile)).toBe(
      "https://example.com/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=roads&STYLE=a%20b&FORMAT=image%2Fpng&TILEMATRIX=5&TILEROW=10&TILECOL=16&Time=2026-01-01&Elevation=5&apikey=x&tilematrixset=PM",
    );
  });
});

describe.each<[string, TileSource]>([
  ["a template", { ...rest, template: "/{TileMatrix}/{TileRow}/{TileCol}" }],
  ["parameters", kvp],
])("getTileUrl past the edge, with %s", (_name, source) => {
  it("gives undefined for a tile that the grid does not have", () => {
    expect(getTileUrl(source, { z: 1, x: 2, y: 0 })).toBeUndefined();
    expect(getTileUrl(source, { z: 30, x: 0, y: 0 })).toBeUndefined();
    expect(getTileUrl(source, { level: "a", column: 0, row: 0 })).toBeUndefined();
  });

  it("gives undefined for a tile that the layer does not have", () => {
    const limited = { ...source, limits: { "5": { columns: [16, 17], rows: [10, 10] } } } as const;
    expect(getTileUrl(limited, tile)).toBeDefined();
    expect(getTileUrl(limited, { z: 5, x: 17, y: 10 })).toBeDefined();
    expect(getTileUrl(limited, { z: 5, x: 15, y: 10 })).toBeUndefined();
    expect(getTileUrl(limited, { z: 5, x: 18, y: 10 })).toBeUndefined();
    expect(getTileUrl(limited, { z: 5, x: 16, y: 9 })).toBeUndefined();
    expect(getTileUrl(limited, { z: 5, x: 16, y: 11 })).toBeUndefined();
    // A level without limits is not one of the layer.
    expect(getTileUrl(limited, { z: 4, x: 8, y: 5 })).toBeUndefined();
  });

  it("gives the tiles of each part of a level, and undefined between them", () => {
    // As NASA has it for what crosses 180 degrees: a part on both sides of the map.
    const parts = [
      { columns: [0, 1], rows: [4, 20] },
      { columns: [30, 31], rows: [4, 10] },
    ] as const;
    const limited: TileSource = { ...source, limits: { "5": parts, "6": [] } };
    const has = (x: number, y: number): boolean =>
      getTileUrl(limited, { z: 5, x, y }) !== undefined;
    expect([has(0, 4), has(1, 20), has(30, 4), has(31, 10)]).toEqual([true, true, true, true]);
    expect([has(2, 4), has(16, 10), has(29, 10)]).toEqual([false, false, false]);
    // The rows of one part are not those of the other.
    expect(has(30, 11)).toBe(false);
    expect(getTileUrl(limited, { z: 6, x: 0, y: 0 })).toBeUndefined();
  });
});

describe("TileSource", () => {
  it("is the same after JSON, so it can be kept or sent", () => {
    const source: TileSource = { ...kvp, grid: nasaArctic, limits: {} };
    expect(JSON.parse(JSON.stringify(source))).toEqual(source);
  });

  it("has one part of a level, or a list of them", () => {
    type Limits = NonNullable<TileSource["limits"]>[string];
    expectTypeOf<Limits>().toEqualTypeOf<TileLimits | readonly TileLimits[]>();
  });

  it("has a template or a URL for tiles, and not both", () => {
    expectTypeOf<RestTileSource & { url: string }>().not.toExtend<TileSource>();
    expectTypeOf<Omit<KvpTileSource, "layer">>().not.toExtend<TileSource>();
  });
});
