import { catalogBounds } from "@/lib/catalogBounds";
import { validateCatalog, type Catalog } from "@/lib/schema";
import { failure, success, type Result } from "@/server/result";
import type { CatalogContent } from "./catalogRepository";

export const MAX_CATALOG_BYTES = 2 * 1024 * 1024;

export interface PreparedCatalog {
  catalog: Catalog;
  content: CatalogContent;
}

const INVALID_CATALOG_MESSAGE = "Der Katalog ist ungültig.";

export function prepareCatalog(raw: unknown): Result<PreparedCatalog> {
  const validated = validateCatalog(raw);
  if (!validated.ok) return failure({ kind: "invalid", message: INVALID_CATALOG_MESSAGE, details: validated.errors });
  const catalog: Catalog = { ...validated.catalog, demo: false };
  const byteSize = Buffer.byteLength(JSON.stringify(catalog), "utf8");
  if (byteSize > MAX_CATALOG_BYTES) return failure({ kind: "tooLarge" });
  return success({
    catalog,
    content: { name: catalog.name, entryCount: catalog.entries.length, byteSize, bounds: catalogBounds(catalog) },
  });
}
