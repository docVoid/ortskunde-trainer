import type { BoundingBox } from "@/lib/catalogBounds";
import type { Visibility } from "@/lib/catalogApiTypes";
import type { SqlClient } from "@/server/db/sqlClient";

export interface CatalogRecord {
  id: string;
  slug: string;
  name: string;
  region: string;
  publisher: string;
  visibility: Visibility;
  publicationRequestedAt: Date | null;
  memberCodeHash: string;
  memberAccessGeneration: number;
  editorCodeHash: string;
  currentVersion: number;
  entryCount: number;
  byteSize: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewCatalog {
  slug: string;
  name: string;
  region: string;
  publisher: string;
  memberCodeHash: string;
  editorCodeHash: string;
  rightsConfirmedAt: Date;
  entryCount: number;
  byteSize: number;
  bounds: BoundingBox | null;
  now: Date;
}

export interface CatalogContent {
  name: string;
  entryCount: number;
  byteSize: number;
  bounds: BoundingBox | null;
}

const CATALOG_COLUMNS = `id, slug, name, region, publisher, visibility,
  publication_requested_at as "publicationRequestedAt",
  member_code_hash as "memberCodeHash",
  member_access_generation as "memberAccessGeneration",
  editor_code_hash as "editorCodeHash",
  current_version as "currentVersion",
  entry_count as "entryCount",
  byte_size as "byteSize",
  created_at as "createdAt",
  updated_at as "updatedAt"`;

async function first<Row>(rows: Promise<Row[]>): Promise<Row | undefined> {
  return (await rows)[0];
}

export function findCatalogBySlug(sql: SqlClient, slug: string): Promise<CatalogRecord | undefined> {
  return first(sql.query<CatalogRecord>(`select ${CATALOG_COLUMNS} from catalogs where slug = $1`, [slug]));
}

export function findCatalogById(sql: SqlClient, id: string): Promise<CatalogRecord | undefined> {
  return first(sql.query<CatalogRecord>(`select ${CATALOG_COLUMNS} from catalogs where id = $1`, [id]));
}

export function lockCatalog(sql: SqlClient, id: string): Promise<CatalogRecord | undefined> {
  return first(sql.query<CatalogRecord>(`select ${CATALOG_COLUMNS} from catalogs where id = $1 for update`, [id]));
}

export function listCatalogs(sql: SqlClient, visibility?: Visibility): Promise<CatalogRecord[]> {
  return visibility
    ? sql.query<CatalogRecord>(`select ${CATALOG_COLUMNS} from catalogs where visibility = $1 order by name, slug`, [visibility])
    : sql.query<CatalogRecord>(`select ${CATALOG_COLUMNS} from catalogs order by created_at desc`);
}

export async function insertCatalog(sql: SqlClient, catalog: NewCatalog): Promise<string> {
  const rows = await sql.query<{ id: string }>(
    `insert into catalogs (slug, name, region, publisher, member_code_hash, editor_code_hash,
       rights_confirmed_at, entry_count, byte_size, bounds, created_at, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)
     on conflict (slug) do nothing
     returning id`,
    [
      catalog.slug,
      catalog.name,
      catalog.region,
      catalog.publisher,
      catalog.memberCodeHash,
      catalog.editorCodeHash,
      catalog.rightsConfirmedAt,
      catalog.entryCount,
      catalog.byteSize,
      catalog.bounds,
      catalog.now,
    ],
  );
  return rows[0]?.id ?? "";
}

export async function insertVersion(
  sql: SqlClient,
  version: { catalogId: string; version: number; data: unknown; byteSize: number; changeNote: string | null; now: Date },
): Promise<void> {
  await sql.query(
    "insert into catalog_versions (catalog_id, version, data, byte_size, change_note, created_at) values ($1, $2, $3, $4, $5, $6)",
    [version.catalogId, version.version, JSON.stringify(version.data), version.byteSize, version.changeNote, version.now],
  );
}

export async function loadVersionData(sql: SqlClient, catalogId: string, version: number): Promise<unknown> {
  const row = await first(sql.query<{ data: unknown }>("select data from catalog_versions where catalog_id = $1 and version = $2", [catalogId, version]));
  return row?.data;
}

export async function countVersions(sql: SqlClient, catalogId: string): Promise<number> {
  const row = await first(sql.query<{ count: number }>("select count(*)::int as count from catalog_versions where catalog_id = $1", [catalogId]));
  return row?.count ?? 0;
}

export async function pruneVersionsBefore(sql: SqlClient, catalogId: string, oldestKeptVersion: number): Promise<void> {
  await sql.query("delete from catalog_versions where catalog_id = $1 and version < $2", [catalogId, oldestKeptVersion]);
}

export async function updateCurrentVersion(sql: SqlClient, id: string, version: number, content: CatalogContent, now: Date): Promise<void> {
  await sql.query(
    "update catalogs set current_version = $2, name = $3, entry_count = $4, byte_size = $5, bounds = $6, updated_at = $7 where id = $1",
    [id, version, content.name, content.entryCount, content.byteSize, content.bounds, now],
  );
}

export async function updateMemberCode(sql: SqlClient, id: string, hash: string, signOutDevices: boolean, now: Date): Promise<void> {
  await sql.query(
    `update catalogs set member_code_hash = $2,
       member_access_generation = member_access_generation + case when $3 then 1 else 0 end,
       updated_at = $4
     where id = $1`,
    [id, hash, signOutDevices, now],
  );
}

export async function updateEditorCode(sql: SqlClient, id: string, hash: string, now: Date): Promise<void> {
  await sql.query("update catalogs set editor_code_hash = $2, updated_at = $3 where id = $1", [id, hash, now]);
}

export async function updatePublicationRequest(sql: SqlClient, id: string, requestedAt: Date | null): Promise<void> {
  await sql.query("update catalogs set publication_requested_at = $2 where id = $1", [id, requestedAt]);
}

export async function updateVisibility(sql: SqlClient, id: string, visibility: Visibility, now: Date): Promise<void> {
  await sql.query(
    `update catalogs set visibility = $2,
       publication_requested_at = case when $2 = 'public' then null else publication_requested_at end,
       updated_at = $3
     where id = $1`,
    [id, visibility, now],
  );
}

export async function deleteCatalogById(sql: SqlClient, id: string): Promise<void> {
  await sql.query("delete from catalogs where id = $1", [id]);
}
