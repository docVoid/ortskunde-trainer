"use client";

import { useState } from "react";
import { Button, Feedback } from "@/components/Controls";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { useSubmission } from "@/components/forms/useSubmission";
import type { ApiResult } from "@/lib/catalogApi";
import { MAX_CHANGE_NOTE_LENGTH } from "@/lib/catalogApiTypes";
import { removedEntryIds } from "@/lib/catalogEditing";
import { downloadCatalog } from "@/lib/download";
import { validateCatalog, type Catalog } from "@/lib/schema";

interface PublishBarProps {
  catalog: Catalog;
  published: Catalog;
  dirty: boolean;
  baseVersion: number;
  serverVersion: number;
  onPublish: (changeNote: string, overwriteVersion?: number) => Promise<ApiResult<{ version: number }>>;
  onDiscard: () => Promise<void>;
}

export function PublishBar({ catalog, published, dirty, baseVersion, serverVersion, onPublish, onDiscard }: PublishBarProps) {
  const { busy, error, setError, submit } = useSubmission();
  const [changeNote, setChangeNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const conflict = serverVersion > baseVersion;
  const removed = removedEntryIds(published, catalog).length;

  const publish = async (overwriteVersion?: number) => {
    setMessage(null);
    const validated = validateCatalog(catalog);
    if (!validated.ok) {
      setError({ message: "Der Entwurf ist noch nicht gültig:", details: validated.errors });
      return;
    }
    const result = await submit(() => onPublish(changeNote, overwriteVersion));
    if (result) {
      setChangeNote("");
      setMessage(`Version ${result.version} ist veröffentlicht. Mitglieder erhalten sie bei der nächsten Prüfung auf Updates.`);
    }
  };

  return (
    <div className="mt-4 p-3 border border-ink space-y-3">
      <p className="text-[15px]">
        {dirty ? "Entwurf mit unveröffentlichten Änderungen (nur auf diesem Gerät gespeichert)." : `Veröffentlicht ist Version ${serverVersion}.`}
        {dirty && removed > 0 && <span className="text-warn"> {removed} Einträge entfernt, deren Lernstand geht verloren.</span>}
      </p>
      {dirty && (
        <>
          <label className="block">
            <span className="text-[15px] text-muted">Was hat sich geändert? (optional)</span>
            <input
              value={changeNote}
              maxLength={MAX_CHANGE_NOTE_LENGTH}
              onChange={(e) => setChangeNote(e.target.value)}
              className="mt-1 w-full h-10 px-2 border border-rule bg-surface"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button kind="primary" disabled={busy} onClick={() => publish()}>
              {busy ? "Veröffentliche …" : "Version veröffentlichen"}
            </Button>
            <Button
              kind="quiet"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Alle unveröffentlichten Änderungen verwerfen?")) void onDiscard();
              }}
            >
              Entwurf verwerfen
            </Button>
          </div>
        </>
      )}
      {conflict && dirty && (
        <Feedback kind="near">
          Inzwischen gibt es online Version {serverVersion}. Dein Entwurf basiert auf Version {baseVersion}.{" "}
          <button type="button" className="underline" disabled={busy} onClick={() => publish(serverVersion)}>
            Trotzdem veröffentlichen und Version {serverVersion} ersetzen
          </button>
        </Feedback>
      )}
      <button type="button" className="text-[15px] underline underline-offset-2" onClick={() => downloadCatalog(catalog)}>
        Als Datei exportieren
      </button>
      <SubmissionErrorMessage error={error} />
      {message && <Feedback kind="correct">{message}</Feedback>}
    </div>
  );
}
