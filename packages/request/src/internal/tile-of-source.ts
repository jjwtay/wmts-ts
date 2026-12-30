import { findTile, type FoundTile, type Tile } from "@wmts-ts/grid";

import type { TileLimits, TileSource } from "../types.js";

function isInside(value: number, [first, last]: TileLimits["columns"]): boolean {
  return value >= first && value <= last;
}

/** `tile`, when the layer of `source` has it. */
export function tileOfSource({ grid, limits }: TileSource, tile: Tile): FoundTile | undefined {
  const found = findTile(grid, tile);
  if (found === undefined || limits === undefined) {
    return found;
  }
  const { level, column, row } = found;
  // The names of levels are of the server, so one can be that of a property of every object.
  const limit = Object.hasOwn(limits, level.id) ? limits[level.id] : undefined;
  const parts = [limit ?? []].flat();
  return parts.some(({ columns, rows }) => isInside(column, columns) && isInside(row, rows))
    ? found
    : undefined;
}
