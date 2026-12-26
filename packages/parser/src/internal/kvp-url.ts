import type { Capabilities, HTTPGet } from "@wmts-ts/wmts100";

/** Whether parameters can be sent to a URL. One that does not say its encoding is for them. */
function takesParameters({ Constraint = [] }: HTTPGet): boolean {
  const encodings = Constraint.filter(({ name }) => name === "GetEncoding").flatMap(
    ({ AllowedValues }) => AllowedValues?.items ?? [],
  );
  return (
    encodings.length === 0 ||
    encodings.some((one) => one.kind === "Value" && one.value.trim().toUpperCase() === "KVP")
  );
}

/** The URL for the parameters of `operation`, such as `GetTile`, when the server has one. */
export function kvpUrl(capabilities: Capabilities, operation: string): string | undefined {
  return (capabilities.OperationsMetadata?.Operation ?? [])
    .filter(({ name }) => name === operation)
    .flatMap(({ DCP }) => DCP.flatMap(({ HTTP }) => HTTP?.items ?? []))
    .filter((item): item is HTTPGet => item.kind === "Get")
    .find((item) => item.href !== undefined && takesParameters(item))?.href;
}
