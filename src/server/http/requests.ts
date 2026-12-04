import { createHmac } from "node:crypto";
import type { z } from "zod";
import { BEARER_PREFIX } from "@/lib/catalogApiTypes";
import { MAX_CATALOG_BYTES } from "@/server/catalogs/preparedCatalog";
import { failure, success, type Result } from "@/server/result";

const MAX_REQUEST_BYTES = MAX_CATALOG_BYTES + 64 * 1024;
const UNKNOWN_CLIENT = "unknown";
const CLIENT_ID_LENGTH = 32;
const INVALID_JSON_MESSAGE = "Die Anfrage enthält kein gültiges JSON.";
const INVALID_REQUEST_MESSAGE = "Die Anfrage ist unvollständig oder ungültig.";

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !!origin && origin === new URL(request.url).origin;
}

function addressAddedByNearestProxy(request: Request): string | undefined {
  return request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || undefined;
}

export function clientId(request: Request, secret: string): string {
  const address = addressAddedByNearestProxy(request) ?? request.headers.get("x-real-ip") ?? UNKNOWN_CLIENT;
  return createHmac("sha256", secret).update(address).digest("hex").slice(0, CLIENT_ID_LENGTH);
}

export function bearerToken(request: Request): string | undefined {
  const header = request.headers.get("authorization");
  return header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() || undefined : undefined;
}

export async function readJson<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<Result<z.infer<Schema>>> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) return failure({ kind: "tooLarge" });
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > MAX_REQUEST_BYTES) return failure({ kind: "tooLarge" });
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return failure({ kind: "invalid", message: INVALID_JSON_MESSAGE });
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return failure({ kind: "invalid", message: INVALID_REQUEST_MESSAGE, details: parsed.error.issues.map((issue) => issue.message) });
  }
  return success(parsed.data);
}
