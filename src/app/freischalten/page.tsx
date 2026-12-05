"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Feedback } from "@/components/Controls";
import { CatalogPreview } from "@/components/catalogs/CatalogFileImport";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { loadSubscription } from "@/components/catalogs/subscribe";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { TextField } from "@/components/forms/TextField";
import { useSubmission } from "@/components/forms/useSubmission";
import { unlockCatalog } from "@/lib/catalogApi";
import type { StoredCatalog } from "@/lib/catalogLibrary";

function UnlockForm() {
  const initialSlug = useSearchParams().get("kennung") ?? "";
  const { addCatalog } = useCatalogs();
  const { busy, error, submit } = useSubmission();
  const [slug, setSlug] = useState(initialSlug);
  const [memberCode, setMemberCode] = useState("");
  const [preview, setPreview] = useState<StoredCatalog | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    setDone(null);
    const normalizedSlug = slug.trim().toLowerCase();
    const stored = await submit(async () => {
      const unlocked = await unlockCatalog(normalizedSlug, memberCode);
      return unlocked.ok
        ? loadSubscription(normalizedSlug, unlocked.data.accessToken)
        : unlocked;
    });
    if (stored) setPreview(stored);
  };

  const confirm = async () => {
    if (!preview) return;
    await addCatalog(preview);
    setDone(`„${preview.catalog.name}“ ist jetzt aktiv und offline verfügbar.`);
    setPreview(null);
    setMemberCode("");
  };

  return (
    <div>
      <h1 className="heading text-3xl">Katalog freischalten</h1>
      <p className="mt-1 text-[15px]">
        Kennung und Mitglieder-Code bekommst du von deiner Organisation. Der
        Katalog wird danach auf diesem Gerät gespeichert und bei Verbindung
        automatisch auf neue Versionen geprüft.
      </p>
      <form onSubmit={unlock} className="mt-4 space-y-4 max-w-md">
        <TextField
          label="Kennung"
          value={slug}
          onValueChange={setSlug}
          autoCapitalize="none"
          autoComplete="off"
          required
        />
        <TextField
          label="Mitglieder-Code"
          value={memberCode}
          onValueChange={setMemberCode}
          autoCapitalize="characters"
          autoComplete="off"
          required
        />
        <Button kind="primary" type="submit" disabled={busy}>
          {busy ? "Prüfe …" : "Freischalten"}
        </Button>
      </form>
      <SubmissionErrorMessage error={error} />
      {preview && (
        <CatalogPreview catalog={preview.catalog}>
          <Button kind="primary" onClick={confirm}>
            Übernehmen
          </Button>
          <Button onClick={() => setPreview(null)}>Verwerfen</Button>
        </CatalogPreview>
      )}
      {done && (
        <div className="mt-3">
          <Feedback kind="correct">{done}</Feedback>
        </div>
      )}
    </div>
  );
}

export default function UnlockPage() {
  return (
    <Suspense>
      <UnlockForm />
    </Suspense>
  );
}
