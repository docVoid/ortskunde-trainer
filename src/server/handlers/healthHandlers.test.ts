import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { apiRequest, createTestServices, type TestServices } from "@/testing/apiTestKit";
import { health } from "./healthHandlers";

let services: TestServices;

beforeAll(async () => {
  services = await createTestServices();
});

afterAll(async () => services.close());

describe("health", () => {
  it("reports ok when the database answers", async () => {
    const response = await health(apiRequest("GET", "/api/health/"), services);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("fails when the database is unreachable", async () => {
    const unreachable = { ...services, sql: { ...services.sql, query: () => Promise.reject(new Error("offline")) } };
    await expect(health(apiRequest("GET", "/api/health/"), unreachable)).rejects.toThrow("offline");
  });
});
