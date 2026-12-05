"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DeviceCatalogWorkspace } from "@/components/deviceEditor/DeviceCatalogWorkspace";
import { useDeviceCatalogDraft } from "@/components/deviceEditor/useDeviceCatalogDraft";

function DeviceCatalogEditor() {
  const key = useSearchParams().get("id") ?? "";
  const { loaded, stored, catalog, errors, update } = useDeviceCatalogDraft(key);

  return (
    <div>
      <Link href="/katalog/" className="text-[15px] text-muted hover:text-ink">
        ← Kataloge
      </Link>
      <h1 className="heading text-3xl mt-1">Katalog bearbeiten</h1>
      {!loaded && <p className="mt-4 text-muted">Lade Katalog …</p>}
      {loaded && (!stored || !catalog) && (
        <p className="mt-4">
          Dieser Katalog ist auf diesem Gerät nicht vorhanden oder kann hier nicht bearbeitet werden.{" "}
          <Link href="/katalog/" className="underline underline-offset-2">
            Zu den Katalogen
          </Link>
        </p>
      )}
      {stored && catalog && <DeviceCatalogWorkspace stored={stored} catalog={catalog} errors={errors} onChange={update} />}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DeviceCatalogEditor />
    </Suspense>
  );
}
