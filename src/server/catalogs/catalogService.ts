import type { CreateCatalogRequest, PublicCatalogSummary, SaveCatalogRequest } from "@/lib/catalogApiTypes";
import { verifyAccessToken } from "@/server/auth/accessTokens";
import { releaseAttempt, reserveAttempt, type AttemptScope } from "@/server/auth/attemptRepository";
import { ATTEMPT_POLICIES } from "@/server/auth/attempts";
import { hashCatalogCode } from "@/server/auth/catalogCodes";
import { generateCode, EDITOR_CODE_LENGTH, MEMBER_CODE_LENGTH } from "@/server/auth/codes";
import { failure, success, type Result } from "@/server/result";
import type { Services } from "@/server/services";
import {
  countVersions,
  findCatalogById,
  findCatalogBySlug,
  insertCatalog,
  insertVersion,
  listCatalogs,
  loadVersionData,
  lockCatalog,
  pruneVersionsBefore,
  updateCurrentVersion,
  updatePublicationRequest,
  type CatalogRecord,
} from "./catalogRepository";
import { toPublicSummary } from "./catalogSummaries";
import { prepareCatalog } from "./preparedCatalog";

export const KEPT_VERSIONS = 10;
const FIRST_VERSION = 1;

export interface CreatedCatalog {
  catalogId: string;
  slug: string;
  memberCode: string;
  editorCode: string;
}

export interface CatalogReader {
  accessToken?: string;
  editorCatalogId?: string | null;
  isAdmin?: boolean;
}

function creationScopes(clientId: string, relaxed: boolean): AttemptScope[] {
  if (relaxed) return [{ key: `create:development:${clientId}`, policy: ATTEMPT_POLICIES.createInDevelopment }];
  return [
    { key: `create:client:${clientId}`, policy: ATTEMPT_POLICIES.createPerClient },
    { key: "create:global", policy: ATTEMPT_POLICIES.createGlobal },
  ];
}

export async function listPublicCatalogs(services: Services): Promise<PublicCatalogSummary[]> {
  return (await listCatalogs(services.sql, "public")).map(toPublicSummary);
}

export async function createCatalog(services: Services, request: CreateCatalogRequest, clientId: string): Promise<Result<CreatedCatalog>> {
  const now = services.now();
  const scopes = creationScopes(clientId, services.config.relaxedCreationLimit);
  if (!(await reserveAttempt(services.sql, scopes, now))) return failure({ kind: "creationLimit" });
  const created = await insertNewCatalog(services, request, now);
  if (!created.ok && created.failure.kind !== "slugTaken") await releaseAttempt(services.sql, scopes, now);
  return created;
}

async function insertNewCatalog(services: Services, request: CreateCatalogRequest, now: Date): Promise<Result<CreatedCatalog>> {
  const prepared = prepareCatalog(request.catalog);
  if (!prepared.ok) return prepared;
  if (await findCatalogBySlug(services.sql, request.slug)) return failure({ kind: "slugTaken" });

  const memberCode = generateCode(MEMBER_CODE_LENGTH);
  const editorCode = generateCode(EDITOR_CODE_LENGTH);
  const pepper = services.config.codePepper;
  const memberCodeHash = hashCatalogCode(memberCode, pepper);
  const editorCodeHash = hashCatalogCode(editorCode, pepper);
  const { catalog, content } = prepared.value;

  const catalogId = await services.sql.transaction(async (sql) => {
    const id = await insertCatalog(sql, {
      ...content,
      slug: request.slug,
      region: request.region,
      publisher: request.publisher,
      memberCodeHash,
      editorCodeHash,
      rightsConfirmedAt: now,
      now,
    });
    if (id) await insertVersion(sql, { catalogId: id, version: FIRST_VERSION, data: catalog, byteSize: content.byteSize, changeNote: null, now });
    return id;
  });
  if (!catalogId) return failure({ kind: "slugTaken" });
  return success({ catalogId, slug: request.slug, memberCode, editorCode });
}

function readerMayRead(services: Services, record: CatalogRecord, reader: CatalogReader): Result<CatalogRecord> {
  if (record.visibility === "public" || reader.isAdmin || reader.editorCatalogId === record.id) return success(record);
  const access = reader.accessToken ? verifyAccessToken(reader.accessToken, services.config.tokenSecret) : null;
  if (!access || access.catalogId !== record.id) return failure({ kind: "notFound" });
  if (access.generation !== record.memberAccessGeneration) return failure({ kind: "unauthorized" });
  return success(record);
}

export async function findReadableCatalog(services: Services, slug: string, reader: CatalogReader): Promise<Result<CatalogRecord>> {
  const record = await findCatalogBySlug(services.sql, slug);
  if (!record) return failure({ kind: "notFound" });
  return readerMayRead(services, record, reader);
}

export async function loadCurrentCatalog(services: Services, record: CatalogRecord): Promise<unknown> {
  return loadVersionData(services.sql, record.id, record.currentVersion);
}

export async function saveCatalogVersion(services: Services, catalogId: string, request: SaveCatalogRequest): Promise<Result<{ version: number }>> {
  const prepared = prepareCatalog(request.catalog);
  if (!prepared.ok) return prepared;
  const now = services.now();
  return services.sql.transaction(async (sql) => {
    const record = await lockCatalog(sql, catalogId);
    if (!record) return failure({ kind: "notFound" });
    if (record.currentVersion !== request.baseVersion) return failure({ kind: "conflict", currentVersion: record.currentVersion });
    const version = record.currentVersion + 1;
    const { catalog, content } = prepared.value;
    await insertVersion(sql, { catalogId, version, data: catalog, byteSize: content.byteSize, changeNote: request.changeNote || null, now });
    await updateCurrentVersion(sql, catalogId, version, content, now);
    await pruneVersionsBefore(sql, catalogId, version - KEPT_VERSIONS + 1);
    return success({ version });
  });
}

export async function storedVersionCount(services: Services, catalogId: string): Promise<number> {
  return countVersions(services.sql, catalogId);
}

export async function setPublicationRequest(services: Services, catalogId: string, requested: boolean): Promise<Result<CatalogRecord>> {
  const record = await findCatalogById(services.sql, catalogId);
  if (!record) return failure({ kind: "notFound" });
  if (record.visibility === "public" && requested) return success(record);
  await updatePublicationRequest(services.sql, catalogId, requested ? services.now() : null);
  const updated = await findCatalogById(services.sql, catalogId);
  return updated ? success(updated) : failure({ kind: "notFound" });
}
