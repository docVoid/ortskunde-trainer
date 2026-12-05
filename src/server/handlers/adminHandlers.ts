import { adminLoginRequestSchema, visibilityRequestSchema } from "@/lib/catalogApiTypes";
import { endSession, isAdminSession, loginAdmin, SESSION_DURATION_MS } from "@/server/auth/accessService";
import { changeVisibility, listAllCatalogs, removeCatalog, resetEditorCode } from "@/server/catalogs/adminService";
import { clearedSessionCookieHeader, readSessionCookie, sessionCookieHeader } from "@/server/http/cookies";
import { clientId, isSameOrigin, readJson } from "@/server/http/requests";
import { emptyResponse, failureResponse, forbiddenOriginResponse, jsonResponse } from "@/server/http/responses";
import type { Result } from "@/server/result";
import type { Services } from "@/server/services";
import { asAdmin } from "./guards";

const WRONG_PASSWORD_MESSAGE = "Das Passwort stimmt nicht.";

function resultResponse<T>(result: Result<T>): Response {
  return result.ok ? jsonResponse(result.value) : failureResponse(result.failure);
}

export async function session(request: Request, services: Services): Promise<Response> {
  const authenticated = await isAdminSession(services, readSessionCookie(request, "admin"));
  return authenticated ? jsonResponse({ authenticated }) : failureResponse({ kind: "unauthorized" });
}

export async function login(request: Request, services: Services): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  const body = await readJson(request, adminLoginRequestSchema);
  if (!body.ok) return failureResponse(body.failure);
  const loggedIn = await loginAdmin(services, body.value.password, clientId(request, services.config.tokenSecret));
  if (!loggedIn.ok) return failureResponse(loggedIn.failure, loggedIn.failure.kind === "wrongCredentials" ? WRONG_PASSWORD_MESSAGE : undefined);
  return jsonResponse(
    { authenticated: true },
    { headers: { "Set-Cookie": sessionCookieHeader(request, "admin", loggedIn.value.sessionToken, SESSION_DURATION_MS.admin) } },
  );
}

export async function logout(request: Request, services: Services): Promise<Response> {
  if (!isSameOrigin(request)) return forbiddenOriginResponse();
  await endSession(services, readSessionCookie(request, "admin"));
  return emptyResponse({ "Set-Cookie": clearedSessionCookieHeader(request, "admin") });
}

export function list(request: Request, services: Services): Promise<Response> {
  return asAdmin(request, services, async () => jsonResponse({ catalogs: await listAllCatalogs(services) }));
}

export function updateVisibility(request: Request, services: Services, slug: string): Promise<Response> {
  return asAdmin(request, services, async () => {
    const body = await readJson(request, visibilityRequestSchema);
    if (!body.ok) return failureResponse(body.failure);
    return resultResponse(await changeVisibility(services, slug, body.value.visibility));
  });
}

export function remove(request: Request, services: Services, slug: string): Promise<Response> {
  return asAdmin(request, services, async () => {
    const removed = await removeCatalog(services, slug);
    return removed.ok ? emptyResponse() : failureResponse(removed.failure);
  });
}

export function newEditorCode(request: Request, services: Services, slug: string): Promise<Response> {
  return asAdmin(request, services, async () => resultResponse(await resetEditorCode(services, slug)));
}
