import type { SessionRole } from "@/server/auth/sessionRepository";

const SECURE_PREFIX = "__Host-";
const COOKIE_BASE_NAME: Record<SessionRole, string> = { admin: "admin-session", editor: "editor-session" };
const MS_PER_SECOND = 1000;

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

function cookieName(role: SessionRole, secure: boolean): string {
  return `${secure ? SECURE_PREFIX : ""}${COOKIE_BASE_NAME[role]}`;
}

export function readSessionCookie(request: Request, role: SessionRole): string | undefined {
  const name = cookieName(role, isSecureRequest(request));
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

function cookieAttributes(secure: boolean, maxAgeSeconds: number): string {
  return ["Path=/", "HttpOnly", "SameSite=Strict", `Max-Age=${maxAgeSeconds}`, ...(secure ? ["Secure"] : [])].join("; ");
}

export function sessionCookieHeader(request: Request, role: SessionRole, token: string, durationMs: number): string {
  const secure = isSecureRequest(request);
  return `${cookieName(role, secure)}=${encodeURIComponent(token)}; ${cookieAttributes(secure, Math.floor(durationMs / MS_PER_SECOND))}`;
}

export function clearedSessionCookieHeader(request: Request, role: SessionRole): string {
  const secure = isSecureRequest(request);
  return `${cookieName(role, secure)}=; ${cookieAttributes(secure, 0)}`;
}
