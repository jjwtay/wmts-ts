/**
 * Is thrown when a grid is in a coordinate reference system whose axis order or unit is not known.
 * With a wrong one the tiles are at another place, so they are not guessed: pass them as options.
 */
export class UnknownCrsError extends Error {
  override readonly name = "UnknownCrsError";
  /** The coordinate reference system. */
  readonly crs: string;

  /**
   * @param crs - The coordinate reference system.
   * @param options - The names of the options that are needed.
   */
  constructor(crs: string, options: readonly string[]) {
    super(`The coordinate reference system "${crs}" is not known: pass ${options.join(" and ")}`);
    this.crs = crs;
  }
}
