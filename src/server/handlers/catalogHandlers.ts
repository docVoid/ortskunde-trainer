import { createCatalogRequestSchema, unlockRequestSchema, versionEtag, type CatalogResponse, type CreatedCatalogResponse } from "@/lib/catalogApiTypes";
import { editorSessionCatalogId, isAdminSession, SESSION_DURATION_MS, startEditorSession, unlockCatalog } from "@/server/auth/accessService";
import { createCatalog, findReadableCatalog, listPublicCatalogs, loadCurrentCatalog, type CatalogReader } from "@/server/catalogs/catalogService";
import { readSessionCookie, sessionCookieHeader } from "@/server/http/cookies";
import { bearerToken, clientId, isSameOrigin, readJson } from "@/server/http/requests";
import { failureResponse, forbiddenOriginResponse, jsonResponse } from "@/server/http/responses";
import type { Services } from "@/server/services";

const HTTP_CREATED = 201;
const HTTP_NOT_MODIFIED = 304;
const PUBLIC_CACHE_CONTROL = "no-cache";
const PRIVATE_CACHE_CONTROL = "private, no-cache";

export async function listPublic(_request: Request, services: Services): Promise<Response> {
  return jsonResponse({ catalogs: await listPublicCatalogs(services) });
}

export async function create(request: Request, services: Services): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  const body = await readJson(request, createCatalogRequestSchema);
  if (!body.ok) return failureResponse(body.failure);
  const created = await createCatalog(services, body.value, clientId(request, services.config.tokenSecret));
  if (!created.ok) return failureResponse(created.failure);
  const { catalogId, slug, memberCode, editorCode } = created.value;
  const sessionToken = await startEditorSession(services, catalogId);
  const response: CreatedCatalogResponse = { slug, memberCode, editorCode };
  return jsonResponse(response, {
    status: HTTP_CREATED,
    headers: { "Set-Cookie": sessionCookieHeader(request, "editor", sessionToken, SESSION_DURATION_MS.editor) },
  });
}

async function catalogReader(request: Request, services: Services): Promise<CatalogReader> {
  const [editorCatalogId, isAdmin] = await Promise.all([
    editorSessionCatalogId(services, readSessionCookie(request, "editor")),
    isAdminSession(services, readSessionCookie(request, "admin")),
  ]);
  return { accessToken: bearerToken(request), editorCatalogId, isAdmin };
}

export async function read(request: Request, services: Services, slug: string): Promise<Response> {
  const found = await findReadableCatalog(services, slug, await catalogReader(request, services));
  if (!found.ok) return failureResponse(found.failure);
  const record = found.value;
  const headers = {
    ETag: versionEtag(record.currentVersion),
    "Cache-Control": record.visibility === "public" ? PUBLIC_CACHE_CONTROL : PRIVATE_CACHE_CONTROL,
  };
  if (request.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: HTTP_NOT_MODIFIED, headers });
  const response: CatalogResponse = { slug: record.slug, version: record.currentVersion, catalog: await loadCurrentCatalog(services, record) };
  return jsonResponse(response, { headers });
}

export async function unlock(request: Request, services: Services, slug: string): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  const body = await readJson(request, unlockRequestSchema);
  if (!body.ok) return failureResponse(body.failure);
  const unlocked = await unlockCatalog(services, slug, body.value.memberCode, clientId(request, services.config.tokenSecret));
  return unlocked.ok ? jsonResponse(unlocked.value) : failureResponse(unlocked.failure);
}
