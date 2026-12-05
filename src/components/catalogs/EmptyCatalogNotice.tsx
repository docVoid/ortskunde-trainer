"use client";

import Link from "next/link";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { isDeviceCatalog } from "@/lib/catalogLibrary";
import { deviceCatalogEditorPath } from "@/lib/paths";

const LINK_CLASS = "underline underline-offset-2";

export function EmptyCatalogNotice({ className = "" }: { className?: string }) {
  const { active } = useCatalogs();
  return (
    <p className={`border-l-4 border-warn pl-3 text-[15px] ${className}`}>
      Dieser Katalog enthält noch keine Einträge.{" "}
      {isDeviceCatalog(active) && (
        <>
          <Link href={deviceCatalogEditorPath(active.key)} className={LINK_CLASS}>
            Einträge anlegen
          </Link>{" "}
          oder einen{" "}
        </>
      )}
      {!isDeviceCatalog(active) && "Einen "}
      anderen Katalog wählst du unter{" "}
      <Link href="/katalog/" className={LINK_CLASS}>
        Kataloge
      </Link>
      .
    </p>
  );
}
