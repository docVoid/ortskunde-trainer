"use client";

import { useRouter } from "next/navigation";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { localCatalog } from "@/lib/catalogLibrary";
import { deviceCatalogEditorPath } from "@/lib/paths";
import type { Catalog } from "@/lib/schema";
import { requestPersistentStorage } from "@/lib/storage";

export function useCreateLocalCatalog() {
  const router = useRouter();
  const { addCatalog } = useCatalogs();
  return async (catalog: Catalog) => {
    const stored = localCatalog(catalog);
    await addCatalog(stored);
    void requestPersistentStorage();
    router.push(deviceCatalogEditorPath(stored.key));
  };
}
