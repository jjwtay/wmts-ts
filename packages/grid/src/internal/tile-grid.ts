import type { BoundingBox, TileGrid, TileLevel } from "../types.js";

/** The options of {@link tileGrid}. */
export interface TileGridOptions extends Pick<TileGrid, "id" | "crs"> {
  /** The area that the tiles cover, as `[west, south, east, north]` for every `crs`. */
  readonly bounds: BoundingBox;
  /** The size of a tile, in pixels. */
  readonly tileSize: TileLevel["tileSize"];
  /** How many zoom levels there are. */
  readonly levels: number;
}

function check(valid: boolean, message: string): void {
  if (!valid) {
    throw new RangeError(message);
  }
}

/** How many tiles cover `length`, without one more for the noise of floating point. */
function countOf(length: number, tile: number): number {
  return Math.ceil(length / tile - 1e-6);
}

/**
 * Makes a grid whose scale doubles with each level. The first level has one row or one column of
 * tiles, whichever covers the bounds. The tiles start in the north-west corner of the bounds, and
 * can reach past their east and south.
 *
 * @param options - What the grid covers, and with which tiles.
 * @returns The grid. Its levels are named `"0"`, `"1"` and so on.
 * @throws RangeError when an option cannot be right, such as bounds without an area.
 *
 * @example
 * ```ts
 * const grid = tileGrid({
 *   id: "Dutch",
 *   crs: "EPSG:28992",
 *   bounds: [-285401.92, 22598.08, 595401.92, 903401.92],
 *   tileSize: [256, 256],
 *   levels: 15,
 * });
 * ```
 */
export function tileGrid({ id, crs, bounds, tileSize, levels }: TileGridOptions): TileGrid {
  const [west, south, east, north] = bounds;
  const [width, height] = tileSize;
  check(
    bounds.every(Number.isFinite) && west < east && south < north,
    `bounds has to be [west, south, east, north] with west < east and south < north, got [${bounds.join(", ")}]`,
  );
  check(
    tileSize.every((pixels) => Number.isInteger(pixels) && pixels > 0),
    `tileSize has to be two whole numbers from 1, got [${tileSize.join(", ")}]`,
  );
  check(
    Number.isInteger(levels) && levels > 0,
    `levels has to be a whole number from 1, got ${levels}`,
  );
  const first = Math.min((east - west) / width, (north - south) / height);
  return {
    id,
    crs,
    levels: Array.from({ length: levels }, (_, index): TileLevel => {
      const resolution = first / 2 ** index;
      return {
        id: String(index),
        resolution,
        corner: [west, north],
        tileSize,
        size: [
          countOf(east - west, width * resolution),
          countOf(north - south, height * resolution),
        ],
      };
    }),
  };
}
