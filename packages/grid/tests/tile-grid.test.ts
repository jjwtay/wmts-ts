import { nasaArctic, tileBox, tileGrid, type TileGridOptions } from "@wmts-ts/grid";
import { describe, expect, it } from "vitest";

const world: TileGridOptions = {
  id: "world",
  crs: "CRS:84",
  bounds: [-180, -90, 180, 90],
  tileSize: [256, 256],
  levels: 3,
};

describe("tileGrid", () => {
  it("starts with one row or column of tiles, and doubles from there", () => {
    const corner = [-180, 90];
    const tileSize = [256, 256];
    expect(tileGrid(world)).toEqual({
      id: "world",
      crs: "CRS:84",
      levels: [
        { id: "0", resolution: 180 / 256, corner, tileSize, size: [2, 1] },
        { id: "1", resolution: 90 / 256, corner, tileSize, size: [4, 2] },
        { id: "2", resolution: 45 / 256, corner, tileSize, size: [8, 4] },
      ],
    });
  });

  it("covers bounds that do not fit the tiles, past their east and south", () => {
    const grid = tileGrid({ ...world, bounds: [0, 0, 100, 250], levels: 2 });
    expect(grid.levels.map(({ size }) => size)).toEqual([
      [1, 3],
      [2, 5],
    ]);
    expect(tileBox(grid, { level: "1", column: 1, row: 4 })).toEqual([50, 0, 100, 50]);
    expect(tileBox(grid, { level: "0", column: 0, row: 2 })).toEqual([0, -50, 100, 50]);
  });

  it("has no tiles more for the noise of floating point", () => {
    const grid = tileGrid({ ...world, bounds: [0, 0, 0.1 + 0.2, 0.1] });
    expect(grid.levels[0]?.size).toEqual([3, 1]);
  });

  it("fits tiles that are not square", () => {
    const grid = tileGrid({ ...world, bounds: [0, 0, 400, 100], tileSize: [200, 100], levels: 1 });
    expect(grid.levels[0]).toMatchObject({ resolution: 1, size: [2, 1] });
  });

  it("names its first level after `firstLevel`, and changes nothing else", () => {
    const { levels } = tileGrid({ ...world, firstLevel: 1 });
    expect(levels.map(({ id }) => id)).toEqual(["1", "2", "3"]);
    expect(levels.map((level, index) => ({ ...level, id: String(index) }))).toEqual(
      tileGrid(world).levels,
    );
  });

  it("goes on where the grid of NASA ends", () => {
    const bounds = [-4194304, -4194304, 4194304, 4194304] as const;
    const grid = tileGrid({
      id: "deep",
      crs: "EPSG:3413",
      bounds,
      tileSize: [512, 512],
      levels: 12,
    });
    expect(tileBox(grid, { level: "9", column: 300, row: 5 })).toEqual(
      tileBox(nasaArctic, { level: "8", column: 300, row: 5 }),
    );
  });

  it.each<Partial<TileGridOptions>>([
    { bounds: [0, 0, 0, 1] },
    { bounds: [0, 1, 1, 0] },
    { bounds: [0, 0, Number.POSITIVE_INFINITY, 1] },
    { tileSize: [0, 256] },
    { tileSize: [256, 25.6] },
    { levels: 0 },
    { levels: 1.5 },
    { firstLevel: -1 },
    { firstLevel: 0.5 },
  ])("refuses %o", (more) => {
    expect(() => tileGrid({ ...world, ...more })).toThrow(RangeError);
  });
});
