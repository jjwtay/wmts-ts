import {
  type LevelTile,
  type TileGrid,
  tileBox,
  tilesAround,
  webMercatorQuad,
} from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

/** Its levels have names, and other numbers of columns and rows. */
const odd: TileGrid = {
  id: "odd",
  crs: "EPSG:28992",
  levels: [
    { id: "one", resolution: 10, corner: [1000, 9000], tileSize: [100, 50], size: [1, 1] },
    { id: "far", resolution: 3, corner: [1000, 9000], tileSize: [200, 100], size: [3, 2] },
  ],
};

const namesOf = (tiles: readonly LevelTile[]): readonly string[] =>
  tiles.map(({ level, column, row }) => `${level}/${column}/${row}`);

describe("tilesAround", () => {
  it("gives the eight tiles around one, from the north-west to the south-east", () => {
    const tiles = tilesAround(webMercatorQuad, { level: "5", column: 16, row: 10 });
    expectTypeOf(tiles).toEqualTypeOf<readonly LevelTile[]>();
    expect(namesOf(tiles)).toEqual([
      "5/15/9",
      "5/16/9",
      "5/17/9",
      "5/15/10",
      "5/17/10",
      "5/15/11",
      "5/16/11",
      "5/17/11",
    ]);
  });

  it("takes z, x and y too", () => {
    expect(tilesAround(webMercatorQuad, { z: 5, x: 16, y: 10 })).toEqual(
      tilesAround(webMercatorQuad, { level: "5", column: 16, row: 10 }),
    );
    expect(namesOf(tilesAround(odd, { z: 1, x: 0, y: 0 }))).toEqual([
      "far/1/0",
      "far/0/1",
      "far/1/1",
    ]);
  });

  it("stays inside of the grid", () => {
    expect(namesOf(tilesAround(odd, { level: "far", column: 2, row: 1 }))).toEqual([
      "far/1/0",
      "far/2/0",
      "far/1/1",
    ]);
    expect(tilesAround(odd, { level: "one", column: 0, row: 0 })).toEqual([]);
  });

  it("gives tiles that have a box", () => {
    const tile = { z: 1, x: 1, y: 0 };
    const [west, south, east] = tileBox(odd, tile);
    const below = tilesAround(odd, tile).find(({ column, row }) => column === 1 && row === 1);
    expect(below && tileBox(odd, below)).toEqual([west, south - 300, east, south]);
  });

  it.each([
    { level: "2", column: 0, row: 0 },
    { level: "far", column: 3, row: 0 },
    { level: "far", column: 0.5, row: 0 },
    { z: 1, x: -1, y: 0 },
  ])("gives nothing around a tile that is not in the grid: %o", (tile) => {
    expect(tilesAround(odd, tile)).toEqual([]);
  });
});
