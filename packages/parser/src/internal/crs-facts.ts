import { type AxisOrder, axisOrderOf, metersPerUnitOf } from "@wms-ts/epsg";

import type { CrsOptions } from "../types.js";
import { UnknownCrsError } from "./unknown-crs.js";

/** The pixel of the standard, in meters, which turns a scale into a resolution. */
export const PIXEL = 0.00028;

/** What a grid in `crs` needs: from the options, or else from EPSG. */
export function crsFacts(
  crs: string,
  { axisOrder = axisOrderOf(crs), metersPerUnit = metersPerUnitOf(crs) }: CrsOptions,
): { readonly axisOrder: AxisOrder; readonly metersPerUnit: number } {
  if (axisOrder === undefined || metersPerUnit === undefined) {
    throw new UnknownCrsError(crs, [
      ...(axisOrder === undefined ? ["axisOrder"] : []),
      ...(metersPerUnit === undefined ? ["metersPerUnit"] : []),
    ]);
  }
  return { axisOrder, metersPerUnit };
}
