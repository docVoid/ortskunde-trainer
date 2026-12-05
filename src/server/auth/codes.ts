import { randomBytes } from "node:crypto";

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const ALPHABET_MASK = CROCKFORD_ALPHABET.length - 1;
const GROUP_SIZE = 4;
const GROUP_SEPARATOR = "-";

export const MEMBER_CODE_LENGTH = 4;
export const EDITOR_CODE_LENGTH = 8;

function grouped(code: string): string {
  return code.match(new RegExp(`.{1,${GROUP_SIZE}}`, "g"))?.join(GROUP_SEPARATOR) ?? code;
}

export function generateCode(length: number): string {
  const characters = [...randomBytes(length)].map((byte) => CROCKFORD_ALPHABET[byte & ALPHABET_MASK]);
  return grouped(characters.join(""));
}

export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}
