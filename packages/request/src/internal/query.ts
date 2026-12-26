import type { BaseUrl, OtherParameters } from "../types.js";

/** The parameters of a request, by name. */
export type Query = Readonly<Record<string, string | number>>;

/** The name of a parameter as written in a URL, to compare: WMTS ignores its case. */
function nameOf(parameter: string): string {
  const name = parameter.replace(/=.*$/s, "");
  try {
    return decodeURIComponent(name).toUpperCase();
  } catch {
    return name.toUpperCase();
  }
}

function written(parameters: OtherParameters): readonly string[] {
  return Object.entries(parameters).map(
    ([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
  );
}

/**
 * `base` with `query` and `params` in its query. What it has already is kept as it is written, apart
 * from the parameters that are added, and from a version: that of the request counts.
 */
export function withQuery(base: BaseUrl, query: Query, params: OtherParameters = {}): string {
  const others = written(params);
  const replaced = new Set(others.map(nameOf));
  const own = [...written(query).filter((one) => !replaced.has(nameOf(one))), ...others];
  const names = new Set([...own.map(nameOf), ...("SERVICE" in query ? ["VERSION"] : [])]);
  const [address = "", ...rest] = (typeof base === "string" ? base : base.href)
    .replace(/#.*$/s, "")
    .split("?");
  const kept = rest
    .join("?")
    .split("&")
    .filter((parameter) => parameter !== "" && !names.has(nameOf(parameter)));
  const all = [...kept, ...own];
  return all.length === 0 ? address : `${address}?${all.join("&")}`;
}
