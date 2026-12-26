import type { TileSource } from "../types.js";

/** A value as a part of a path. A colon and a comma can be there, and names of levels have them. */
function escaped(value: string | number): string {
  return encodeURIComponent(value).replaceAll("%3A", ":").replaceAll("%2C", ",");
}

/** What to add to a source that has no value for the variable `name`. */
function advice(name: string): string {
  const lower = name.toLowerCase();
  return lower === "style" || lower === "layer" ? `add "${lower}"` : 'add it to "dimensions"';
}

/** `template` with a value for each of its variables, whatever the case of their names. */
export function filled(
  template: string,
  source: TileSource,
  values: Readonly<Record<string, string | number>>,
): string {
  const { grid, matrixSet = grid.id, layer, style, dimensions } = source;
  const all = new Map(
    Object.entries({ ...dimensions, layer, style, tilematrixset: matrixSet, ...values }).map(
      ([name, value]) => [name.toLowerCase(), value],
    ),
  );
  return template.replace(/\{([^{}]+)\}/g, (variable, name: string) => {
    const value = all.get(name.toLowerCase());
    if (value === undefined) {
      throw new Error(
        `The template has ${variable}, and the source has no value for it: ${advice(name)}`,
      );
    }
    return escaped(value);
  });
}
