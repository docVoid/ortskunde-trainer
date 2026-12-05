"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAppData } from "@/components/AppData";
import { CategoryBadge } from "@/components/Category";
import { ApproachEditor } from "@/components/editor/ApproachEditor";
import { entryPath } from "@/lib/paths";

const SAVED_MESSAGE = "Gespeichert. Zum Weitergeben unter Einstellungen den Katalog exportieren.";

function Editor() {
  const id = useSearchParams().get("id") ?? "";
  const { entry, updateEntry, loaded } = useAppData();
  const original = entry(id);

  if (!loaded) return null;
  if (!original) return <p>Eintrag nicht gefunden.</p>;

  return (
    <div>
      <Link href={entryPath(original.id)} className="text-[15px] text-muted hover:text-ink">
        ← {original.name}
      </Link>
      <h1 className="heading text-3xl mt-1">Anfahrt bearbeiten</h1>
      <p className="mt-1 flex gap-3 text-[15px]">
        <CategoryBadge category={original.category} />
        <span className="text-muted">{original.name}</span>
      </p>
      <ApproachEditor
        key={original.id}
        entry={original}
        savedMessage={SAVED_MESSAGE}
        onSave={(approaches) => updateEntry({ ...original, approaches })}
      />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Editor />
    </Suspense>
  );
}
