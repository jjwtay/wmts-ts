import type { GetFeatureInfoOptions, TileSource } from "../types.js";
import { withQuery } from "./query.js";
import { filled } from "./template.js";
import { tileOfSource } from "./tile-of-source.js";
import { tileQuery } from "./tile-query.js";

/** The pixel at `position`, when a tile of `size` pixels has it. */
function pixel(name: string, position: number, size: number): number {
  const whole = Math.floor(position);
  if (!(whole >= 0 && whole < size)) {
    throw new RangeError(`${name} has to be from 0 to ${size - 1}, got ${position}`);
  }
  return whole;
}

/**
 * The URL that asks what is at a pixel of a tile.
 *
 * It asks with the template that the source has for the format, or else with parameters.
 *
 * @param source - How to ask for the tiles of the layer: see {@link TileSource}.
 * @param options - The tile, the pixel in it, and the format of the answer.
 * @returns The URL, or `undefined` for a tile that the layer does not have.
 * @throws RangeError when the pixel is not in the tile.
 * @throws Error when the source has neither a template for the format nor what the parameters need.
 *
 * @example
 * ```ts
 * import { getFeatureInfoUrl } from "@wmts-ts/request";
 *
 * const infoFormat = "application/gml+xml; version=3.1";
 * const url = getFeatureInfoUrl(source, { tile: { z: 5, x: 16, y: 10 }, i: 120, j: 80, infoFormat });
 * ```
 */
export function getFeatureInfoUrl(
  source: TileSource,
  { tile, i, j, infoFormat }: GetFeatureInfoOptions,
): string | undefined {
  const found = tileOfSource(source, tile);
  if (found === undefined) {
    return undefined;
  }
  const { level, column, row } = found;
  const [width, height] = level.tileSize;
  const at = { i: pixel("i", i, width), j: pixel("j", j, height) };
  const { infoTemplates = {}, infoUrl = source.url, layer, format, params } = source;
  const template = Object.hasOwn(infoTemplates, infoFormat) ? infoTemplates[infoFormat] : undefined;
  if (template !== undefined) {
    const values = { tilematrix: level.id, tilerow: row, tilecol: column, ...at };
    return withQuery(filled(template, source, values), {}, params);
  }
  if (infoUrl === undefined || layer === undefined || format === undefined) {
    throw new Error(
      `The source has no template for "${infoFormat}", and no "infoUrl" with a "layer" and a "format"`,
    );
  }
  const query = {
    ...tileQuery("GetFeatureInfo", { ...source, layer, format }, found),
    I: at.i,
    J: at.j,
    INFOFORMAT: infoFormat,
  };
  return withQuery(infoUrl, query, params);
}
