import { findCatalogById, findCatalogBySlug, updateEditorCode, updateMemberCode, type CatalogRecord } from "@/server/catalogs/catalogRepository";
import { failure, success, type Result } from "@/server/result";
import type { Services } from "@/server/services";
import { signAccessToken } from "./accessTokens";
import { deleteStaleAttempts, releaseAttempt, reserveAttempt, type AttemptScope } from "./attemptRepository";
import { ATTEMPT_POLICIES } from "./attempts";
import { hashCatalogCode, verifyCatalogCode } from "./catalogCodes";
import { generateCode, EDITOR_CODE_LENGTH, MEMBER_CODE_LENGTH } from "./codes";
import { secretsMatch } from "./hashing";
import { createSession, deleteEditorSessions, deleteExpiredSessions, deleteSession, findSession, type SessionRole } from "./sessionRepository";

const HOUR_MS = 60 * 60 * 1000;
export const SESSION_DURATION_MS: Record<SessionRole, number> = { admin: 8 * HOUR_MS, editor: 12 * HOUR_MS };

export interface EditorLogin {
  sessionToken: string;
  record: CatalogRecord;
}

async function cleanUp(services: Services, now: Date): Promise<void> {
  await Promise.all([deleteExpiredSessions(services.sql, now), deleteStaleAttempts(services.sql, now)]);
}

async function verifyWithLimits(
  services: Services,
  scopes: AttemptScope[],
  verify: () => boolean,
): Promise<Result<true>> {
  const now = services.now();
  await cleanUp(services, now);
  if (!(await reserveAttempt(services.sql, scopes, now))) return failure({ kind: "tooManyAttempts" });
  if (!verify()) return failure({ kind: "wrongCredentials" });
  await releaseAttempt(services.sql, scopes, now);
  return success(true);
}

function unlockScopes(slug: string, clientId: string): AttemptScope[] {
  return [
    { key: `unlock:client:${clientId}:${slug}`, policy: ATTEMPT_POLICIES.unlockPerClient },
    { key: `unlock:catalog:${slug}`, policy: ATTEMPT_POLICIES.unlockPerCatalog },
  ];
}

function editorScopes(slug: string, clientId: string): AttemptScope[] {
  return [{ key: `editor:client:${clientId}:${slug}`, policy: ATTEMPT_POLICIES.editorPerClient }];
}

export async function unlockCatalog(services: Services, slug: string, memberCode: string, clientId: string): Promise<Result<{ accessToken: string }>> {
  const record = await findCatalogBySlug(services.sql, slug);
  const verified = await verifyWithLimits(services, unlockScopes(slug, clientId), () =>
    verifyCatalogCode(memberCode, record?.memberCodeHash, services.config.codePepper),
  );
  if (!verified.ok || !record) return failure(verified.ok ? { kind: "wrongCredentials" } : verified.failure);
  return success({ accessToken: signAccessToken({ catalogId: record.id, generation: record.memberAccessGeneration }, services.config.tokenSecret) });
}

export async function loginEditor(services: Services, slug: string, editorCode: string, clientId: string): Promise<Result<EditorLogin>> {
  const record = await findCatalogBySlug(services.sql, slug);
  const verified = await verifyWithLimits(services, editorScopes(slug, clientId), () =>
    verifyCatalogCode(editorCode, record?.editorCodeHash, services.config.codePepper),
  );
  if (!verified.ok || !record) return failure(verified.ok ? { kind: "wrongCredentials" } : verified.failure);
  return success({ sessionToken: await startEditorSession(services, record.id), record });
}

export function startEditorSession(services: Services, catalogId: string): Promise<string> {
  const expiresAt = new Date(services.now().getTime() + SESSION_DURATION_MS.editor);
  return createSession(services.sql, { role: "editor", catalogId }, expiresAt);
}

export async function loginAdmin(services: Services, password: string, clientId: string): Promise<Result<{ sessionToken: string }>> {
  const scopes: AttemptScope[] = [{ key: `admin:client:${clientId}`, policy: ATTEMPT_POLICIES.adminPerClient }];
  const verified = await verifyWithLimits(services, scopes, () => secretsMatch(password, services.config.adminPassword));
  if (!verified.ok) return verified;
  const expiresAt = new Date(services.now().getTime() + SESSION_DURATION_MS.admin);
  return success({ sessionToken: await createSession(services.sql, { role: "admin", catalogId: null }, expiresAt) });
}

export async function editorCatalog(services: Services, slug: string, sessionToken: string | undefined): Promise<Result<CatalogRecord>> {
  if (!sessionToken) return failure({ kind: "unauthorized" });
  const session = await findSession(services.sql, sessionToken, "editor", services.now());
  const record = session?.catalogId ? await findCatalogById(services.sql, session.catalogId) : undefined;
  if (!record || record.slug !== slug) return failure({ kind: "unauthorized" });
  return success(record);
}

export async function editorSessionCatalogId(services: Services, sessionToken: string | undefined): Promise<string | null> {
  if (!sessionToken) return null;
  return (await findSession(services.sql, sessionToken, "editor", services.now()))?.catalogId ?? null;
}

export async function isAdminSession(services: Services, sessionToken: string | undefined): Promise<boolean> {
  if (!sessionToken) return false;
  return !!(await findSession(services.sql, sessionToken, "admin", services.now()));
}

export async function endSession(services: Services, sessionToken: string | undefined): Promise<void> {
  if (sessionToken) await deleteSession(services.sql, sessionToken);
}

export async function rotateMemberCode(services: Services, catalogId: string, signOutDevices: boolean): Promise<{ memberCode: string }> {
  const memberCode = generateCode(MEMBER_CODE_LENGTH);
  await updateMemberCode(services.sql, catalogId, hashCatalogCode(memberCode, services.config.codePepper), signOutDevices, services.now());
  return { memberCode };
}

export async function rotateEditorCode(services: Services, catalogId: string, keepSessionToken?: string): Promise<{ editorCode: string }> {
  const editorCode = generateCode(EDITOR_CODE_LENGTH);
  await updateEditorCode(services.sql, catalogId, hashCatalogCode(editorCode, services.config.codePepper), services.now());
  await deleteEditorSessions(services.sql, catalogId, keepSessionToken);
  return { editorCode };
}
