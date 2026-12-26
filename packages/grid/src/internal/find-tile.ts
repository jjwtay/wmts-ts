import type { FoundTile, Tile, TileGrid } from "../types.js";
import { levelOf } from "./tile-level.js";

function isIndex(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/** The column and the row of `tile`, however they are given. */
export function indexOf(tile: Tile): readonly [column: number, row: number] {
  return tile.level === undefined ? [tile.x, tile.y] : [tile.column, tile.row];
}

/**
 * Finds a tile in a grid, by `{ level, column, row }` or by `{ z, x, y }`.
 *
 * @param grid - The grid.
 * @param tile - Which tile.
 * @returns Its level, column and row, or `undefined` when the grid has no such tile. Maps ask
 * for tiles past the edge all the time.
 *
 * @example
 * ```ts
 * import { findTile, webMercatorQuad } from "@wmts-ts/grid";
 *
 * findTile(webMercatorQuad, { z: 5, x: 16, y: 10 })?.level.resolution; // 4891.96...
 * findTile(webMercatorQuad, { z: 5, x: 32, y: 10 }); // undefined
 * ```
 */
export function findTile(grid: TileGrid, tile: Tile): FoundTile | undefined {
  const level = levelOf(grid, tile);
  const [column, row] = indexOf(tile);
  return level !== undefined && isIndex(column, level.size[0]) && isIndex(row, level.size[1])
    ? { level, column, row }
    : undefined;
}
