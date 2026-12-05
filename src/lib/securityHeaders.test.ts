import { describe, expect, it } from "@jest/globals";
import { BASEMAP_ORIGIN } from "./mapStyle";
import { securityHeaders } from "./securityHeaders";

function policy(isDevelopment: boolean): string {
  return securityHeaders(isDevelopment).find((header) => header.key === "Content-Security-Policy")?.value ?? "";
}

describe("securityHeaders", () => {
  it("allows the basemap and forbids framing", () => {
    expect(policy(false)).toContain(`connect-src 'self' ${BASEMAP_ORIGIN}`);
    expect(policy(false)).toContain("frame-ancestors 'none'");
  });

  it("only allows eval during development", () => {
    expect(policy(true)).toContain("'unsafe-eval'");
    expect(policy(false)).not.toContain("'unsafe-eval'");
  });

  it("upgrades insecure requests only when hosted", () => {
    expect(policy(false)).toContain("upgrade-insecure-requests");
    expect(policy(true)).not.toContain("upgrade-insecure-requests");
  });
});
