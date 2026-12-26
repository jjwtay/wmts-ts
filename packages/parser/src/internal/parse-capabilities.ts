import type { Capabilities } from "@wmts-ts/wmts100";
import type { XmlAdapter } from "@xmlez/adapter";

import { parseCapabilities as parse } from "../generated/capabilities.xml.js";
import type { ParseOptions } from "../types.js";
import { exceptionsIn } from "./exceptions-in.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { readOptions } from "./read-options.js";
import { ServerExceptionError } from "./server-exception.js";

/**
 * Parses the capabilities of a WMTS 1.0.0 server.
 *
 * The result has what the document has. {@link layersOf} gives its layers, {@link tileGridOf} its
 * grids, and {@link tileSourceOf} what `getTileUrl` of `@wmts-ts/request` needs.
 *
 * @param xml - The capabilities document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @param options - What happens with content that cannot be read; see {@link ParseOptions}.
 * @returns The `<Capabilities>` root element, typed by `@wmts-ts/wmts100`.
 * @throws {@link ServerExceptionError} when the server says that something went wrong;
 * `XmlDataError` from `@xmlez/adapter` when it is another document, and with `errors: "throw"` also
 * when content does not fit the types; and what the adapter throws when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { layersOf, parseCapabilities } from "@wmts-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * const capabilities = parseCapabilities(xml, domParserAdapter, {
 *   onReport: ({ message, path }) => console.warn(message, path),
 * });
 * layersOf(capabilities).map((layer) => layer.Identifier.value);
 * ```
 */
export function parseCapabilities(
  xml: string,
  adapter: XmlAdapter,
  options?: ParseOptions,
): Capabilities {
  const document = adapter.parse(xml);
  const exceptions = exceptionsIn(document[0]);
  if (exceptions !== undefined) {
    throw new ServerExceptionError(exceptions);
  }
  return parse(xml, parsedAdapter(adapter, document), readOptions(options));
}
