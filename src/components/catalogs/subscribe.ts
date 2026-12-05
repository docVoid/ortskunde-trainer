"use client";

import { fetchCatalog, type ApiResult } from "@/lib/catalogApi";
import { onlineCatalog, type StoredCatalog } from "@/lib/catalogLibrary";

export async function loadSubscription(slug: string, accessToken?: string): Promise<ApiResult<StoredCatalog>> {
  const loaded = await fetchCatalog(slug, accessToken);
  if (!loaded.ok) return loaded;
  return { ok: true, data: onlineCatalog(loaded.data.slug, loaded.data.version, loaded.data.catalog, accessToken) };
}
