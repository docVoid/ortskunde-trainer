import { createHmac, timingSafeEqual } from "node:crypto";

export interface MemberAccess {
  catalogId: string;
  generation: number;
}

const TOKEN_PURPOSE = "member-access";
const TOKEN_SEPARATOR = ".";
const PAYLOAD_SEPARATOR = ":";

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${TOKEN_PURPOSE}${PAYLOAD_SEPARATOR}${payload}`).digest();
}

export function signAccessToken(access: MemberAccess, secret: string): string {
  const payload = Buffer.from(`${access.catalogId}${PAYLOAD_SEPARATOR}${access.generation}`).toString("base64url");
  return `${payload}${TOKEN_SEPARATOR}${signature(payload, secret).toString("base64url")}`;
}

export function verifyAccessToken(token: string, secret: string): MemberAccess | null {
  const [payload, givenSignature, ...rest] = token.split(TOKEN_SEPARATOR);
  if (!payload || !givenSignature || rest.length > 0) return null;
  const expected = signature(payload, secret);
  const given = Buffer.from(givenSignature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const [catalogId, generationText] = Buffer.from(payload, "base64url").toString("utf8").split(PAYLOAD_SEPARATOR);
  const generation = Number(generationText);
  if (!catalogId || !Number.isInteger(generation)) return null;
  return { catalogId, generation };
}
