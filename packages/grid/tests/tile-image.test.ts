import {
  type BoundingBox,
  nasaArctic,
  tileBox,
  type TileGrid,
  tileImage,
  webMercatorQuad,
} from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

/** Its tiles are not square, and each level has its own size of them. */
const odd: TileGrid = {
  id: "odd",
  crs: "EPSG:28992",
  levels: [
    { id: "far", resolution: 10, corner: [1000, 9000], tileSize: [100, 50], size: [3, 2] },
    { id: "near", resolution: 3, corner: [1200, 8000], tileSize: [200, 3], size: [4, 5] },
  ],
};

describe("tileImage", () => {
  it("gives the box of the tile, its system, and the size of its level", () => {
    const image = tileImage(odd, { level: "far", column: 2, row: 1 });
    expectTypeOf(image.bbox).toEqualTypeOf<BoundingBox>();
    expect(image).toEqual({
      crs: "EPSG:28992",
      bbox: [3000, 8000, 4000, 8500],
      width: 100,
      height: 50,
    });
    expect(tileImage(odd, { z: 1, x: 0, y: 0 })).toMatchObject({ width: 200, height: 3 });
  });

  it("has the box of tileBox", () => {
    const tile = { z: 5, x: 16, y: 10 };
    expect(tileImage(webMercatorQuad, tile).bbox).toEqual(tileBox(webMercatorQuad, tile));
  });

  it("is larger for screens with more pixels, and the box stays", () => {
    const tile = { z: 2, x: 1, y: 1 };
    expect(tileImage(nasaArctic, tile, 2)).toEqual({
      ...tileImage(nasaArctic, tile),
      width: 1024,
      height: 1024,
    });
  });

  it("has whole pixels, and at least one", () => {
    const tile = { level: "near", column: 0, row: 0 };
    expect(tileImage(odd, tile, 1.25)).toMatchObject({ width: 250, height: 4 });
    expect(tileImage(odd, tile, 1.1)).toMatchObject({ width: 220, height: 3 });
    expect(tileImage(odd, tile, 0.1)).toMatchObject({ width: 20, height: 1 });
  });

  it("refuses a tile that is not in the grid, as tileBox does", () => {
    expect(() => tileImage(odd, { z: 0, x: 3, y: 0 })).toThrow(
      new RangeError('Level "far" of "odd" has 3 columns and 2 rows, and no tile 3, 0'),
    );
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])("refuses a pixelRatio of %d", (ratio) => {
    expect(() => tileImage(odd, { z: 0, x: 0, y: 0 }, ratio)).toThrow(
      new RangeError(`pixelRatio has to be more than 0, got ${ratio}`),
    );
  });
});
