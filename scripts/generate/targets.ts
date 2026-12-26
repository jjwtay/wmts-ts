/** What is generated: a types module and a parser module for each kind of document. */

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** The URL of the schema; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /** Where the types are written, relative to the repository root. */
  readonly types: string;
  /** The npm name of the package that has the types. */
  readonly typesPackage: string;
  /** Where the parser is written, relative to the repository root. */
  readonly parser: string;
  /** The URLs of the schemas whose includes are left out. */
  readonly withoutIncludes: readonly string[];
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

const BASE = "http://schemas.opengis.net/wmts/1.0";

export const TARGETS: readonly GenerateTarget[] = [
  {
    schema: `${BASE}/wmtsGetCapabilities_response.xsd`,
    types: "packages/wmts100/src/generated/capabilities.ts",
    typesPackage: "@wmts-ts/wmts100",
    parser: "packages/parser/src/generated/capabilities.xml.ts",
    // It includes the schemas of all requests and answers, and with that of GetFeatureInfo all of
    // GML 3.1.1. The types and the parser would be twelve times as large, and capabilities have none of it.
    withoutIncludes: [`${BASE}/wmts.xsd`],
    knownWarnings: [
      // A bounding box can come before and after the other elements. All are read, as one list.
      'complexType "DatasetDescriptionSummaryBaseType": the order of an element with more than one place in the content is not kept: "BoundingBox"',
    ],
  },
];
