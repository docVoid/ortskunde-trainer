import { catalogSchema, type Catalog } from "./schema";

export type CatalogOrigin = "demo" | "file" | "online";
export type AccessLoss = "revoked" | "unavailable";

export interface PendingUpdate {
  version: number;
  catalog: Catalog;
}

export interface StoredCatalog {
  key: string;
  origin: CatalogOrigin;
  catalog: Catalog;
  slug?: string;
  version?: number;
  accessToken?: string;
  checkedAt?: number;
  pendingUpdate?: PendingUpdate;
  accessLoss?: AccessLoss;
  locallyModified?: boolean;
}

export type UpdateCheckResult =
  | { kind: "unchanged" }
  | { kind: "updated"; version: number; catalog: Catalog }
  | { kind: "revoked" }
  | { kind: "unavailable" }
  | { kind: "failed" };

export const DEMO_KEY = "demo";
export const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

const DEMO_PROGRESS_PREFIX = "demo";
const FILE_PROGRESS_PREFIX = "k:";
const ONLINE_PROGRESS_PREFIX = "c:";

export function fileCatalogKey(name: string): string {
  return `file:${name}`;
}

export function onlineCatalogKey(slug: string): string {
  return `online:${slug}`;
}

export function demoCatalog(catalog: Catalog): StoredCatalog {
  return { key: DEMO_KEY, origin: "demo", catalog };
}

export function fileCatalog(catalog: Catalog): StoredCatalog {
  return { key: fileCatalogKey(catalog.name), origin: "file", catalog };
}

export function onlineCatalog(slug: string, version: number, catalog: Catalog, accessToken?: string, now = Date.now()): StoredCatalog {
  return { key: onlineCatalogKey(slug), origin: "online", catalog, slug, version, accessToken, checkedAt: now };
}

export function progressPrefix(stored: StoredCatalog): string {
  if (stored.origin === "demo") return DEMO_PROGRESS_PREFIX;
  if (stored.origin === "online") return `${ONLINE_PROGRESS_PREFIX}${stored.slug}`;
  return `${FILE_PROGRESS_PREFIX}${stored.catalog.name}`;
}

export function migrateLegacyCatalog(legacy: unknown): StoredCatalog | null {
  const parsed = catalogSchema.safeParse(legacy);
  if (!parsed.success || parsed.data.demo) return null;
  return fileCatalog(parsed.data);
}

export function upsertCatalog(list: StoredCatalog[], stored: StoredCatalog): StoredCatalog[] {
  const exists = list.some((item) => item.key === stored.key);
  return exists ? list.map((item) => (item.key === stored.key ? stored : item)) : [...list, stored];
}

export function withoutCatalog(list: StoredCatalog[], key: string): StoredCatalog[] {
  return list.filter((item) => item.key !== key);
}

export function isUpdateCheckDue(stored: StoredCatalog, now: number): boolean {
  if (stored.origin !== "online") return false;
  return stored.checkedAt === undefined || now - stored.checkedAt >= UPDATE_CHECK_INTERVAL_MS;
}

export function applyUpdateCheck(stored: StoredCatalog, result: UpdateCheckResult, now: number): StoredCatalog {
  switch (result.kind) {
    case "failed":
      return stored;
    case "unchanged":
      return { ...stored, checkedAt: now, accessLoss: undefined };
    case "updated":
      return { ...stored, checkedAt: now, accessLoss: undefined, pendingUpdate: { version: result.version, catalog: result.catalog } };
    case "revoked":
      return { ...stored, checkedAt: now, accessLoss: "revoked" };
    case "unavailable":
      return { ...stored, checkedAt: now, accessLoss: "unavailable", pendingUpdate: undefined };
  }
}

export interface CheckedCatalog {
  key: string;
  result: UpdateCheckResult;
}

export function withUpdateResults(list: StoredCatalog[], checked: CheckedCatalog[], now: number): StoredCatalog[] {
  return checked.reduce((current, { key, result }) => {
    const stored = current.find((item) => item.key === key);
    return stored ? upsertCatalog(current, applyUpdateCheck(stored, result, now)) : current;
  }, list);
}

export function acceptPendingUpdate(stored: StoredCatalog): StoredCatalog {
  if (!stored.pendingUpdate) return stored;
  return {
    ...stored,
    catalog: stored.pendingUpdate.catalog,
    version: stored.pendingUpdate.version,
    pendingUpdate: undefined,
    locallyModified: false,
  };
}

export function canApplyAutomatically(stored: StoredCatalog): boolean {
  return !!stored.pendingUpdate && !stored.locallyModified;
}

export function withEditedCatalog(stored: StoredCatalog, catalog: Catalog): StoredCatalog {
  return { ...stored, catalog, locallyModified: stored.origin === "file" ? stored.locallyModified : true };
}
