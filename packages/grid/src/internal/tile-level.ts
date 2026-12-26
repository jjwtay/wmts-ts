import type { Tile, TileGrid, TileLevel } from "../types.js";

/** Web mercator, also by the codes that Google and Esri have for it. */
const WEB_MERCATOR = /^EPSG:(?:3857|900913|102100)$/i;

/** The equator, on a sphere with the radius of WGS 84. */
const EQUATOR = 2 * Math.PI * 6378137;

/** How far a level can be from its zoom: servers round their scales. */
const TOLERANCE = 0.01;

/** The zoom of a level of web mercator: at each, the equator has twice as many tiles. */
function zoomOf({ resolution, tileSize }: TileLevel): number {
  return Math.log2(EQUATOR / (resolution * tileSize[0]));
}

/** The level that `tile` is of, with the one rule for what `z` is. */
export function levelOf(grid: TileGrid, tile: Tile): TileLevel | undefined {
  const { level, z } = tile;
  if (level !== undefined) {
    return grid.levels.find(({ id }) => id === level);
  }
  if (!Number.isInteger(z)) {
    return undefined;
  }
  return WEB_MERCATOR.test(grid.crs)
    ? grid.levels.find((one) => Math.abs(zoomOf(one) - z) < TOLERANCE)
    : grid.levels[z];
}
