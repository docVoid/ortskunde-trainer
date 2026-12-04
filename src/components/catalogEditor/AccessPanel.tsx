"use client";

import { useState } from "react";
import { Button, Checkbox } from "@/components/Controls";
import { AccessCodes, type AccessCodeSet } from "@/components/catalogs/AccessCodes";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { useSubmission } from "@/components/forms/useSubmission";
import { requestPublication, rotateEditorCode, rotateMemberCode, withdrawPublicationRequest } from "@/lib/catalogApi";
import type { EditorCatalogInfo } from "@/lib/catalogApiTypes";
import { formatDate } from "@/lib/dateFormat";


function PublicationStatus({ info, onInfo }: { info: EditorCatalogInfo; onInfo: (info: EditorCatalogInfo) => void }) {
  const { busy, error, submit } = useSubmission();
  const change = async (request: boolean) => {
    const updated = await submit(() => (request ? requestPublication(info.slug) : withdrawPublicationRequest(info.slug)));
    if (updated) onInfo(updated);
  };
  return (
    <section aria-labelledby="h-publication">
      <h3 id="h-publication" className="heading text-lg">
        Sichtbarkeit
      </h3>
      {info.visibility === "public" ? (
        <p className="text-[15px] mt-1">Öffentlich: Jeder kann den Katalog ohne Code abonnieren.</p>
      ) : info.publicationRequestedAt ? (
        <>
          <p className="text-[15px] mt-1">
            Privat. Veröffentlichung beantragt am {formatDate(info.publicationRequestedAt)}, die Prüfung steht aus.
          </p>
          <Button kind="quiet" className="mt-2" disabled={busy} onClick={() => change(false)}>
            Antrag zurückziehen
          </Button>
        </>
      ) : (
        <>
          <p className="text-[15px] mt-1">
            Privat: nur mit Mitglieder-Code. Eine Veröffentlichung wird vor der Freigabe geprüft. Bitte vorher klären, dass die
            Wehrführung einverstanden ist und keine sensiblen Objekte enthalten sind.
          </p>
          <Button className="mt-2" disabled={busy} onClick={() => change(true)}>
            Veröffentlichung beantragen
          </Button>
        </>
      )}
      <SubmissionErrorMessage error={error} />
    </section>
  );
}

function CodeRotation({ slug }: { slug: string }) {
  const { busy, error, submit } = useSubmission();
  const [signOutDevices, setSignOutDevices] = useState(false);
  const [codes, setCodes] = useState<AccessCodeSet | null>(null);

  const newMemberCode = async () => {
    const result = await submit(() => rotateMemberCode(slug, signOutDevices));
    if (result) setCodes({ slug, memberCode: result.memberCode });
  };
  const newEditorCode = async () => {
    if (!window.confirm("Neuen Bearbeiter-Code erzeugen? Der bisherige gilt dann nicht mehr, andere Bearbeitende werden abgemeldet.")) return;
    const result = await submit(() => rotateEditorCode(slug));
    if (result) setCodes({ slug, editorCode: result.editorCode });
  };

  return (
    <section aria-labelledby="h-codes" className="mt-6">
      <h3 id="h-codes" className="heading text-lg">
        Codes erneuern
      </h3>
      <p className="text-[15px] mt-1">Codes werden nicht gespeichert und lassen sich nicht erneut anzeigen, nur ersetzen.</p>
      <Checkbox className="mt-3" isOn={signOutDevices} onValueChange={setSignOutDevices}>
        Bisherige Geräte abmelden (sie behalten ihre gespeicherte Version, bekommen aber keine Updates mehr)
      </Checkbox>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={newMemberCode}>
          Neuer Mitglieder-Code
        </Button>
        <Button kind="quiet" disabled={busy} onClick={newEditorCode}>
          Neuer Bearbeiter-Code
        </Button>
      </div>
      {codes && <AccessCodes codes={codes} />}
      <SubmissionErrorMessage error={error} />
    </section>
  );
}

export function AccessPanel({ info, onInfo }: { info: EditorCatalogInfo; onInfo: (info: EditorCatalogInfo) => void }) {
  return (
    <div>
      <p className="text-[15px]">
        Kennung <strong>{info.slug}</strong> · {info.region} · {info.publisher}
      </p>
      <div className="mt-4">
        <PublicationStatus info={info} onInfo={onInfo} />
      </div>
      <CodeRotation slug={info.slug} />
    </div>
  );
}
