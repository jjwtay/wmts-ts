import type { BoundingBox, TileLevel } from "../types.js";

/** How many tiles cover `length`, without one more for the noise of floating point. */
function countOf(length: number, tile: number): number {
  return Math.ceil(length / tile - 1e-6);
}

/** The level whose tiles cover `bounds`, from their north-west corner. */
export function coveringLevel(
  id: string,
  resolution: number,
  [west, south, east, north]: BoundingBox,
  tileSize: TileLevel["tileSize"],
): TileLevel {
  return {
    id,
    resolution,
    corner: [west, north],
    tileSize,
    size: [
      countOf(east - west, tileSize[0] * resolution),
      countOf(north - south, tileSize[1] * resolution),
    ],
  };
}
