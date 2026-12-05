import { createHmac } from "node:crypto";
import { normalizeCode } from "./codes";
import { secretsMatch } from "./hashing";

const CODE_HASH_PREFIX = "hmac-sha256:";

export function hashCatalogCode(code: string, pepper: string): string {
  return `${CODE_HASH_PREFIX}${createHmac("sha256", pepper).update(normalizeCode(code), "utf8").digest("base64url")}`;
}

export function verifyCatalogCode(code: string, storedHash: string | undefined, pepper: string): boolean {
  return !!storedHash && secretsMatch(hashCatalogCode(code, pepper), storedHash);
}
