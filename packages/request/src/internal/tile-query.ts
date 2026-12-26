import type { FoundTile } from "@wmts-ts/grid";

import type { TileSource } from "../types.js";
import type { Query } from "./query.js";

/** The parameters that say which tile of which layer it is. */
export function tileQuery(
  request: string,
  source: TileSource & { readonly layer: string; readonly format: string },
  { level, column, row }: FoundTile,
): Query {
  const { grid, matrixSet = grid.id, layer, style = "", format, dimensions } = source;
  return {
    SERVICE: "WMTS",
    REQUEST: request,
    VERSION: "1.0.0",
    LAYER: layer,
    STYLE: style,
    FORMAT: format,
    TILEMATRIXSET: matrixSet,
    TILEMATRIX: level.id,
    TILEROW: row,
    TILECOL: column,
    ...dimensions,
  };
}
