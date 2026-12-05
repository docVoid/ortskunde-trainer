import type { Services } from "@/server/services";
import { createMigratedTestDatabase } from "./pgliteClient";

export const TEST_ORIGIN = "http://localhost";
export const TEST_ADMIN_PASSWORD = "test-admin-password";
const TEST_TOKEN_SECRET = "token-secret-for-tests-only-0123456789";
const TEST_CODE_PEPPER = "code-pepper-for-tests-only-0123456789";
const TEST_START_TIME = Date.UTC(2026, 11, 4);

export interface TestServices extends Services {
  advance: (ms: number) => void;
  close: () => Promise<void>;
}

export async function createTestServices({ relaxedCreationLimit = false } = {}): Promise<TestServices> {
  const { sql, close } = await createMigratedTestDatabase();
  let now = TEST_START_TIME;
  return {
    sql,
    config: { tokenSecret: TEST_TOKEN_SECRET, codePepper: TEST_CODE_PEPPER, adminPassword: TEST_ADMIN_PASSWORD, relaxedCreationLimit },
    now: () => new Date(now),
    advance: (ms) => {
      now += ms;
    },
    close,
  };
}

interface RequestOptions {
  body?: unknown;
  cookie?: string;
  token?: string;
  origin?: string | null;
  headers?: Record<string, string>;
}

export function apiRequest(method: string, path: string, options: RequestOptions = {}): Request {
  const headers = new Headers(options.headers);
  const origin = options.origin === undefined ? TEST_ORIGIN : options.origin;
  if (origin) headers.set("origin", origin);
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.token) headers.set("authorization", `Bearer ${options.token}`);
  if (options.body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${TEST_ORIGIN}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

export function sessionCookie(response: Response): string {
  return (response.headers.get("set-cookie") ?? "").split(";")[0];
}
