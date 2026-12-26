import { type BoundingBox, tileBox, type TileGrid, webMercatorQuad } from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

/** Its scales do not double, its tiles are not square, and its levels have names. */
const odd: TileGrid = {
  id: "odd",
  crs: "EPSG:28992",
  levels: [
    { id: "far", resolution: 10, corner: [1000, 9000], tileSize: [100, 50], size: [3, 2] },
    { id: "near", resolution: 3, corner: [1200, 8000], tileSize: [200, 100], size: [4, 5] },
  ],
};

describe("tileBox", () => {
  it("counts the columns to the east and the rows to the south", () => {
    const box = tileBox(odd, { level: "far", column: 2, row: 1 });
    expectTypeOf(box).toEqualTypeOf<BoundingBox>();
    expect(box).toEqual([3000, 8000, 4000, 8500]);
  });

  it("takes the corner, resolution and tile size of each level", () => {
    expect(tileBox(odd, { level: "near", column: 0, row: 0 })).toEqual([1200, 7700, 1800, 8000]);
  });

  it("gives neighbors the very same edge", () => {
    for (let column = 0; column < 1000; column += 1) {
      const tile = { level: "17", column, row: column };
      const [, south, east] = tileBox(webMercatorQuad, tile);
      const next = tileBox(webMercatorQuad, { ...tile, column: column + 1, row: column + 1 });
      expect([next[0], next[3]]).toEqual([east, south]);
    }
  });

  it("takes z, x and y too", () => {
    expect(tileBox(webMercatorQuad, { z: 5, x: 16, y: 10 })).toEqual(
      tileBox(webMercatorQuad, { level: "5", column: 16, row: 10 }),
    );
    expect(tileBox(odd, { z: 1, x: 0, y: 0 })).toEqual([1200, 7700, 1800, 8000]);
  });

  it("says what the grid does not have", () => {
    expect(() => tileBox(odd, { level: "2", column: 0, row: 0 })).toThrow(
      'The grid "odd" has no level "2"',
    );
    expect(() => tileBox(odd, { z: 2, x: 0, y: 0 })).toThrow('The grid "odd" has no z 2');
    expect(() => tileBox(odd, { z: 0, x: 3, y: 0 })).toThrow(
      'Level "far" of "odd" has 3 columns and 2 rows, and no tile 3, 0',
    );
  });

  it.each([
    { level: "2", column: 0, row: 0 },
    { level: "far", column: 3, row: 0 },
    { level: "far", column: 0, row: 2 },
    { level: "far", column: -1, row: 0 },
    { level: "far", column: 0.5, row: 0 },
    { level: "far", column: 0, row: Number.NaN },
  ])("refuses a tile that is not in the grid: %o", (tile) => {
    expect(() => tileBox(odd, tile)).toThrow(RangeError);
  });
});
