import { getAttributes, getChildren, getTagName, isXmlText, type XmlElement } from "@xmlez/adapter";

import type { ServerException } from "../types.js";

const localName = (element: XmlElement): string => getTagName(element).replace(/^.*:/, "");

/** All text in `element`, also that in the elements in it. */
function textIn(element: XmlElement): string {
  return getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : textIn(node)))
    .join("");
}

function childrenNamed(parent: XmlElement, name: string): readonly XmlElement[] {
  return getChildren(parent).filter(
    (node): node is XmlElement => !isXmlText(node) && localName(node) === name,
  );
}

function exceptionOf(element: XmlElement): ServerException {
  const { exceptionCode, code = exceptionCode, locator } = getAttributes(element);
  const texts = childrenNamed(element, "ExceptionText");
  return {
    ...(code !== undefined && { code }),
    ...(locator !== undefined && { locator }),
    // Some servers write the text right in the exception.
    texts: (texts.length > 0 ? texts : [element])
      .map((one) => textIn(one).trim())
      .filter((text) => text !== ""),
  };
}

/**
 * The exceptions in `root`, or `undefined` when it is another document. It is known by its name alone,
 * since servers leave out its version, and have namespaces of other versions of OWS.
 */
export function exceptionsIn(root: XmlElement): readonly ServerException[] | undefined {
  switch (localName(root)) {
    case "ExceptionReport":
      return childrenNamed(root, "Exception").map(exceptionOf);
    // Of WMS. Proxies in front of servers give it for WMTS too.
    case "ServiceExceptionReport":
      return childrenNamed(root, "ServiceException").map(exceptionOf);
    default:
      return undefined;
  }
}
