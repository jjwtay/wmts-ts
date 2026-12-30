/** Shared public types of @wmts-ts/request. */
import type { Tile, TileGrid } from "@wmts-ts/grid";

/** The URL of a server: a string, or a `URL` object. It can be relative. */
export type BaseUrl = string | { readonly href: string };

/** Parameters that WMTS does not have, such as an API key, by name. */
export type OtherParameters = Readonly<Record<string, string | number | boolean>>;

/**
 * The tiles of one level that a layer has, or a part of them: from the first up to and including the
 * last.
 */
export interface TileLimits {
  /** The first and the last column. */
  readonly columns: readonly [first: number, last: number];
  /** The first and the last row. */
  readonly rows: readonly [first: number, last: number];
}

/** What every {@link TileSource} can have. */
interface SourceOptions {
  /** The grid that the tiles are of. */
  readonly grid: TileGrid;
  /**
   * The name that the server has for the grid.
   *
   * @defaultValue The `id` of the grid.
   */
  readonly matrixSet?: string;
  /**
   * The name of the style.
   *
   * @defaultValue None: parameters have an empty one, which is the default style of the layer.
   */
  readonly style?: string;
  /**
   * The value of each dimension, such as a time.
   *
   * @defaultValue None: the server takes its default.
   */
  readonly dimensions?: Readonly<Record<string, string>>;
  /**
   * The tiles that the layer has, by the `id` of the level. It has none in a level that is not here.
   * A level in several parts has a list of them, such as for a layer that crosses 180 degrees.
   *
   * @defaultValue All tiles of the grid.
   */
  readonly limits?: Readonly<Record<string, TileLimits | readonly TileLimits[]>>;
  /**
   * Parameters that WMTS does not have, such as an API key. One with the name of a
   * parameter of the request, whatever its case, is written in its place.
   *
   * @defaultValue `{}`
   */
  readonly params?: OtherParameters;
  /**
   * The template of the URL of feature info, by its format: `text/xml`. It has the variables of the
   * tiles, and `{I}` and `{J}` for the pixel.
   *
   * @defaultValue None: feature info is asked with parameters.
   */
  readonly infoTemplates?: Readonly<Record<string, string>>;
  /**
   * The URL to ask for feature info with parameters.
   *
   * @defaultValue The `url` of the tiles, when they have one.
   */
  readonly infoUrl?: string;
}

/** Tiles whose URL is made from a template: REST. */
export interface RestTileSource extends SourceOptions {
  /**
   * The template, with the variables `{TileMatrix}`, `{TileRow}` and `{TileCol}`, and others such as
   * `{Style}`, `{TileMatrixSet}` or the name of a dimension. Their case does not matter.
   */
  readonly template: string;
  readonly url?: never;
  /** The name of the layer, for `{Layer}` and for feature info with parameters. */
  readonly layer?: string;
  /** The format of the tiles, for feature info with parameters. */
  readonly format?: string;
}

/** Tiles that are asked with parameters: KVP. */
export interface KvpTileSource extends SourceOptions {
  /** The URL of the server. What it has in its query is kept. */
  readonly url: string;
  readonly template?: never;
  /** The name of the layer. */
  readonly layer: string;
  /** The format of the tiles, such as `image/png`. */
  readonly format: string;
}

/**
 * How to ask for the tiles of a layer: with a template or with parameters. It is a plain object that
 * stays the same as JSON, so it can be sent to a worker, or written by hand.
 */
export type TileSource = RestTileSource | KvpTileSource;

/** The options of {@link getFeatureInfoUrl}. */
export interface GetFeatureInfoOptions {
  /** The tile that the pixel is in. */
  readonly tile: Tile;
  /**
   * The column of the pixel in the tile, from 0 at the left. A position between two, as pointer
   * events have, is rounded down.
   */
  readonly i: number;
  /** The row of the pixel in the tile, from 0 at the top. It is rounded down as well. */
  readonly j: number;
  /** The format of the answer, such as `application/gml+xml; version=3.1`. */
  readonly infoFormat: string;
}

/** The options of {@link getCapabilitiesUrl}. */
export interface GetCapabilitiesOptions {
  /**
   * Parameters that WMTS does not have, such as an API key.
   *
   * @defaultValue `{}`
   */
  readonly params?: OtherParameters;
}
