import { describe, expect, it } from "@jest/globals";
import { clientId } from "./requests";

const SECRET = "client-id-secret";

function requestFrom(headers: Record<string, string>): Request {
  return new Request("http://localhost/api/test", { headers });
}

describe("client id", () => {
  it("uses the address added by the nearest proxy, not one the client sent", () => {
    const honest = clientId(requestFrom({ "x-forwarded-for": "203.0.113.7" }), SECRET);
    const spoofed = clientId(requestFrom({ "x-forwarded-for": "198.51.100.1, 203.0.113.7" }), SECRET);
    expect(spoofed).toBe(honest);
  });

  it("tells different clients apart and falls back to x-real-ip", () => {
    const first = clientId(requestFrom({ "x-forwarded-for": "203.0.113.7" }), SECRET);
    const second = clientId(requestFrom({ "x-forwarded-for": "203.0.113.8" }), SECRET);
    expect(first).not.toBe(second);
    expect(clientId(requestFrom({ "x-real-ip": "203.0.113.7" }), SECRET)).toBe(first);
  });
});
