import type { Layer } from "@wmts-ts/wmts100";

/** What every template can have without a dimension. */
const VARIABLES: ReadonlySet<string> = new Set([
  "layer",
  "style",
  "tilematrixset",
  "tilematrix",
  "tilerow",
  "tilecol",
  "i",
  "j",
]);

/** The names of the dimensions in `template`, or `undefined` when one of them has no value. */
function dimensionsIn(
  template: string,
  dimensions: Readonly<Record<string, string>>,
): readonly string[] | undefined {
  const known = new Set(Object.keys(dimensions).map((name) => name.toLowerCase()));
  const names = Array.from(template.matchAll(/\{([^{}]+)\}/g), ([, name = ""]) =>
    name.toLowerCase(),
  ).filter((name) => !VARIABLES.has(name));
  return names.every((name) => known.has(name)) ? names : undefined;
}

/**
 * The template of `layer` for `resourceType` in `format`. Of several, it is the one with the most
 * dimensions that all have a value: servers have one with a time, and one for the newest.
 */
export function templateOf(
  { ResourceURL = [] }: Layer,
  resourceType: string,
  format: string,
  dimensions: Readonly<Record<string, string>>,
): string | undefined {
  const usable = ResourceURL.filter(
    (one) => one.resourceType === resourceType && one.format === format,
  ).flatMap(({ template }) => {
    const names = dimensionsIn(template, dimensions);
    return names === undefined ? [] : [{ template, count: names.length }];
  });
  return usable.toSorted((a, b) => b.count - a.count)[0]?.template;
}
