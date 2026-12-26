/**
 * Public API entry point for @wmts-ts/parser. Re-exports only.
 */
export { buildCapabilities } from "./internal/build-capabilities.js";
export { layersOf } from "./internal/layers.js";
export { parseCapabilities } from "./internal/parse-capabilities.js";
export { parseException } from "./internal/parse-exception.js";
export { ServerExceptionError } from "./internal/server-exception.js";
export { tileGridOf } from "./internal/tile-grid-of.js";
export { tileMatrixSetOf } from "./internal/tile-matrix-set-of.js";
export { tileSourceOf } from "./internal/tile-source-of.js";
export { UnknownCrsError } from "./internal/unknown-crs.js";
export type {
  CrsOptions,
  ParseOptions,
  ServerException,
  TileGridOfOptions,
  TileMatrixSetOfOptions,
  TileSourceOptions,
} from "./types.js";
