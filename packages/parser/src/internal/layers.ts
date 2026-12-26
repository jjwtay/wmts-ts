import type { Capabilities, DatasetDescriptionSummary, Layer } from "@wmts-ts/wmts100";

function flat(descriptions: readonly (DatasetDescriptionSummary | Layer)[] = []): readonly Layer[] {
  return descriptions.flatMap((one) => [
    ...(one.kind === "Layer" ? [one] : []),
    ...flat(one.DatasetDescriptionSummary),
  ]);
}

/**
 * The layers of a server. In the document they are in `Contents.DatasetDescriptionSummary`, since that is the
 * element that a `<Layer>` takes the place of.
 *
 * @param capabilities - What {@link parseCapabilities} gave.
 * @returns The layers, each before those in it.
 *
 * @example
 * ```ts
 * import { layersOf } from "@wmts-ts/parser";
 *
 * for (const { Identifier, Title } of layersOf(capabilities)) {
 *   console.log(Identifier.value, Title?.[0]?.value);
 * }
 * ```
 */
export function layersOf(capabilities: Capabilities): readonly Layer[] {
  return flat(capabilities.Contents?.DatasetDescriptionSummary);
}
