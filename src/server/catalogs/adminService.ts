import type { AdminCatalogSummary, Visibility } from "@/lib/catalogApiTypes";
import { rotateEditorCode } from "@/server/auth/accessService";
import { failure, success, type Result } from "@/server/result";
import type { Services } from "@/server/services";
import { deleteCatalogById, findCatalogBySlug, listCatalogs, updateVisibility } from "./catalogRepository";
import { toAdminSummary } from "./catalogSummaries";

export async function listAllCatalogs(services: Services): Promise<AdminCatalogSummary[]> {
  return (await listCatalogs(services.sql)).map(toAdminSummary);
}

export async function changeVisibility(services: Services, slug: string, visibility: Visibility): Promise<Result<AdminCatalogSummary>> {
  const record = await findCatalogBySlug(services.sql, slug);
  if (!record) return failure({ kind: "notFound" });
  await updateVisibility(services.sql, record.id, visibility, services.now());
  const updated = await findCatalogBySlug(services.sql, slug);
  return updated ? success(toAdminSummary(updated)) : failure({ kind: "notFound" });
}

export async function removeCatalog(services: Services, slug: string): Promise<Result<true>> {
  const record = await findCatalogBySlug(services.sql, slug);
  if (!record) return failure({ kind: "notFound" });
  await deleteCatalogById(services.sql, record.id);
  return success(true);
}

export async function resetEditorCode(services: Services, slug: string): Promise<Result<{ editorCode: string }>> {
  const record = await findCatalogBySlug(services.sql, slug);
  if (!record) return failure({ kind: "notFound" });
  return success(await rotateEditorCode(services, record.id));
}
