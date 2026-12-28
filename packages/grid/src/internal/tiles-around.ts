import type { LevelTile, Tile, TileGrid } from "../types.js";
import { findTile } from "./find-tile.js";

/** From the north-west to the south-east, as columns and rows. */
const AROUND = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

/**
 * The tiles that touch a tile, such as to load them before a map is moved. They are of the same
 * level, and never past the edge of the grid, also where the world goes on behind it.
 *
 * @param grid - The grid that the tile is of.
 * @param tile - Its level, column and row, or its `z`, `x` and `y`.
 * @returns Up to eight tiles, row by row from the north-west. There are none around a tile that
 * the grid does not have.
 *
 * @example
 * ```ts
 * import { tileBox, tilesAround, webMercatorQuad } from "@wmts-ts/grid";
 *
 * const tiles = tilesAround(webMercatorQuad, { z: 5, x: 16, y: 10 });
 * const boxes = tiles.map((tile) => tileBox(webMercatorQuad, tile));
 * ```
 */
export function tilesAround(grid: TileGrid, tile: Tile): readonly LevelTile[] {
  const found = findTile(grid, tile);
  if (found === undefined) {
    return [];
  }
  const { level, column, row } = found;
  return AROUND.map(([x, y]) => ({ level: level.id, column: column + x, row: row + y })).filter(
    (other) => findTile(grid, other) !== undefined,
  );
}
