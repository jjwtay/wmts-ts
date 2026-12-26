/** Shared public types of @wmts-ts/parser. */
import type { AxisOrder } from "@wms-ts/epsg";
import type { TileGrid } from "@wmts-ts/grid";
import type { XmlReadReport } from "@xmlez/adapter";

/** The options of {@link parseCapabilities}. */
export interface ParseOptions {
  /**
   * What happens with content that does not fit the types. `"report"` leaves it out, tells `onReport`
   * and reads on. `"throw"` throws an `XmlDataError` at the first error, and the whole document is lost.
   *
   * With `"report"`, a value that cannot be read is left out, and so is an object without something
   * that it needs. With either, an element that WMTS does not have is left out, and a document that is not
   * XML, or is another one, throws.
   *
   * @defaultValue `"report"`
   */
  readonly errors?: "report" | "throw";
  /**
   * Is called for all that the document has and the result does not. It does not change what is read,
   * and an error that it throws stops the parsing.
   *
   * @defaultValue None: such content is left out without a sign.
   */
  readonly onReport?: (report: XmlReadReport) => void;
}

/** What a server says that went wrong. */
export interface ServerException {
  /** The code, such as `TileOutOfRange` or `InvalidParameterValue`. */
  readonly code?: string;
  /** What it is about, such as the name of a parameter. */
  readonly locator?: string;
  /** What the server says, without the white space around it. */
  readonly texts: readonly string[];
}

/**
 * What a grid needs to know of a coordinate reference system. `@wms-ts/epsg` knows both for the systems of
 * EPSG for maps. What is given here wins, since some servers write corners in the wrong order.
 */
export interface CrsOptions {
  /**
   * The order in which the document has the coordinates of corners.
   *
   * @defaultValue That of the system. When it is not known, an {@link UnknownCrsError} is thrown.
   */
  readonly axisOrder?: AxisOrder;
  /**
   * How many meters a unit of the system has. For degrees, the standard takes 111319.49.
   *
   * @defaultValue That of the system. When it is not known, an {@link UnknownCrsError} is thrown.
   */
  readonly metersPerUnit?: number;
}

/** The options of {@link tileGridOf}. */
export interface TileGridOfOptions extends CrsOptions {}

/** The options of {@link tileMatrixSetOf}. */
export interface TileMatrixSetOfOptions extends CrsOptions {}

/** The options of {@link tileSourceOf}. */
export interface TileSourceOptions {
  /**
   * The grid: its name in the document, or what {@link tileGridOf} gave for it with options.
   */
  readonly grid: string | TileGrid;
  /**
   * The name of the style.
   *
   * @defaultValue The style that the document says is the default, or else the first.
   */
  readonly style?: string;
  /**
   * The format of the tiles, such as `image/png`.
   *
   * @defaultValue The first that the layer has.
   */
  readonly format?: string;
  /**
   * The value of dimensions, by their name in any case. Any text is taken, also one that the document
   * does not list, since servers can have ranges.
   *
   * @defaultValue The default value of each dimension in the document.
   */
  readonly dimensions?: Readonly<Record<string, string>>;
  /**
   * How to ask: `"rest"` with a template, `"kvp"` with parameters.
   *
   * @defaultValue With a template, when the layer has one for the format.
   */
  readonly encoding?: "rest" | "kvp";
}
