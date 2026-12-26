/** `names` in quotes, for an error. */
function quoted(names: readonly string[]): string {
  return names.length === 0 ? "none" : `only ${names.map((name) => `"${name}"`).join(", ")}`;
}

/** The item with the name `name`. The error for none starts with `missing`, and has the names there are. */
export function named<T>(
  items: readonly T[],
  nameOf: (item: T) => string,
  name: string,
  missing: string,
): T {
  const found = items.find((item) => nameOf(item) === name);
  if (found === undefined) {
    throw new Error(`${missing} "${name}", ${quoted(items.map(nameOf))}`);
  }
  return found;
}
