import type { TileGrid } from "../types.js";
import { tileGrid } from "./tile-grid.js";

/** The way from the equator to a pole, in meters of UTM. */
const QUARTER = 10001965.72931276;

/** Where the middle of a zone is, in meters. */
const MIDDLE = 500000;

/**
 * The grid of the OGC for a zone of UTM on WGS 84, such as `UTM33WGS84Quad` for zone 33. It has the
 * levels 1 to 24, and the first has two tiles above each other.
 *
 * The systems are those of the northern hemisphere, `EPSG:32601` to `EPSG:32660`. The grids go on to
 * the south pole, with negative numbers. The OGC has none for the southern ones.
 *
 * @param zone - The zone, from 1 to 60.
 * @returns The grid. As in every grid but web mercator, `z` is the position of a level, so `z: 0` is
 * the level `"1"`.
 * @throws RangeError when there is no such zone.
 *
 * @example
 * ```ts
 * import { tileBox, utmQuad } from "@wmts-ts/grid";
 *
 * const grid = utmQuad(33); // EPSG:32633
 * const bbox = tileBox(grid, { level: "5", column: 8, row: 6 });
 * ```
 */
export function utmQuad(zone: number): TileGrid {
  if (!Number.isInteger(zone) || zone < 1 || zone > 60) {
    throw new RangeError(`zone has to be a whole number from 1 to 60, got ${zone}`);
  }
  const digits = String(zone).padStart(2, "0");
  return tileGrid({
    id: `UTM${digits}WGS84Quad`,
    crs: `EPSG:326${digits}`,
    bounds: [MIDDLE - QUARTER, -2 * QUARTER, MIDDLE + QUARTER, 2 * QUARTER],
    tileSize: [256, 256],
    levels: 24,
    firstLevel: 1,
  });
}
