/** `schema` without its `<include>` elements. The copy in `schemas/` stays as it was published. */
export function withoutIncludes(schema: string, location: string): string {
  const changed = schema.replace(/<((?:\w+:)?)include\b[^>]*?(?:\/>|>[\s\S]*?<\/\1include>)/g, "");
  if (changed === schema) {
    throw new Error(`${location} has no includes to leave out`);
  }
  return changed;
}
