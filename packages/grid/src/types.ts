/** Shared public types of @wmts-ts/grid. */

/**
 * A box as `[west, south, east, north]`, in the units of the coordinate reference system. It has
 * x first for every one of them, whatever the order of its axes.
 */
export type BoundingBox = readonly [west: number, south: number, east: number, north: number];

/** One zoom level of a grid: a tile matrix of WMTS. */
export interface TileLevel {
  /** Its name. It is often a number, but WMTS allows any name. */
  readonly id: string;
  /** How many units of the coordinate reference system a pixel has. */
  readonly resolution: number;
  /** The top left corner of the first tile, x first for every coordinate reference system. */
  readonly corner: readonly [x: number, y: number];
  /** The size of a tile, in pixels. */
  readonly tileSize: readonly [width: number, height: number];
  /** How many tiles there are. */
  readonly size: readonly [columns: number, rows: number];
}

/**
 * A tile grid: a tile matrix set of WMTS. It is a plain object, so it can be sent to a worker or
 * kept as JSON, and you can write one of your own.
 */
export interface TileGrid {
  /** Its name, such as `WebMercatorQuad`. */
  readonly id: string;
  /** The coordinate reference system, such as `EPSG:3857`. */
  readonly crs: string;
  /** The zoom levels, the one with the largest pixels first. */
  readonly levels: readonly TileLevel[];
}

/** Which tile of a grid it is. */
export interface Tile {
  /** The `id` of the level. */
  readonly level: string;
  /** The column, from 0 in the west. */
  readonly column: number;
  /** The row, from 0 in the north. */
  readonly row: number;
}
