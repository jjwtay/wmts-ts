import { XmlDataError } from "@xmlez/adapter";

import type { ServerException } from "../types.js";

function textOf({ code, texts }: ServerException): string {
  return [code, texts.join(", ")].filter((part) => part !== undefined && part !== "").join(": ");
}

/**
 * Is thrown when a server answers a request for its capabilities with an exception. The `reason` has what the
 * server says. It is an `XmlDataError` of `@xmlez/adapter`, as for any other document that was not
 * asked for.
 */
export class ServerExceptionError extends XmlDataError {
  override readonly name = "ServerExceptionError";
  /** What the server says, as {@link parseException} gives it. */
  readonly exceptions: readonly ServerException[];

  /** @param exceptions - What the server says. */
  constructor(exceptions: readonly ServerException[]) {
    const text = exceptions
      .map(textOf)
      .filter((one) => one !== "")
      .join("; ");
    super(
      "/ExceptionReport",
      text === ""
        ? "the server reports an error, and does not say which"
        : `the server reports an error: ${text}`,
    );
    this.exceptions = exceptions;
  }
}
