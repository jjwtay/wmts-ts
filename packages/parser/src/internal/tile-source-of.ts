import type { TileLimits, TileSource } from "@wmts-ts/request";
import type { Capabilities, Layer, TileMatrixSetLink } from "@wmts-ts/wmts100";

import type { TileSourceOptions } from "../types.js";
import { dimensionsOf } from "./dimensions-of.js";
import { kvpUrl } from "./kvp-url.js";
import { layersOf } from "./layers.js";
import { named } from "./named.js";
import { templateOf } from "./templates.js";
import { tileGridOf } from "./tile-grid-of.js";

/** The name of `style`, or of the default style of `layer`, or of its first. */
function styleOf({ Identifier, Style }: Layer, style: string | undefined): string | undefined {
  if (style !== undefined) {
    const missing = `The layer "${Identifier.value}" has no style`;
    return named(Style, (one) => one.Identifier.value, style, missing).Identifier.value;
  }
  return (Style.find(({ isDefault }) => isDefault) ?? Style[0])?.Identifier.value;
}

function formatOf({ Identifier, Format }: Layer, format: string | undefined): string {
  const [first] = Format;
  if (first === undefined) {
    throw new Error(`The layer "${Identifier.value}" has no format`);
  }
  const missing = `The layer "${Identifier.value}" has no format`;
  return format === undefined ? first : named(Format, (one) => one, format, missing);
}

/** The limits of each level, with a list for a level that has several, as NASA writes them. */
function limitsOf({ TileMatrixSetLimits }: TileMatrixSetLink): TileSource["limits"] {
  if (TileMatrixSetLimits === undefined) {
    return undefined;
  }
  const levels = new Map<string, TileLimits | readonly TileLimits[]>();
  for (const one of TileMatrixSetLimits.TileMatrixLimits) {
    const part: TileLimits = {
      columns: [one.MinTileCol, one.MaxTileCol],
      rows: [one.MinTileRow, one.MaxTileRow],
    };
    const before = levels.get(one.TileMatrix);
    levels.set(one.TileMatrix, before === undefined ? part : [before, part].flat());
  }
  return Object.fromEntries(levels);
}

/** The template for feature info in each format that `layer` has one for. */
function infoTemplatesOf(
  layer: Layer,
  dimensions: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const formats = (layer.ResourceURL ?? [])
    .filter(({ resourceType }) => resourceType === "FeatureInfo")
    .map(({ format }) => format);
  return Object.fromEntries(
    formats.flatMap((format) => {
      const template = templateOf(layer, "FeatureInfo", format, dimensions);
      return template === undefined ? [] : [[format, template] as const];
    }),
  );
}

/**
 * Decides how to ask for the tiles of a layer: with which grid, style, format, dimensions and URL. The result
 * is for `getTileUrl` and `getFeatureInfoUrl` of `@wmts-ts/request`.
 *
 * @param capabilities - What {@link parseCapabilities} gave.
 * @param layer - The name of the layer: the `Identifier.value` of one of {@link layersOf}.
 * @param options - The grid, and what is not to be the default of the document.
 * @returns The source. It is a plain object, which can be kept as JSON or sent to a worker.
 * @throws {@link UnknownCrsError} when the grid is in a system that is not known. Make it with
 * {@link tileGridOf} and its options then, and pass it as `grid`.
 * @throws Error when the document has no such layer, grid, style, format or dimension, or
 * no way to ask for the tiles.
 *
 * @example
 * ```ts
 * import { parseCapabilities, tileSourceOf } from "@wmts-ts/parser";
 * import { getTileUrl } from "@wmts-ts/request";
 *
 * const source = tileSourceOf(parseCapabilities(xml, adapter), "roads", { grid: "PM" });
 * const url = getTileUrl(source, { z: 5, x: 16, y: 10 });
 * ```
 */
export function tileSourceOf(
  capabilities: Capabilities,
  layer: string,
  options: TileSourceOptions,
): TileSource {
  const found = named(
    layersOf(capabilities),
    ({ Identifier }) => Identifier.value,
    layer,
    "There is no layer",
  );
  const link = named(
    found.TileMatrixSetLink,
    ({ TileMatrixSet }) => TileMatrixSet,
    typeof options.grid === "string" ? options.grid : options.grid.id,
    `The layer "${layer}" has no tile matrix set`,
  );
  const { encoding } = options;
  const style = styleOf(found, options.style);
  const format = formatOf(found, options.format);
  const dimensions = dimensionsOf(found, options.dimensions ?? {});
  const limits = limitsOf(link);
  const infoTemplates = encoding === "kvp" ? {} : infoTemplatesOf(found, dimensions);
  const infoUrl = kvpUrl(capabilities, "GetFeatureInfo");
  const common = {
    grid: typeof options.grid === "string" ? tileGridOf(capabilities, options.grid) : options.grid,
    layer,
    format,
    ...(style !== undefined && { style }),
    ...(Object.keys(dimensions).length > 0 && { dimensions }),
    ...(limits !== undefined && { limits }),
    ...(Object.keys(infoTemplates).length > 0 && { infoTemplates }),
    ...(infoUrl !== undefined && { infoUrl }),
  };
  const template = encoding === "kvp" ? undefined : templateOf(found, "tile", format, dimensions);
  if (template !== undefined) {
    return { ...common, template };
  }
  if (encoding === "rest") {
    throw new Error(
      `The layer "${layer}" has no template for "${format}" whose dimensions all have a value`,
    );
  }
  const url = kvpUrl(capabilities, "GetTile");
  if (url === undefined) {
    throw new Error(
      `The layer "${layer}" has no template that can be used for "${format}", and the server has no URL for GetTile with parameters`,
    );
  }
  return { ...common, url };
}
