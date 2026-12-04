import { describe, expect, it } from "@jest/globals";
import { signAccessToken, verifyAccessToken } from "./accessTokens";
import { afterAttempt, afterRefund, isLocked, type AttemptPolicy } from "./attempts";
import { generateCode, normalizeCode, EDITOR_CODE_LENGTH, MEMBER_CODE_LENGTH } from "./codes";
import { hashCatalogCode, verifyCatalogCode } from "./catalogCodes";
import { secretsMatch } from "./hashing";

const SECRET = "test-secret-that-is-long-enough-for-hmac";
const PEPPER = "test-pepper";

describe("codes", () => {
  it("generates grouped Crockford codes of the requested length", () => {
    expect(generateCode(MEMBER_CODE_LENGTH)).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(generateCode(EDITOR_CODE_LENGTH)).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  });

  it("does not repeat codes", () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateCode(EDITOR_CODE_LENGTH)));
    expect(codes.size).toBe(200);
  });

  it("normalizes typical typing variants", () => {
    expect(normalizeCode(" k7qm-3xpa 9trd ")).toBe("K7QM3XPA9TRD");
    expect(normalizeCode("oil")).toBe("011");
  });
});

describe("catalog codes", () => {
  it("verifies the right code in any spelling and rejects others", () => {
    const stored = hashCatalogCode("K7QM-3XPA", PEPPER);
    expect(stored.startsWith("hmac-sha256:")).toBe(true);
    expect(stored).not.toContain("K7QM");
    expect(verifyCatalogCode("k7qm 3xpa", stored, PEPPER)).toBe(true);
    expect(verifyCatalogCode("K7QM-3XPB", stored, PEPPER)).toBe(false);
    expect(verifyCatalogCode("K7QM-3XPA", stored, "other-pepper")).toBe(false);
    expect(verifyCatalogCode("K7QM-3XPA", undefined, PEPPER)).toBe(false);
  });

  it("compares plain secrets of any length", () => {
    expect(secretsMatch("admin-password", "admin-password")).toBe(true);
    expect(secretsMatch("admin-password", "admin-passwort")).toBe(false);
    expect(secretsMatch("short", "a-much-longer-secret")).toBe(false);
  });
});

describe("access tokens", () => {
  const access = { catalogId: "0b9c1f4e-6c9a-4f39-9b0c-5d4a2f9e8a11", generation: 3 };

  it("round-trips a valid token", () => {
    expect(verifyAccessToken(signAccessToken(access, SECRET), SECRET)).toEqual(access);
  });

  it("rejects tampered tokens and foreign secrets", () => {
    const token = signAccessToken(access, SECRET);
    const forged = signAccessToken({ ...access, generation: 4 }, "another-secret");
    expect(verifyAccessToken(token, "another-secret")).toBeNull();
    expect(verifyAccessToken(`${forged.split(".")[0]}.${token.split(".")[1]}`, SECRET)).toBeNull();
    expect(verifyAccessToken("garbage", SECRET)).toBeNull();
  });
});

describe("attempts", () => {
  const policy: AttemptPolicy = { maxAttempts: 3, windowMs: 1000, lockMs: 5000 };
  const start = new Date(0);
  const at = (ms: number) => new Date(start.getTime() + ms);

  it("locks after the maximum number of attempts within the window", () => {
    const first = afterAttempt(undefined, at(0), policy);
    const second = afterAttempt(first, at(100), policy);
    expect(isLocked(second, at(100))).toBe(false);
    const third = afterAttempt(second, at(200), policy);
    expect(isLocked(third, at(200))).toBe(true);
    expect(isLocked(third, at(5200))).toBe(false);
  });

  it("gives back a successful attempt, including a lock it caused", () => {
    const second = afterAttempt(afterAttempt(undefined, at(0), policy), at(100), policy);
    const lockedBySuccess = afterAttempt(second, at(200), policy);
    const refunded = afterRefund(lockedBySuccess, policy);
    expect(refunded.count).toBe(2);
    expect(isLocked(refunded, at(300))).toBe(false);
    expect(afterRefund({ ...refunded, count: 0 }, policy).count).toBe(0);
  });

  it("starts a new window after the window expired", () => {
    const first = afterAttempt(undefined, at(0), policy);
    const later = afterAttempt(afterAttempt(first, at(10), policy), at(2000), policy);
    expect(later.count).toBe(1);
    expect(isLocked(later, at(2000))).toBe(false);
  });
});
