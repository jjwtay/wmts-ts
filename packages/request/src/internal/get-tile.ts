import type { Tile } from "@wmts-ts/grid";

import type { TileSource } from "../types.js";
import { withQuery } from "./query.js";
import { filled } from "./template.js";
import { tileOfSource } from "./tile-of-source.js";
import { tileQuery } from "./tile-query.js";

/**
 * The URL of a tile.
 *
 * @param source - How to ask for the tiles of the layer: see {@link TileSource}.
 * @param tile - Its level, column and row, or its `z`, `x` and `y`.
 * @returns The URL, or `undefined` for a tile that the layer does not have. Maps ask for these
 * past the edge all the time.
 * @throws Error when the template has a variable that the source has no value for.
 *
 * @example
 * ```ts
 * import { webMercatorQuad } from "@wmts-ts/grid";
 * import { getTileUrl } from "@wmts-ts/request";
 *
 * const source = {
 *   grid: webMercatorQuad,
 *   template: "https://example.com/roads/{TileMatrix}/{TileRow}/{TileCol}.png",
 * };
 * getTileUrl(source, { z: 5, x: 16, y: 10 }); // "https://example.com/roads/5/10/16.png"
 * ```
 */
export function getTileUrl(source: TileSource, tile: Tile): string | undefined {
  const found = tileOfSource(source, tile);
  if (found === undefined) {
    return undefined;
  }
  if (source.template === undefined) {
    return withQuery(source.url, tileQuery("GetTile", source, found), source.params);
  }
  const { level, column, row } = found;
  const values = { tilematrix: level.id, tilerow: row, tilecol: column };
  return withQuery(filled(source.template, source, values), {}, source.params);
}
