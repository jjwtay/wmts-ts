import {
  type FoundTile,
  findTile,
  nasaArctic,
  type Tile,
  type TileGrid,
  type TileLevel,
  webMercatorQuad,
} from "@wmts-ts/grid";
import { describe, expect, expectTypeOf, it } from "vitest";

/** The levels of `webMercatorQuad` from `first` to `last`, with other names. */
const mercator = (first: number, last: number, change: Partial<TileLevel> = {}): TileGrid => ({
  id: "some",
  crs: "EPSG:3857",
  levels: webMercatorQuad.levels
    .slice(first, last + 1)
    .map((level, index) => ({ ...level, id: `0${index}`, ...change })),
});

const idOf = (grid: TileGrid, tile: Tile): string | undefined => findTile(grid, tile)?.level.id;

describe("findTile", () => {
  it("finds a tile by the name of its level", () => {
    const found = findTile(webMercatorQuad, { level: "5", column: 16, row: 10 });
    expectTypeOf(found).toEqualTypeOf<FoundTile | undefined>();
    expect(found).toEqual({ level: webMercatorQuad.levels[5], column: 16, row: 10 });
  });

  it("finds the same tile by z, x and y", () => {
    expect(findTile(webMercatorQuad, { z: 5, x: 16, y: 10 })).toEqual(
      findTile(webMercatorQuad, { level: "5", column: 16, row: 10 }),
    );
  });

  it("takes z as the zoom in web mercator, wherever the grid starts", () => {
    const grid = mercator(6, 9);
    expect(idOf(grid, { z: 6, x: 0, y: 0 })).toBe("00");
    expect(idOf(grid, { z: 9, x: 0, y: 0 })).toBe("03");
    expect(idOf(grid, { z: 0, x: 0, y: 0 })).toBeUndefined();
    expect(idOf(grid, { z: 10, x: 0, y: 0 })).toBeUndefined();
  });

  it("counts the zoom by the area of a tile, not by its pixels", () => {
    // Tiles of 512 pixels for the same areas have half the resolution.
    const levels = webMercatorQuad.levels.map((level) => ({
      ...level,
      tileSize: [512, 512] as const,
      resolution: level.resolution / 2,
    }));
    const grid = { ...webMercatorQuad, levels };
    expect(idOf(grid, { z: 3, x: 0, y: 0 })).toBe("3");
  });

  it("takes scales that a server has rounded", () => {
    const [level] = mercator(4, 4).levels;
    const resolution = (level?.resolution ?? 0) * 1.0005;
    expect(idOf(mercator(4, 4, { resolution }), { z: 4, x: 0, y: 0 })).toBe("00");
    // Half a level further is no zoom at all.
    const between = (level?.resolution ?? 0) * Math.SQRT1_2;
    expect(idOf(mercator(4, 4, { resolution: between }), { z: 4, x: 0, y: 0 })).toBeUndefined();
    expect(idOf(mercator(4, 4, { resolution: between }), { z: 5, x: 0, y: 0 })).toBeUndefined();
  });

  it.each(["EPSG:900913", "EPSG:102100", "epsg:3857"])("knows web mercator as %s", (crs) => {
    expect(idOf({ ...mercator(6, 9), crs }, { z: 6, x: 0, y: 0 })).toBe("00");
  });

  it("takes z as the position of the level in other grids", () => {
    expect(idOf(nasaArctic, { z: 2, x: 0, y: 0 })).toBe("2");
    const grid = { ...nasaArctic, levels: nasaArctic.levels.slice(3) };
    expect(idOf(grid, { z: 0, x: 0, y: 0 })).toBe("3");
    expect(idOf(grid, { z: 6, x: 0, y: 0 })).toBeUndefined();
  });

  it.each<Tile>([
    { level: "25", column: 0, row: 0 },
    { level: "1", column: 2, row: 0 },
    { level: "1", column: 0, row: -1 },
    { level: "1", column: 0.5, row: 0 },
    { z: 1, x: 2, y: 0 },
    { z: 1, x: 0, y: -1 },
    { z: 1.5, x: 0, y: 0 },
    { z: -1, x: 0, y: 0 },
    { z: Number.NaN, x: 0, y: 0 },
  ])("finds nothing for a tile that is not in the grid: %o", (tile) => {
    expect(findTile(webMercatorQuad, tile)).toBeUndefined();
  });

  it("refuses a mix of both ways in its types", () => {
    expectTypeOf<{ level: string; column: number; row: number }>().toExtend<Tile>();
    expectTypeOf<{ z: number; x: number; y: number }>().toExtend<Tile>();
    expectTypeOf<{ level: string; x: number; y: number }>().not.toExtend<Tile>();
    expectTypeOf<{ z: number; column: number; row: number }>().not.toExtend<Tile>();
    expectTypeOf<{ z: number; x: number; y: number; level: string }>().not.toExtend<Tile>();
    expectTypeOf<{ z: string; x: number; y: number }>().not.toExtend<Tile>();
  });
});
