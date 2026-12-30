import type { Tile, TileGrid, TileImage } from "../types.js";
import { findTile } from "./find-tile.js";
import { tileBox } from "./tile-box.js";

/**
 * The image of a tile, for drawing it: its box, and how many pixels it has.
 *
 * @param grid - The grid that the tile is of.
 * @param tile - Its level, column and row, or its `z`, `x` and `y`.
 * @param pixelRatio - How many pixels of the image there are for one of the page, such as
 * `devicePixelRatio`. The box stays the same, and the image has whole pixels.
 * @returns The box, its coordinate reference system, and the size of the image.
 * @throws RangeError when the grid has no such tile, or `pixelRatio` is not more than 0.
 *
 * @example
 * ```ts
 * import { tileImage, webMercatorQuad } from "@wmts-ts/grid";
 *
 * const { crs, bbox, width, height } = tileImage(webMercatorQuad, { z: 5, x: 16, y: 10 }, 2);
 * // width and height are 512
 * ```
 */
export function tileImage(grid: TileGrid, tile: Tile, pixelRatio = 1): TileImage {
  if (!(Number.isFinite(pixelRatio) && pixelRatio > 0)) {
    throw new RangeError(`pixelRatio has to be more than 0, got ${pixelRatio}`);
  }
  // `tileBox` throws when there is no such tile.
  const bbox = tileBox(grid, tile);
  const [width, height] = findTile(grid, tile)?.level.tileSize ?? [0, 0];
  const pixels = (size: number): number => Math.max(1, Math.round(size * pixelRatio));
  return { crs: grid.crs, bbox, width: pixels(width), height: pixels(height) };
}
