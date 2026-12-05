import { editorLoginRequestSchema, rotateMemberCodeRequestSchema, saveCatalogRequestSchema } from "@/lib/catalogApiTypes";
import { endSession, loginEditor, rotateEditorCode, rotateMemberCode, SESSION_DURATION_MS } from "@/server/auth/accessService";
import { toEditorInfo } from "@/server/catalogs/catalogSummaries";
import { saveCatalogVersion, setPublicationRequest } from "@/server/catalogs/catalogService";
import { clearedSessionCookieHeader, readSessionCookie, sessionCookieHeader } from "@/server/http/cookies";
import { clientId, isSameOrigin, readJson } from "@/server/http/requests";
import { emptyResponse, failureResponse, forbiddenOriginResponse, jsonResponse } from "@/server/http/responses";
import type { Services } from "@/server/services";
import { asEditor, asEditorOrAdmin } from "./guards";

export function sessionInfo(request: Request, services: Services, slug: string): Promise<Response> {
  return asEditor(request, services, slug, async (record) => jsonResponse(toEditorInfo(record)));
}

export async function login(request: Request, services: Services, slug: string): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  const body = await readJson(request, editorLoginRequestSchema);
  if (!body.ok) return failureResponse(body.failure);
  const loggedIn = await loginEditor(services, slug, body.value.editorCode, clientId(request, services.config.tokenSecret));
  if (!loggedIn.ok) return failureResponse(loggedIn.failure);
  return jsonResponse(toEditorInfo(loggedIn.value.record), {
    headers: { "Set-Cookie": sessionCookieHeader(request, "editor", loggedIn.value.sessionToken, SESSION_DURATION_MS.editor) },
  });
}

export async function logout(request: Request, services: Services): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  await endSession(services, readSessionCookie(request, "editor"));
  return emptyResponse({ "Set-Cookie": clearedSessionCookieHeader(request, "editor") });
}

export function save(request: Request, services: Services, slug: string): Promise<Response> {
  return asEditorOrAdmin(request, services, slug, async (record) => {
    const body = await readJson(request, saveCatalogRequestSchema);
    if (!body.ok) return failureResponse(body.failure);
    const saved = await saveCatalogVersion(services, record.id, body.value);
    return saved.ok ? jsonResponse(saved.value) : failureResponse(saved.failure);
  });
}

export function newMemberCode(request: Request, services: Services, slug: string): Promise<Response> {
  return asEditor(request, services, slug, async (record) => {
    const body = await readJson(request, rotateMemberCodeRequestSchema);
    if (!body.ok) return failureResponse(body.failure);
    return jsonResponse(await rotateMemberCode(services, record.id, body.value.signOutDevices));
  });
}

export function newEditorCode(request: Request, services: Services, slug: string): Promise<Response> {
  return asEditor(request, services, slug, async (record, sessionToken) => jsonResponse(await rotateEditorCode(services, record.id, sessionToken)));
}

function publicationRequest(requested: boolean) {
  return (request: Request, services: Services, slug: string): Promise<Response> =>
    asEditor(request, services, slug, async (record) => {
      const updated = await setPublicationRequest(services, record.id, requested);
      return updated.ok ? jsonResponse(toEditorInfo(updated.value)) : failureResponse(updated.failure);
    });
}

export const requestPublication = publicationRequest(true);
export const withdrawPublication = publicationRequest(false);
