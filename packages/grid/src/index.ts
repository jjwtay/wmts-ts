/**
 * Public API entry point for @wmts-ts/grid. Re-exports only.
 */
export { findTile } from "./internal/find-tile.js";
export { nasaAntarctic, nasaArctic, webMercatorQuad } from "./internal/known-grids.js";
export {
  canadianNad83Lcc,
  europeanEtrs89LaeaQuad,
  netherlandsRdNewQuad,
  upsAntarcticWgs84Quad,
  upsArcticWgs84Quad,
  worldCrs84Quad,
  worldMercatorWgs84Quad,
} from "./internal/ogc-grids.js";
export { tileBox } from "./internal/tile-box.js";
export { tileGrid } from "./internal/tile-grid.js";
export type { TileGridOptions } from "./internal/tile-grid.js";
export { tileImage } from "./internal/tile-image.js";
export { tilesAround } from "./internal/tiles-around.js";
export { utmQuad } from "./internal/utm-quad.js";
export type {
  BoundingBox,
  FoundTile,
  LevelTile,
  Tile,
  TileGrid,
  TileImage,
  TileLevel,
  ZoomTile,
} from "./types.js";
