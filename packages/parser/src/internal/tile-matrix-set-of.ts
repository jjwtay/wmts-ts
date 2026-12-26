import type { TileGrid } from "@wmts-ts/grid";
import type { TileMatrix, TileMatrixSet } from "@wmts-ts/wmts100";

import type { TileMatrixSetOfOptions } from "../types.js";
import { crsFacts, PIXEL } from "./crs-facts.js";

/** The URN that OGC has for a system with a short name. */
function urnOf(crs: string): string {
  return crs
    .replace(/^EPSG:([0-9]+)$/, "urn:ogc:def:crs:EPSG::$1")
    .replace(/^CRS:([0-9]+)$/, "urn:ogc:def:crs:OGC:1.3:CRS$1");
}

/**
 * Turns a grid of `@wmts-ts/grid` into a tile matrix set, for those who write capabilities. It is the
 * reverse of {@link tileGridOf}.
 *
 * @param grid - The grid.
 * @param options - For a coordinate reference system that is not known.
 * @returns The tile matrix set, for `Contents.TileMatrixSet` of the capabilities.
 * @throws {@link UnknownCrsError} when the axis order or the unit is not known.
 *
 * @example
 * ```ts
 * import { webMercatorQuad } from "@wmts-ts/grid";
 * import { buildCapabilities, tileMatrixSetOf } from "@wmts-ts/parser";
 *
 * const Contents = { TileMatrixSet: [tileMatrixSetOf(webMercatorQuad)] };
 * const xml = buildCapabilities({ kind: "Capabilities", version: "1.0.0", Contents }, adapter);
 * ```
 */
export function tileMatrixSetOf(
  { id, crs, levels }: TileGrid,
  options: TileMatrixSetOfOptions = {},
): TileMatrixSet {
  const { axisOrder, metersPerUnit } = crsFacts(crs, options);
  return {
    kind: "TileMatrixSet",
    Identifier: { value: id },
    SupportedCRS: urnOf(crs),
    TileMatrix: levels.map(
      ({ id: name, resolution, corner: [x, y], tileSize, size }): TileMatrix => ({
        kind: "TileMatrix",
        Identifier: { value: name },
        ScaleDenominator: (resolution * metersPerUnit) / PIXEL,
        TopLeftCorner: axisOrder === "east-north" ? [x, y] : [y, x],
        TileWidth: tileSize[0],
        TileHeight: tileSize[1],
        MatrixWidth: size[0],
        MatrixHeight: size[1],
      }),
    ),
  };
}
