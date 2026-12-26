import type { Layer } from "@wmts-ts/wmts100";

import { named } from "./named.js";

/** The value of each dimension of `layer`: the one that was given, or else its default. */
export function dimensionsOf(
  { Identifier, Dimension = [] }: Layer,
  given: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const names = Dimension.map((one) => one.Identifier.value);
  const chosen = Object.entries(given).map(([name, value]): readonly [string, string] => {
    const known = names.find((one) => one.toLowerCase() === name.toLowerCase());
    const missing = `The layer "${Identifier.value}" has no dimension`;
    return [known ?? named(names, (one) => one, name, missing), value];
  });
  const defaults = Dimension.flatMap(({ Identifier: { value }, Default }) =>
    Default === undefined || Default === "" ? [] : [[value, Default] as const],
  );
  return Object.fromEntries([...defaults, ...chosen]);
}
