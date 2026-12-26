import { type AxisOrder, crsNameOf } from "@wms-ts/epsg";
import type { TileGrid, TileLevel } from "@wmts-ts/grid";
import type { Capabilities, TileMatrix } from "@wmts-ts/wmts100";

import type { TileGridOfOptions } from "../types.js";
import { crsFacts, PIXEL } from "./crs-facts.js";
import { named } from "./named.js";

function cornerOf(
  { Identifier, TopLeftCorner }: TileMatrix,
  order: AxisOrder,
): TileLevel["corner"] {
  const [first, second] = TopLeftCorner;
  if (first === undefined || second === undefined) {
    throw new Error(`The TopLeftCorner of "${Identifier.value}" is not a point`);
  }
  return order === "east-north" ? [first, second] : [second, first];
}

/**
 * Turns a tile matrix set of the capabilities into a grid of `@wmts-ts/grid`, which has x first and
 * resolutions in place of scales.
 *
 * @param capabilities - What {@link parseCapabilities} gave.
 * @param id - The name of the tile matrix set, as the `TileMatrixSetLink` of a layer has it.
 * @param options - For a coordinate reference system that is not known, or a server that writes corners in
 * another order.
 * @returns The grid. Its `crs` is a short name, such as `EPSG:3857`, however the server writes it, and
 * its levels have the names that the server has for them.
 * @throws {@link UnknownCrsError} when the axis order or the unit is not known.
 * @throws Error when there is no such tile matrix set.
 *
 * @example
 * ```ts
 * import { tileGridOf } from "@wmts-ts/parser";
 *
 * const grid = tileGridOf(capabilities, "PM");
 * const other = tileGridOf(capabilities, "WGS84G", {
 *   axisOrder: "east-north",
 *   metersPerUnit: 111319.49079327358,
 * });
 * ```
 */
export function tileGridOf(
  capabilities: Capabilities,
  id: string,
  options: TileGridOfOptions = {},
): TileGrid {
  const { SupportedCRS, TileMatrix } = named(
    capabilities.Contents?.TileMatrixSet ?? [],
    ({ Identifier }) => Identifier.value,
    id,
    "There is no tile matrix set",
  );
  const crs = crsNameOf(SupportedCRS.trim());
  const { axisOrder, metersPerUnit } = crsFacts(crs, options);
  const levels = TileMatrix.map((matrix): TileLevel => ({
    id: matrix.Identifier.value,
    resolution: (matrix.ScaleDenominator * PIXEL) / metersPerUnit,
    corner: cornerOf(matrix, axisOrder),
    tileSize: [matrix.TileWidth, matrix.TileHeight],
    size: [matrix.MatrixWidth, matrix.MatrixHeight],
  }));
  return { id, crs, levels: levels.toSorted((a, b) => b.resolution - a.resolution) };
}
