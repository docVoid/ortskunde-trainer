import { editorCatalog, isAdminSession } from "@/server/auth/accessService";
import { findCatalogBySlug, type CatalogRecord } from "@/server/catalogs/catalogRepository";
import { readSessionCookie } from "@/server/http/cookies";
import { isSameOrigin } from "@/server/http/requests";
import { failureResponse, forbiddenOriginResponse } from "@/server/http/responses";
import type { Services } from "@/server/services";

export type EditorAction = (record: CatalogRecord, sessionToken: string | undefined) => Promise<Response>;

export async function asEditor(request: Request, services: Services, slug: string, action: EditorAction): Promise<Response> {
  if (request.method !== "GET" && !isSameOrigin(request)) return forbiddenOriginResponse();
  const sessionToken = readSessionCookie(request, "editor");
  const editor = await editorCatalog(services, slug, sessionToken);
  return editor.ok ? action(editor.value, sessionToken) : failureResponse(editor.failure);
}

export async function asEditorOrAdmin(request: Request, services: Services, slug: string, action: EditorAction): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  const sessionToken = readSessionCookie(request, "editor");
  const editor = await editorCatalog(services, slug, sessionToken);
  if (editor.ok) return action(editor.value, sessionToken);
  if (!(await isAdminSession(services, readSessionCookie(request, "admin")))) return failureResponse(editor.failure);
  const record = await findCatalogBySlug(services.sql, slug);
  return record ? action(record, undefined) : failureResponse({ kind: "notFound" });
}

export async function asAdmin(request: Request, services: Services, action: () => Promise<Response>): Promise<Response> {
  if (request.method !== "GET" && !isSameOrigin(request)) return forbiddenOriginResponse();
  if (!(await isAdminSession(services, readSessionCookie(request, "admin")))) return failureResponse({ kind: "unauthorized" });
  return action();
}
