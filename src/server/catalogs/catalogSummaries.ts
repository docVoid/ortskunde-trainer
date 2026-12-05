import type { AdminCatalogSummary, EditorCatalogInfo, PublicCatalogSummary } from "@/lib/catalogApiTypes";
import type { CatalogRecord } from "./catalogRepository";

export function toPublicSummary(record: CatalogRecord): PublicCatalogSummary {
  return {
    slug: record.slug,
    name: record.name,
    region: record.region,
    publisher: record.publisher,
    entryCount: record.entryCount,
    version: record.currentVersion,
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toAdminSummary(record: CatalogRecord): AdminCatalogSummary {
  return {
    ...toPublicSummary(record),
    visibility: record.visibility,
    publicationRequestedAt: record.publicationRequestedAt?.toISOString() ?? null,
    byteSize: record.byteSize,
    createdAt: record.createdAt.toISOString(),
  };
}

export function toEditorInfo(record: CatalogRecord): EditorCatalogInfo {
  return {
    slug: record.slug,
    region: record.region,
    publisher: record.publisher,
    visibility: record.visibility,
    publicationRequestedAt: record.publicationRequestedAt?.toISOString() ?? null,
    version: record.currentVersion,
  };
}
