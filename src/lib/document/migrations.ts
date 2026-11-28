import { DOCUMENT_VERSION, posterDocumentSchema, type PosterDocument } from "./schema";

/**
 * Upgrades a document from version N to N + 1. Add one entry per schema change,
 * keyed by the version it upgrades *from*. Each step receives untyped data, because
 * old documents don't match the current types.
 */
type Migration = (doc: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, Migration> = {
  // v2: prices can be struck through ("old price"). Existing prices aren't.
  1: (doc) => ({
    ...doc,
    version: 2,
    elements: Array.isArray(doc.elements)
      ? doc.elements.map((el: unknown) =>
          isRecord(el) && el.type === "price" ? { strikethrough: false, ...el } : el,
        )
      : doc.elements,
  }),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export class DocumentParseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DocumentParseError";
  }
}

/**
 * The single entry point for documents coming from outside the app
 * (localStorage, imported JSON files). Migrates old versions, then validates.
 */
export function parseDocument(input: unknown): PosterDocument {
  if (!isRecord(input)) {
    throw new DocumentParseError("Poster data must be a JSON object.");
  }

  let doc = input;
  const startVersion = doc.version;
  if (typeof startVersion !== "number" || !Number.isInteger(startVersion) || startVersion < 1) {
    throw new DocumentParseError("Poster data has no valid version number.");
  }
  if (startVersion > DOCUMENT_VERSION) {
    throw new DocumentParseError(
      `This poster was made with a newer version of the app (v${startVersion}).`,
    );
  }

  for (let version = startVersion; version < DOCUMENT_VERSION; version++) {
    const migrate = MIGRATIONS[version];
    if (!migrate) {
      throw new DocumentParseError(`No migration from document version ${version}.`);
    }
    doc = migrate(doc);
  }

  const result = posterDocumentSchema.safeParse(doc);
  if (!result.success) {
    throw new DocumentParseError("Poster data is invalid.", { cause: result.error });
  }
  return result.data;
}
