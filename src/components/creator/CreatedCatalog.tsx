"use client";

import { useState } from "react";
import { Button, ButtonLink, Feedback } from "@/components/Controls";
import { AccessCodes } from "@/components/catalogs/AccessCodes";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { loadSubscription } from "@/components/catalogs/subscribe";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { useSubmission } from "@/components/forms/useSubmission";
import { unlockCatalog } from "@/lib/catalogApi";
import type { CreatedCatalogResponse } from "@/lib/catalogApiTypes";
import { editorPath } from "@/lib/paths";

export function CreatedCatalog({ created }: { created: CreatedCatalogResponse }) {
  const { addCatalog } = useCatalogs();
  const { busy, error, submit } = useSubmission();
  const [subscribed, setSubscribed] = useState(false);

  const subscribe = async () => {
    const stored = await submit(async () => {
      const unlocked = await unlockCatalog(created.slug, created.memberCode);
      return unlocked.ok ? loadSubscription(created.slug, unlocked.data.accessToken) : unlocked;
    });
    if (!stored) return;
    await addCatalog(stored);
    setSubscribed(true);
  };

  return (
    <div>
      <Feedback kind="correct">Der Katalog ist angelegt. Er ist privat, bis du die Veröffentlichung beantragst und sie freigegeben wird.</Feedback>
      <AccessCodes codes={created} />
      <p className="mt-3 text-[15px]">
        Mitglieder schalten den Katalog mit Kennung und Mitglieder-Code frei. Den Bearbeiter-Code braucht, wer den Katalog
        ändert. Geht er verloren, kann ihn nur der Betreiber nach Rückfrage neu setzen.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <ButtonLink kind="primary" href={editorPath(created.slug)}>
          Weiter zum Bearbeiten
        </ButtonLink>
        {subscribed ? (
          <span className="self-center text-ok">Auf diesem Gerät abonniert.</span>
        ) : (
          <Button disabled={busy} onClick={subscribe}>
            Auf diesem Gerät abonnieren
          </Button>
        )}
      </div>
      <SubmissionErrorMessage error={error} />
    </div>
  );
}
