"use client";

import { useCallback, useEffect, useState } from "react";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { isDeviceCatalog } from "@/lib/catalogLibrary";
import { validateCatalog, type Catalog } from "@/lib/schema";

export function useDeviceCatalogDraft(key: string) {
  const { loaded, catalogs, editCatalog } = useCatalogs();
  const stored = catalogs.find((item) => item.key === key && isDeviceCatalog(item));
  const [working, setWorking] = useState<Catalog | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    setWorking(null);
    setErrors([]);
  }, [key]);

  const update = useCallback(
    (catalog: Catalog) => {
      setWorking(catalog);
      const validated = validateCatalog(catalog);
      setErrors(validated.ok ? [] : validated.errors);
      if (validated.ok) void editCatalog(key, validated.catalog);
    },
    [editCatalog, key],
  );

  return { loaded, stored, catalog: working ?? stored?.catalog ?? null, errors, update };
}
