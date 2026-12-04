"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { downloadText } from "@/lib/download";

export interface AccessCodeSet {
  slug: string;
  memberCode?: string;
  editorCode?: string;
}

const COPIED_RESET_MS = 2000;

function accessFileText(codes: AccessCodeSet, origin: string): string {
  const lines = ["Ortskunde-Trainer: Zugangsdaten", `Adresse: ${origin}`, `Kennung: ${codes.slug}`];
  if (codes.memberCode) lines.push(`Mitglieder-Code (zum Freischalten): ${codes.memberCode}`);
  if (codes.editorCode) lines.push(`Bearbeiter-Code (zum Ändern, nicht weitergeben): ${codes.editorCode}`);
  lines.push("", "Die Codes werden nur einmal angezeigt. Bitte sicher aufbewahren.");
  return lines.join("\n");
}

function CodeLine({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2">
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd className="flex flex-wrap items-center gap-3">
        <code className="text-xl tracking-wider font-semibold tabular">{code}</code>
        <button
          type="button"
          className="underline underline-offset-2 text-[15px]"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), COPIED_RESET_MS);
          }}
        >
          {copied ? "Kopiert" : "Kopieren"}
        </button>
      </dd>
    </div>
  );
}

export function AccessCodes({ codes }: { codes: AccessCodeSet }) {
  return (
    <div className="mt-3 border-2 border-ink p-3">
      <p className="font-semibold">Diese Codes werden nur jetzt angezeigt.</p>
      <dl>
        <CodeLine label="Kennung" code={codes.slug} />
        {codes.memberCode && <CodeLine label="Mitglieder-Code (an alle Lernenden weitergeben)" code={codes.memberCode} />}
        {codes.editorCode && <CodeLine label="Bearbeiter-Code (nur für Bearbeitende)" code={codes.editorCode} />}
      </dl>
      <Button className="mt-3" onClick={() => downloadText(`${codes.slug}.zugang.txt`, accessFileText(codes, location.origin))}>
        Zugangsdatei speichern
      </Button>
    </div>
  );
}
