"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { AccessCodes } from "@/components/catalogs/AccessCodes";
import { CatalogPreview } from "@/components/catalogs/CatalogFileImport";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { useSubmission } from "@/components/forms/useSubmission";
import { deleteCatalog, fetchCatalog, resetEditorCode, setVisibility } from "@/lib/catalogApi";
import type { AdminCatalogSummary } from "@/lib/catalogApiTypes";
import { formatDateTime } from "@/lib/dateFormat";
import type { Catalog } from "@/lib/schema";

const BYTES_PER_KILOBYTE = 1024;

const REVIEW_CHECKLIST = [
  "Herausgeber ist genannt und plausibel",
  "Einverständnis der Wehrführung liegt vor (z. B. per Mail)",
  "Keine Verschlusssachen, keine sensiblen Objekte",
  "Keine personenbezogenen Daten in Notizen",
];

interface AdminCatalogRowProps {
  summary: AdminCatalogSummary;
  onChanged: (summary: AdminCatalogSummary) => void;
  onRemoved: (slug: string) => void;
}

export function AdminCatalogRow({ summary, onChanged, onRemoved }: AdminCatalogRowProps) {
  const { busy, error, submit } = useSubmission();
  const [preview, setPreview] = useState<Catalog | null>(null);
  const [editorCode, setEditorCode] = useState<string | null>(null);
  const isPublic = summary.visibility === "public";

  const toggleVisibility = async () => {
    const updated = await submit(() => setVisibility(summary.slug, isPublic ? "private" : "public"));
    if (updated) onChanged(updated);
  };
  const showPreview = async () => {
    const loaded = await submit(() => fetchCatalog(summary.slug));
    if (loaded) setPreview(loaded.catalog);
  };
  const newEditorCode = async () => {
    if (!window.confirm(`Neuen Bearbeiter-Code für „${summary.slug}“ erzeugen? Vorher die Berechtigung außerhalb der App prüfen.`)) return;
    const result = await submit(() => resetEditorCode(summary.slug));
    if (result) setEditorCode(result.editorCode);
  };
  const remove = async () => {
    const typed = window.prompt(`Zum endgültigen Löschen die Kennung „${summary.slug}“ eingeben:`);
    if (typed !== summary.slug) return;
    const result = await submit(() => deleteCatalog(summary.slug));
    if (result !== undefined) onRemoved(summary.slug);
  };

  return (
    <li className="py-4 border-b border-rule">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p>
          <strong>{summary.name}</strong> <span className="text-muted">· {summary.slug}</span>
        </p>
        <p className={`text-[14px] font-semibold ${isPublic ? "text-ok" : "text-muted"}`}>{isPublic ? "öffentlich" : "privat"}</p>
      </div>
      <p className="text-[15px] text-muted">
        {summary.region} · {summary.publisher} · {summary.entryCount} Einträge · Version {summary.version} ·{" "}
        {Math.round(summary.byteSize / BYTES_PER_KILOBYTE)} KB
      </p>
      <p className="text-[14px] text-muted">
        Angelegt {formatDateTime(summary.createdAt)} · geändert {formatDateTime(summary.updatedAt)}
      </p>
      {summary.publicationRequestedAt && (
        <div className="mt-2 border-l-4 border-warn pl-3">
          <p className="text-[15px] font-semibold">Veröffentlichung beantragt am {formatDateTime(summary.publicationRequestedAt)}</p>
          <ul className="list-disc pl-5 text-[14px]">
            {REVIEW_CHECKLIST.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={showPreview}>
          Vorschau
        </Button>
        <Button kind={isPublic ? "quiet" : "primary"} disabled={busy} onClick={toggleVisibility}>
          {isPublic ? "Auf privat stellen" : "Öffentlich freigeben"}
        </Button>
        <Button kind="quiet" disabled={busy} onClick={newEditorCode}>
          Bearbeiter-Code neu setzen
        </Button>
        <Button kind="quiet" disabled={busy} onClick={remove}>
          Löschen
        </Button>
      </div>
      {preview && <CatalogPreview catalog={preview} />}
      {editorCode && <AccessCodes codes={{ slug: summary.slug, editorCode }} />}
      <SubmissionErrorMessage error={error} />
    </li>
  );
}
