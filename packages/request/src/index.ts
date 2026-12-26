/**
 * Public API entry point for @wmts-ts/request. Re-exports only.
 */
export { getCapabilitiesUrl } from "./internal/get-capabilities.js";
export { getFeatureInfoUrl } from "./internal/get-feature-info.js";
export { getTileUrl } from "./internal/get-tile.js";
export type {
  BaseUrl,
  GetCapabilitiesOptions,
  GetFeatureInfoOptions,
  KvpTileSource,
  OtherParameters,
  RestTileSource,
  TileLimits,
  TileSource,
} from "./types.js";
