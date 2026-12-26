import type { BoundingBox, Tile, TileGrid } from "../types.js";

function isIndex(value: number, count: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < count;
}

/**
 * The box of a tile. Tiles beside each other have the very same edge between them.
 *
 * @param grid - The grid that the tile is of.
 * @param tile - Its level, column and row.
 * @returns The box, in the coordinate reference system of the grid.
 * @throws RangeError when the grid has no such tile.
 *
 * @example
 * ```ts
 * // The tile 5/16/10 of XYZ
 * const bbox = tileBox(webMercatorQuad, { level: "5", column: 16, row: 10 });
 * ```
 */
export function tileBox(grid: TileGrid, { level: id, column, row }: Tile): BoundingBox {
  const level = grid.levels.find((one) => one.id === id);
  if (level === undefined) {
    throw new RangeError(`The grid "${grid.id}" has no level "${id}"`);
  }
  const { resolution, corner, tileSize, size } = level;
  if (!isIndex(column, size[0]) || !isIndex(row, size[1])) {
    const range = `${size[0]} columns and ${size[1]} rows`;
    throw new RangeError(
      `Level "${id}" of "${grid.id}" has ${range}, and no tile ${column}, ${row}`,
    );
  }
  const x = (index: number): number => corner[0] + index * tileSize[0] * resolution;
  const y = (index: number): number => corner[1] - index * tileSize[1] * resolution;
  return [x(column), y(row + 1), x(column + 1), y(row)];
}
