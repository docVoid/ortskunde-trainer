import { describe, expect, it } from "@jest/globals";
import { readServerConfig } from "./config";

const LONG_SECRET = "x".repeat(32);
const BASE_ENV = { DATABASE_URL: "postgres://local", TOKEN_SECRET: LONG_SECRET, CODE_PEPPER: LONG_SECRET };

describe("server config", () => {
  it("accepts a short admin password for local development", () => {
    expect(readServerConfig({ ...BASE_ENV, ADMIN_PASSWORD: "gwen" }).adminPassword).toBe("gwen");
  });

  it("requires a long admin password when hosted on Vercel", () => {
    expect(() => readServerConfig({ ...BASE_ENV, ADMIN_PASSWORD: "gwen", VERCEL: "1" })).toThrow(/ADMIN_PASSWORD/);
    expect(readServerConfig({ ...BASE_ENV, ADMIN_PASSWORD: "y".repeat(16), VERCEL: "1" }).adminPassword).toHaveLength(16);
  });

  it("names missing variables", () => {
    expect(() => readServerConfig({ ...BASE_ENV })).toThrow(/ADMIN_PASSWORD/);
  });
});
