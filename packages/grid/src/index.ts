/**
 * Public API entry point for @wmts-ts/grid. Re-exports only.
 */
export { nasaAntarctic, nasaArctic, webMercatorQuad } from "./internal/known-grids.js";
export { tileBox } from "./internal/tile-box.js";
export { tileGrid } from "./internal/tile-grid.js";
export type { TileGridOptions } from "./internal/tile-grid.js";
export type { BoundingBox, Tile, TileGrid, TileLevel } from "./types.js";
