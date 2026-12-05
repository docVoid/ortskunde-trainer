import type { ErrorResponse } from "@/lib/catalogApiTypes";
import type { Failure } from "@/server/result";

const HTTP_STATUS = {
  noContent: 204,
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  conflict: 409,
  payloadTooLarge: 413,
  tooManyRequests: 429,
  serverError: 500,
} as const;

export const NO_STORE = "no-store";

const FAILURE_STATUS: Record<Failure["kind"], number> = {
  invalid: HTTP_STATUS.badRequest,
  notFound: HTTP_STATUS.notFound,
  unauthorized: HTTP_STATUS.unauthorized,
  wrongCredentials: HTTP_STATUS.unauthorized,
  tooManyAttempts: HTTP_STATUS.tooManyRequests,
  creationLimit: HTTP_STATUS.tooManyRequests,
  slugTaken: HTTP_STATUS.conflict,
  tooLarge: HTTP_STATUS.payloadTooLarge,
  conflict: HTTP_STATUS.conflict,
};

const FAILURE_MESSAGE: Record<Exclude<Failure["kind"], "invalid" | "conflict">, string> = {
  notFound: "Katalog nicht gefunden.",
  unauthorized: "Nicht angemeldet oder Zugang abgelaufen.",
  wrongCredentials: "Kennung oder Code stimmt nicht.",
  tooManyAttempts: "Zu viele Versuche. Bitte später erneut versuchen.",
  creationLimit: "Von diesem Anschluss wurden in den letzten 24 Stunden schon zu viele Online-Kataloge angelegt. Bitte morgen erneut versuchen. Lokal erstellen und exportieren geht weiterhin.",
  slugTaken: "Diese Kennung ist schon vergeben.",
  tooLarge: "Der Katalog ist zu groß (höchstens 2 MB).",
};

export function jsonResponse(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", NO_STORE);
  return Response.json(data, { ...init, headers });
}

export function emptyResponse(headers?: HeadersInit): Response {
  return new Response(null, { status: HTTP_STATUS.noContent, headers });
}

function errorResponse(status: number, body: ErrorResponse): Response {
  return jsonResponse(body, { status });
}

function failureMessage(reason: Failure): string {
  if (reason.kind === "invalid") return reason.message;
  if (reason.kind === "conflict") return `Der Katalog wurde inzwischen geändert (jetzt Version ${reason.currentVersion}). Bitte neu laden.`;
  return FAILURE_MESSAGE[reason.kind];
}

export function failureResponse(reason: Failure, overrideMessage?: string): Response {
  return errorResponse(FAILURE_STATUS[reason.kind], {
    error: overrideMessage ?? failureMessage(reason),
    details: reason.kind === "invalid" ? reason.details : undefined,
    currentVersion: reason.kind === "conflict" ? reason.currentVersion : undefined,
  });
}

export function forbiddenOriginResponse(): Response {
  return errorResponse(HTTP_STATUS.forbidden, { error: "Anfrage von fremder Herkunft abgelehnt." });
}

export function serverErrorResponse(): Response {
  return errorResponse(HTTP_STATUS.serverError, { error: "Serverfehler. Bitte später erneut versuchen." });
}
