import type { BoundingBox, Tile, TileGrid } from "../types.js";
import { findTile, indexOf } from "./find-tile.js";
import { levelOf } from "./tile-level.js";

/** What is wrong with a tile that `grid` does not have. */
function missing(grid: TileGrid, tile: Tile): RangeError {
  const level = levelOf(grid, tile);
  if (level === undefined) {
    const name = tile.level === undefined ? `z ${tile.z}` : `level "${tile.level}"`;
    return new RangeError(`The grid "${grid.id}" has no ${name}`);
  }
  const { id, size } = level;
  const range = `${size[0]} columns and ${size[1]} rows`;
  return new RangeError(
    `Level "${id}" of "${grid.id}" has ${range}, and no tile ${indexOf(tile).join(", ")}`,
  );
}

/**
 * The box of a tile. Tiles beside each other have the very same edge between them.
 *
 * @param grid - The grid that the tile is of.
 * @param tile - Its level, column and row, or its `z`, `x` and `y`.
 * @returns The box, in the coordinate reference system of the grid.
 * @throws RangeError when the grid has no such tile. {@link findTile} tells it without an error.
 *
 * @example
 * ```ts
 * import { tileBox, webMercatorQuad } from "@wmts-ts/grid";
 *
 * const bbox = tileBox(webMercatorQuad, { z: 5, x: 16, y: 10 });
 * ```
 */
export function tileBox(grid: TileGrid, tile: Tile): BoundingBox {
  const found = findTile(grid, tile);
  if (found === undefined) {
    throw missing(grid, tile);
  }
  const { level, column, row } = found;
  const { resolution, corner, tileSize } = level;
  const x = (index: number): number => corner[0] + index * tileSize[0] * resolution;
  const y = (index: number): number => corner[1] - index * tileSize[1] * resolution;
  return [x(column), y(row + 1), x(column + 1), y(row)];
}
