import { createHash, randomBytes } from "node:crypto";
import type { SqlClient } from "@/server/db/sqlClient";

export type SessionRole = "admin" | "editor";

export interface Session {
  role: SessionRole;
  catalogId: string | null;
}

const SESSION_TOKEN_BYTES = 32;

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(sql: SqlClient, session: Session, expiresAt: Date): Promise<string> {
  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  await sql.query("insert into sessions (token_hash, role, catalog_id, expires_at) values ($1, $2, $3, $4)", [
    hashSessionToken(token),
    session.role,
    session.catalogId,
    expiresAt,
  ]);
  return token;
}

export async function findSession(sql: SqlClient, token: string, role: SessionRole, now: Date): Promise<Session | undefined> {
  const rows = await sql.query<Session>(
    `select role, catalog_id as "catalogId" from sessions where token_hash = $1 and role = $2 and expires_at > $3`,
    [hashSessionToken(token), role, now],
  );
  return rows[0];
}

export async function deleteSession(sql: SqlClient, token: string): Promise<void> {
  await sql.query("delete from sessions where token_hash = $1", [hashSessionToken(token)]);
}

export async function deleteEditorSessions(sql: SqlClient, catalogId: string, keepToken?: string): Promise<void> {
  await sql.query("delete from sessions where catalog_id = $1 and token_hash <> $2", [catalogId, keepToken ? hashSessionToken(keepToken) : ""]);
}

export async function deleteExpiredSessions(sql: SqlClient, now: Date): Promise<void> {
  await sql.query("delete from sessions where expires_at <= $1", [now]);
}
