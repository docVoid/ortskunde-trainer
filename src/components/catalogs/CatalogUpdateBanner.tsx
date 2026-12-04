"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/Controls";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";

const PATHS_WITHOUT_INTERRUPTION = ["/pruefung", "/lernen/fahrt", "/lernen/karten"];

export function CatalogUpdateBanner() {
  const path = usePathname() || "/";
  const { active, applyUpdate } = useCatalogs();
  const pending = active.pendingUpdate;
  if (!pending || PATHS_WITHOUT_INTERRUPTION.some((prefix) => path.startsWith(prefix))) return null;
  return (
    <div role="status" className="mb-4 border-l-4 border-ok pl-3 py-1 flex flex-wrap items-center gap-3 text-[15px]">
      <span>
        Neue Version {pending.version} von „{active.catalog.name}“ verfügbar
        {active.locallyModified ? ". Übernehmen ersetzt deine lokalen Änderungen." : "."}
      </span>
      <Button kind="primary" onClick={() => applyUpdate(active.key)}>
        Übernehmen
      </Button>
    </div>
  );
}
