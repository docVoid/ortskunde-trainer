import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { versionEtag } from "@/lib/catalogApiTypes";
import { createEmptyCatalog } from "@/lib/catalogEditing";
import type { Catalog } from "@/lib/schema";
import { KEPT_VERSIONS, storedVersionCount } from "@/server/catalogs/catalogService";
import { findCatalogBySlug } from "@/server/catalogs/catalogRepository";
import { apiRequest, createTestServices, sessionCookie, TEST_ADMIN_PASSWORD, type TestServices } from "@/testing/apiTestKit";
import { sampleCatalog } from "@/testing/catalogFixtures";
import * as admin from "./adminHandlers";
import * as catalogs from "./catalogHandlers";
import * as editor from "./editorHandlers";

let services: TestServices;
let slugCounter = 0;

beforeAll(async () => {
  services = await createTestServices();
});

afterAll(async () => services.close());

function nextSlug(): string {
  slugCounter += 1;
  return `wehr-${slugCounter}`;
}

async function body<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

async function createCatalog(slug = nextSlug(), catalog: Catalog = sampleCatalog()) {
  const response = await catalogs.create(
    apiRequest("POST", "/api/catalogs", {
      body: { slug, region: "Musterstadt", publisher: "FF Musterstadt", rightsConfirmed: true, catalog },
      headers: { "x-forwarded-for": `10.1.0.${slugCounter}` },
    }),
    services,
  );
  expect(response.status).toBe(201);
  const created = await body<{ slug: string; memberCode: string; editorCode: string }>(response);
  return { ...created, editorCookie: sessionCookie(response) };
}

async function unlock(slug: string, memberCode: string, clientIp = "10.0.0.1") {
  return catalogs.unlock(
    apiRequest("POST", `/api/catalogs/${slug}/unlock`, { body: { memberCode }, headers: { "x-forwarded-for": clientIp } }),
    services,
    slug,
  );
}

async function memberToken(slug: string, memberCode: string): Promise<string> {
  const response = await unlock(slug, memberCode);
  expect(response.status).toBe(200);
  return (await body<{ accessToken: string }>(response)).accessToken;
}

function read(slug: string, options: { token?: string; cookie?: string; etag?: string } = {}) {
  const headers: Record<string, string> = options.etag ? { "if-none-match": options.etag } : {};
  return catalogs.read(apiRequest("GET", `/api/catalogs/${slug}`, { token: options.token, cookie: options.cookie, headers, origin: null }), services, slug);
}

function save(slug: string, cookie: string, baseVersion: number, hint = "geändert") {
  return editor.save(
    apiRequest("PUT", `/api/catalogs/${slug}`, { cookie, body: { baseVersion, catalog: sampleCatalog({ hint }) } }),
    services,
    slug,
  );
}

async function adminCookie(): Promise<string> {
  const response = await admin.login(apiRequest("POST", "/api/admin/session", { body: { password: TEST_ADMIN_PASSWORD } }), services);
  expect(response.status).toBe(200);
  return sessionCookie(response);
}

describe("creating catalogs", () => {
  it("returns codes once, starts an editor session and keeps the catalog private", async () => {
    const created = await createCatalog();
    expect(created.memberCode).toMatch(/^\w{4}$/);
    expect(created.editorCode).toMatch(/^\w{4}-\w{4}$/);
    expect(created.editorCookie).toMatch(/^editor-session=/);
    const listed = await body<{ catalogs: { slug: string }[] }>(await catalogs.listPublic(apiRequest("GET", "/api/catalogs"), services));
    expect(listed.catalogs.map((c) => c.slug)).not.toContain(created.slug);
    expect((await read(created.slug)).status).toBe(404);
  });

  it("stores no codes in plain text", async () => {
    const created = await createCatalog();
    const record = await findCatalogBySlug(services.sql, created.slug);
    expect(record?.memberCodeHash).not.toContain(created.memberCode.replaceAll("-", ""));
    expect(record?.memberCodeHash.startsWith("hmac-sha256:")).toBe(true);
  });

  it("accepts a new catalog without entries", async () => {
    const empty = createEmptyCatalog({ name: "Leerer Katalog", startName: "Wache", startPoint: [9.99, 48.4] });
    const created = await createCatalog(nextSlug(), empty);
    const record = await findCatalogBySlug(services.sql, created.slug);
    expect(record?.entryCount).toBe(0);
  });

  it("rejects missing rights confirmation, invalid catalogs, taken slugs and foreign origins", async () => {
    const valid = { slug: nextSlug(), region: "R", publisher: "P", rightsConfirmed: true, catalog: sampleCatalog() };
    const post = (requestBody: unknown, origin?: string) =>
      catalogs.create(apiRequest("POST", "/api/catalogs", { body: requestBody, origin, headers: { "x-forwarded-for": "10.2.0.1" } }), services);
    expect((await post({ ...valid, rightsConfirmed: false })).status).toBe(400);
    const invalid = await post({ ...valid, catalog: { ...sampleCatalog(), format: "other" } });
    expect(invalid.status).toBe(400);
    expect((await body<{ details: string[] }>(invalid)).details.join(" ")).toMatch(/keine Katalogdatei/);
    expect((await post(valid)).status).toBe(201);
    expect((await post(valid)).status).toBe(409);
    expect((await post({ ...valid, slug: nextSlug() }, "https://evil.example")).status).toBe(403);
  });

  it("limits creations per client", async () => {
    const fresh = await createTestServices();
    try {
      const post = () =>
        catalogs.create(
          apiRequest("POST", "/api/catalogs", {
            body: { slug: nextSlug(), region: "R", publisher: "P", rightsConfirmed: true, catalog: sampleCatalog() },
            headers: { "x-forwarded-for": "10.9.9.9" },
          }),
          fresh,
        );
      const statuses = [];
      for (let i = 0; i < 6; i++) statuses.push((await post()).status);
      expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
      expect((await (await post()).json()).error).toContain("zu viele Online-Kataloge");
    } finally {
      await fresh.close();
    }
  });

  it("allows many creations when the limit is relaxed for local development", async () => {
    const fresh = await createTestServices({ relaxedCreationLimit: true });
    try {
      const statuses = [];
      for (let i = 0; i < 6; i++) {
        const response = await catalogs.create(
          apiRequest("POST", "/api/catalogs", {
            body: { slug: nextSlug(), region: "R", publisher: "P", rightsConfirmed: true, catalog: sampleCatalog() },
            headers: { "x-forwarded-for": "10.9.7.7" },
          }),
          fresh,
        );
        statuses.push(response.status);
      }
      expect(statuses).toEqual([201, 201, 201, 201, 201, 201]);
    } finally {
      await fresh.close();
    }
  });

  it("counts probes for taken slugs as creation attempts", async () => {
    const fresh = await createTestServices();
    try {
      const post = (slug: string) =>
        catalogs.create(
          apiRequest("POST", "/api/catalogs", {
            body: { slug, region: "R", publisher: "P", rightsConfirmed: true, catalog: sampleCatalog() },
            headers: { "x-forwarded-for": "10.9.8.8" },
          }),
          fresh,
        );
      const statuses = [(await post("vergeben")).status];
      for (let i = 0; i < 5; i++) statuses.push((await post("vergeben")).status);
      expect(statuses).toEqual([201, 409, 409, 409, 409, 429]);
    } finally {
      await fresh.close();
    }
  });
});

describe("unlocking and reading", () => {
  it("answers unknown slugs and wrong codes the same way", async () => {
    const created = await createCatalog();
    const wrongCode = await unlock(created.slug, "AAAA", "10.0.1.1");
    const unknownSlug = await unlock("gibt-es-nicht", created.memberCode, "10.0.1.1");
    expect(wrongCode.status).toBe(401);
    expect(unknownSlug.status).toBe(401);
    expect(await body(wrongCode)).toEqual(await body(unknownSlug));
  });

  it("accepts the member code in any spelling and serves the catalog with an ETag", async () => {
    const created = await createCatalog();
    const token = await memberToken(created.slug, created.memberCode.replaceAll("-", "").toLowerCase());
    const response = await read(created.slug, { token });
    expect(response.status).toBe(200);
    expect(response.headers.get("etag")).toBe(versionEtag(1));
    const loaded = await body<{ version: number; catalog: { name: string; demo: boolean } }>(response);
    expect(loaded.version).toBe(1);
    expect(loaded.catalog.name).toBe("Testkatalog");
    expect((await read(created.slug, { token, etag: versionEtag(1) })).status).toBe(304);
  });

  it("locks a client after repeated wrong codes, even for the right code", async () => {
    const created = await createCatalog();
    for (let i = 0; i < 5; i++) expect((await unlock(created.slug, "AAAA", "10.0.2.2")).status).toBe(401);
    expect((await unlock(created.slug, created.memberCode, "10.0.2.2")).status).toBe(429);
    expect((await unlock(created.slug, created.memberCode, "10.0.2.3")).status).toBe(200);
  });

  it("counts parallel wrong codes without losing any", async () => {
    const created = await createCatalog();
    const statuses = await Promise.all(Array.from({ length: 12 }, () => unlock(created.slug, "AAAA", "10.0.3.3").then((r) => r.status)));
    expect(statuses.filter((status) => status === 401)).toHaveLength(5);
    expect(statuses.filter((status) => status === 429)).toHaveLength(7);
  });

  it("does not count successful unlocks against the limits", async () => {
    const created = await createCatalog();
    for (let i = 0; i < 8; i++) expect((await unlock(created.slug, created.memberCode, "10.0.4.4")).status).toBe(200);
  });
});

describe("editing", () => {
  it("saves new versions and rejects stale base versions", async () => {
    const created = await createCatalog();
    const token = await memberToken(created.slug, created.memberCode);
    const saved = await save(created.slug, created.editorCookie, 1, "Version 2");
    expect(saved.status).toBe(200);
    expect(await body(saved)).toEqual({ version: 2 });
    const stale = await save(created.slug, created.editorCookie, 1);
    expect(stale.status).toBe(409);
    expect((await body<{ currentVersion: number }>(stale)).currentVersion).toBe(2);
    expect((await read(created.slug, { token, etag: versionEtag(1) })).status).toBe(200);
  });

  it("keeps only the most recent versions", async () => {
    const created = await createCatalog();
    for (let version = 1; version <= KEPT_VERSIONS + 2; version++) expect((await save(created.slug, created.editorCookie, version)).status).toBe(200);
    const record = await findCatalogBySlug(services.sql, created.slug);
    expect(await storedVersionCount(services, record!.id)).toBe(KEPT_VERSIONS);
  });

  it("refuses edits without the editor session of this catalog", async () => {
    const first = await createCatalog();
    const second = await createCatalog();
    expect((await save(first.slug, "", 1)).status).toBe(401);
    expect((await save(first.slug, second.editorCookie, 1)).status).toBe(401);
  });

  it("logs editors in with the editor code", async () => {
    const created = await createCatalog();
    const wrong = await editor.login(apiRequest("POST", `/api/catalogs/${created.slug}/editor-session`, { body: { editorCode: "AAAA" } }), services, created.slug);
    expect(wrong.status).toBe(401);
    const right = await editor.login(
      apiRequest("POST", `/api/catalogs/${created.slug}/editor-session`, { body: { editorCode: created.editorCode } }),
      services,
      created.slug,
    );
    expect(right.status).toBe(200);
    expect((await save(created.slug, sessionCookie(right), 1)).status).toBe(200);
  });

  it("locks editor logins per client only", async () => {
    const created = await createCatalog();
    const login = (editorCode: string, clientIp: string) =>
      editor.login(
        apiRequest("POST", `/api/catalogs/${created.slug}/editor-session`, { body: { editorCode }, headers: { "x-forwarded-for": clientIp } }),
        services,
        created.slug,
      );
    for (let i = 0; i < 5; i++) expect((await login("AAAA-AAAA", "10.3.0.1")).status).toBe(401);
    expect((await login(created.editorCode, "10.3.0.1")).status).toBe(429);
    expect((await login(created.editorCode, "10.3.0.2")).status).toBe(200);
  });

  it("signs out devices only when asked when the member code changes", async () => {
    const created = await createCatalog();
    const token = await memberToken(created.slug, created.memberCode);
    const rotate = (signOutDevices: boolean) =>
      editor.newMemberCode(
        apiRequest("POST", `/api/catalogs/${created.slug}/member-code`, { cookie: created.editorCookie, body: { signOutDevices } }),
        services,
        created.slug,
      );
    const kept = await body<{ memberCode: string }>(await rotate(false));
    expect((await read(created.slug, { token })).status).toBe(200);
    expect((await unlock(created.slug, created.memberCode)).status).toBe(401);
    expect((await unlock(created.slug, kept.memberCode)).status).toBe(200);
    await rotate(true);
    expect((await read(created.slug, { token })).status).toBe(401);
  });

  it("replaces the editor code and keeps the current session", async () => {
    const created = await createCatalog();
    const rotated = await editor.newEditorCode(
      apiRequest("POST", `/api/catalogs/${created.slug}/editor-code`, { cookie: created.editorCookie }),
      services,
      created.slug,
    );
    const { editorCode } = await body<{ editorCode: string }>(rotated);
    expect(editorCode).not.toBe(created.editorCode);
    expect((await save(created.slug, created.editorCookie, 1)).status).toBe(200);
  });
});

describe("administration", () => {
  it("rejects wrong passwords and anonymous access", async () => {
    const wrong = await admin.login(apiRequest("POST", "/api/admin/session", { body: { password: "falsch" } }), services);
    expect(wrong.status).toBe(401);
    expect((await body<{ error: string }>(wrong)).error).toMatch(/Passwort/);
    expect((await admin.list(apiRequest("GET", "/api/admin/catalogs", { origin: null }), services)).status).toBe(401);
  });

  it("locks admin logins per client without locking out everyone", async () => {
    const login = (password: string, clientIp: string) =>
      admin.login(apiRequest("POST", "/api/admin/session", { body: { password }, headers: { "x-forwarded-for": clientIp } }), services);
    for (let i = 0; i < 5; i++) expect((await login("falsch", "10.4.0.1")).status).toBe(401);
    expect((await login(TEST_ADMIN_PASSWORD, "10.4.0.1")).status).toBe(429);
    for (let i = 0; i < 25; i++) await login("falsch", `10.4.1.${i}`);
    expect((await login(TEST_ADMIN_PASSWORD, "10.4.0.2")).status).toBe(200);
  });

  it("publishes requested catalogs and deletes catalogs", async () => {
    const created = await createCatalog();
    const token = await memberToken(created.slug, created.memberCode);
    const requested = await editor.requestPublication(
      apiRequest("PUT", `/api/catalogs/${created.slug}/publication-request`, { cookie: created.editorCookie }),
      services,
      created.slug,
    );
    expect((await body<{ publicationRequestedAt: string | null }>(requested)).publicationRequestedAt).not.toBeNull();

    const cookie = await adminCookie();
    const all = await body<{ catalogs: { slug: string; publicationRequestedAt: string | null }[] }>(
      await admin.list(apiRequest("GET", "/api/admin/catalogs", { cookie, origin: null }), services),
    );
    expect(all.catalogs.find((c) => c.slug === created.slug)?.publicationRequestedAt).not.toBeNull();

    const published = await admin.updateVisibility(
      apiRequest("PATCH", `/api/admin/catalogs/${created.slug}`, { cookie, body: { visibility: "public" } }),
      services,
      created.slug,
    );
    expect(published.status).toBe(200);
    expect((await read(created.slug)).status).toBe(200);
    const listed = await body<{ catalogs: { slug: string }[] }>(await catalogs.listPublic(apiRequest("GET", "/api/catalogs"), services));
    expect(listed.catalogs.map((c) => c.slug)).toContain(created.slug);

    const removed = await admin.remove(apiRequest("DELETE", `/api/admin/catalogs/${created.slug}`, { cookie }), services, created.slug);
    expect(removed.status).toBe(204);
    expect((await read(created.slug, { token })).status).toBe(404);
  });

  it("resets a lost editor code and ends existing editor sessions", async () => {
    const created = await createCatalog();
    const cookie = await adminCookie();
    const reset = await admin.newEditorCode(apiRequest("POST", `/api/admin/catalogs/${created.slug}/editor-code`, { cookie }), services, created.slug);
    const { editorCode } = await body<{ editorCode: string }>(reset);
    expect((await save(created.slug, created.editorCookie, 1)).status).toBe(401);
    const login = await editor.login(apiRequest("POST", `/api/catalogs/${created.slug}/editor-session`, { body: { editorCode } }), services, created.slug);
    expect(login.status).toBe(200);
  });

  it("expires admin sessions", async () => {
    const cookie = await adminCookie();
    services.advance(9 * 60 * 60 * 1000);
    expect((await admin.session(apiRequest("GET", "/api/admin/session", { cookie, origin: null }), services)).status).toBe(401);
  });
});
