import { getTagName, type XmlAdapter, XmlDataError } from "@xmlez/adapter";

import type { ServerException } from "../types.js";
import { exceptionsIn } from "./exceptions-in.js";

/**
 * Parses what a server says that went wrong, which it gives in place of a tile or of feature info.
 *
 * It takes what servers give, also when that is not by the standard: without a version, with the text
 * right in the exception, or the `<ServiceExceptionReport>` of WMS. Many errors are not XML at
 * all but HTML or JSON, so look at the content type first.
 *
 * @param xml - The `<ExceptionReport>` document.
 * @param adapter - Parses the XML, such as `domParserAdapter` from `@xmlez/adapter-domparser`.
 * @returns The exceptions in it.
 * @throws `XmlDataError` from `@xmlez/adapter` when it is another document, and what the adapter throws
 * when `xml` is not well-formed.
 *
 * @example
 * ```ts
 * import { parseException } from "@wmts-ts/parser";
 * import { domParserAdapter } from "@xmlez/adapter-domparser";
 *
 * for (const { code, texts } of parseException(xml, domParserAdapter)) {
 *   console.error(code, ...texts); // "TileOutOfRange", "TILECOL is out of range, maximum value is 3"
 * }
 * ```
 */
export function parseException(xml: string, adapter: XmlAdapter): readonly ServerException[] {
  const [root] = adapter.parse(xml);
  const exceptions = exceptionsIn(root);
  if (exceptions === undefined) {
    const name = getTagName(root);
    throw new XmlDataError(`/${name}`, `expected <ExceptionReport>, got <${name}>`);
  }
  return exceptions;
}
