import {
  BEARER_PREFIX,
  versionEtag,
  type AdminCatalogSummary,
  type CatalogResponse,
  type CreateCatalogRequest,
  type CreatedCatalogResponse,
  type EditorCatalogInfo,
  type ErrorResponse,
  type PublicCatalogSummary,
  type SaveCatalogRequest,
  type Visibility,
} from "./catalogApiTypes";
import { validateCatalog, type Catalog } from "./schema";
import type { StoredCatalog, UpdateCheckResult } from "./catalogLibrary";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; details?: string[]; currentVersion?: number };

const NO_CONNECTION_STATUS = 0;
const NO_CONNECTION_MESSAGE = "Keine Verbindung zum Server. Bitte später erneut versuchen.";
const UNEXPECTED_MESSAGE = "Der Server hat unerwartet geantwortet.";
const INVALID_CATALOG_MESSAGE = "Der Server hat einen ungültigen Katalog geliefert.";
const JSON_HEADERS = { "Content-Type": "application/json" };
const HTTP_NO_CONTENT = 204;
const HTTP_NOT_MODIFIED = 304;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;

const catalogsPath = "/api/catalogs";
const catalogPath = (slug: string) => `${catalogsPath}/${encodeURIComponent(slug)}`;
const adminCatalogPath = (slug: string) => `/api/admin/catalogs/${encodeURIComponent(slug)}`;

async function errorFrom(response: Response): Promise<ApiResult<never>> {
  const body = (await response.json().catch(() => null)) as ErrorResponse | null;
  return {
    ok: false,
    status: response.status,
    error: body?.error ?? UNEXPECTED_MESSAGE,
    details: body?.details,
    currentVersion: body?.currentVersion,
  };
}

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, { ...init, credentials: "same-origin", cache: "no-store" });
    if (!response.ok) return errorFrom(response);
    const data = response.status === HTTP_NO_CONTENT ? (null as T) : ((await response.json()) as T);
    return { ok: true, data };
  } catch {
    return { ok: false, status: NO_CONNECTION_STATUS, error: NO_CONNECTION_MESSAGE };
  }
}

function sendJson(method: string, body?: unknown): RequestInit {
  return body === undefined ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(body) };
}

function authorization(accessToken?: string): HeadersInit {
  return accessToken ? { Authorization: `${BEARER_PREFIX}${accessToken}` } : {};
}

export interface LoadedCatalog {
  slug: string;
  version: number;
  catalog: Catalog;
}

function toLoadedCatalog(response: CatalogResponse): ApiResult<LoadedCatalog> {
  const validated = validateCatalog(response.catalog);
  if (!validated.ok) return { ok: false, status: 0, error: INVALID_CATALOG_MESSAGE, details: validated.errors };
  return { ok: true, data: { slug: response.slug, version: response.version, catalog: validated.catalog } };
}

export async function fetchCatalog(slug: string, accessToken?: string): Promise<ApiResult<LoadedCatalog>> {
  const result = await request<CatalogResponse>(catalogPath(slug), { headers: authorization(accessToken) });
  return result.ok ? toLoadedCatalog(result.data) : result;
}

export async function checkForUpdate(stored: StoredCatalog): Promise<UpdateCheckResult> {
  if (!stored.slug || stored.version === undefined) return { kind: "failed" };
  try {
    const response = await fetch(catalogPath(stored.slug), {
      cache: "no-store",
      headers: { ...authorization(stored.accessToken), "If-None-Match": versionEtag(stored.version) },
    });
    if (response.status === HTTP_NOT_MODIFIED) return { kind: "unchanged" };
    if (response.status === HTTP_UNAUTHORIZED || response.status === HTTP_FORBIDDEN) return { kind: "revoked" };
    if (response.status === HTTP_NOT_FOUND) return { kind: "unavailable" };
    if (!response.ok) return { kind: "failed" };
    const loaded = toLoadedCatalog((await response.json()) as CatalogResponse);
    if (!loaded.ok) return { kind: "failed" };
    if (loaded.data.version <= stored.version) return { kind: "unchanged" };
    return { kind: "updated", version: loaded.data.version, catalog: loaded.data.catalog };
  } catch {
    return { kind: "failed" };
  }
}

export function listPublicCatalogs() {
  return request<{ catalogs: PublicCatalogSummary[] }>(catalogsPath);
}

export function unlockCatalog(slug: string, memberCode: string) {
  return request<{ accessToken: string }>(`${catalogPath(slug)}/unlock`, sendJson("POST", { memberCode }));
}

export function createCatalog(body: CreateCatalogRequest) {
  return request<CreatedCatalogResponse>(catalogsPath, sendJson("POST", body));
}

export function loginEditor(slug: string, editorCode: string) {
  return request<EditorCatalogInfo>(`${catalogPath(slug)}/editor-session`, sendJson("POST", { editorCode }));
}

export function editorSession(slug: string) {
  return request<EditorCatalogInfo>(`${catalogPath(slug)}/editor-session`);
}

export function logoutEditor(slug: string) {
  return request<null>(`${catalogPath(slug)}/editor-session`, sendJson("DELETE"));
}

export function saveCatalog(slug: string, body: SaveCatalogRequest) {
  return request<{ version: number }>(catalogPath(slug), sendJson("PUT", body));
}

export function rotateMemberCode(slug: string, signOutDevices: boolean) {
  return request<{ memberCode: string }>(`${catalogPath(slug)}/member-code`, sendJson("POST", { signOutDevices }));
}

export function rotateEditorCode(slug: string) {
  return request<{ editorCode: string }>(`${catalogPath(slug)}/editor-code`, sendJson("POST"));
}

export function requestPublication(slug: string) {
  return request<EditorCatalogInfo>(`${catalogPath(slug)}/publication-request`, sendJson("PUT"));
}

export function withdrawPublicationRequest(slug: string) {
  return request<EditorCatalogInfo>(`${catalogPath(slug)}/publication-request`, sendJson("DELETE"));
}

export function adminSession() {
  return request<{ authenticated: true }>("/api/admin/session");
}

export function loginAdmin(password: string) {
  return request<{ authenticated: true }>("/api/admin/session", sendJson("POST", { password }));
}

export function logoutAdmin() {
  return request<null>("/api/admin/session", sendJson("DELETE"));
}

export function listAllCatalogs() {
  return request<{ catalogs: AdminCatalogSummary[] }>("/api/admin/catalogs");
}

export function setVisibility(slug: string, visibility: Visibility) {
  return request<AdminCatalogSummary>(adminCatalogPath(slug), sendJson("PATCH", { visibility }));
}

export function deleteCatalog(slug: string) {
  return request<null>(adminCatalogPath(slug), sendJson("DELETE"));
}

export function resetEditorCode(slug: string) {
  return request<{ editorCode: string }>(`${adminCatalogPath(slug)}/editor-code`, sendJson("POST"));
}
