"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAppData } from "@/components/AppData";
import { Button, Feedback, Checkbox } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { DirectionPicker } from "@/components/DirectionPicker";
import { StatusBadge } from "@/components/StepList";
import { approachSchema, type Approach, type Entry, type Step } from "@/lib/schema";
import { entryPath } from "@/lib/paths";

function emptyStep(direction: Step["direction"] = "straight"): Step {
  return { direction, label: "", aliases: [] };
}

function newId(e: Entry) {
  return `${e.id}-m${Date.now().toString(36)}`;
}

function Editor() {
  const id = useSearchParams().get("id") ?? "";
  const { entry, updateEntry, loaded } = useAppData();
  const original = entry(id);
  const [draft, setDraft] = useState<Approach[] | null>(null);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState<{ kind: "correct" | "wrong"; text: string } | null>(null);

  useEffect(() => {
    if (original && !draft) setDraft(structuredClone(original.approaches));
  }, [original, draft]);

  if (!loaded) return null;
  if (!original) return <p>Eintrag nicht gefunden.</p>;
  if (!draft) return null;

  const a = draft[active];
  const modified = JSON.stringify(draft) !== JSON.stringify(original.approaches);

  const updateApproach = (f: (x: Approach) => Approach) => {
    setMessage(null);
    setDraft((previous) => previous!.map((x, i) => (i === active ? f(x) : x)));
  };
  const updateSteps = (f: (steps: Step[]) => Step[]) =>
    updateApproach((x) => ({ ...x, status: "unverified", steps: f(x.steps) }));
  const updateStep = (n: number, part: Partial<Step>) =>
    updateSteps((steps) => steps.map((s, i) => (i === n ? { ...s, ...part } : s)));
  const move = (n: number, d: -1 | 1) =>
    updateSteps((steps) => {
      const s = [...steps];
      [s[n], s[n + d]] = [s[n + d], s[n]];
      return s;
    });
  const insertAfter = (n: number) => updateSteps((steps) => steps.toSpliced(n + 1, 0, emptyStep()));
  const removeStep = (n: number) => updateSteps((steps) => steps.filter((_, i) => i !== n));

  const addVariant = () => {
    const v: Approach = {
      id: newId(original),
      source: "manual",
      status: "unverified",
      steps: [emptyStep("right")],
    };
    setDraft((previous) => [...previous!, v]);
    setActive(draft.length);
  };

  const handleSave = async () => {
    const cleaned = draft.map((x) => ({
      ...x,
      steps: x.steps.filter((s) => s.label.trim()).map((s) => ({ ...s, label: s.label.trim() })),
      modified: new Date().toISOString().slice(0, 10),
    }));
    for (const [i, x] of cleaned.entries()) {
      const r = approachSchema.safeParse(x);
      if (!r.success) {
        setMessage({ kind: "wrong", text: `Variante ${i + 1}: ${r.error.issues[0].message}` });
        return;
      }
    }
    await updateEntry({ ...original, approaches: cleaned });
    setDraft(cleaned);
    setMessage({ kind: "correct", text: "Gespeichert. Zum Weitergeben unter Einstellungen den Katalog exportieren." });
  };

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

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Varianten">
        {draft.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`h-10 px-3 border ${i === active ? "border-ink bg-ink/8 font-semibold" : "border-rule"}`}
          >
            Variante {i + 1}
          </button>
        ))}
        <button type="button" onClick={addVariant} className="h-10 px-3 border border-dashed border-rule">
          + Variante
        </button>
      </div>

      {!a ? (
        <p className="mt-4 text-muted">Noch keine Anfahrt. Lege eine Variante an.</p>
      ) : (
        <section className="mt-4" role="tabpanel">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={a.status} />
            <Checkbox
              isOn={a.status === "verified"}
              onValueChange={(isOn) => updateApproach((x) => ({ ...x, status: isOn ? "verified" : "unverified" }))}
              aria-describedby="status-help"
            >
              Als geprüft markieren
            </Checkbox>
          </div>
          <p id="status-help" className="text-[14px] text-muted mt-1">Jede Änderung an den Schritten setzt den Status auf „ungeprüft“ zurück.</p>

          <ol className="mt-3 border-t border-rule">
            {a.steps.map((s, n) => (
              <li key={n} className="py-3 border-b border-rule">
                <div className="flex items-end gap-3">
                  <DirectionPicker value={s.direction} onChange={(r) => updateStep(n, { direction: r })} size="large" withArrows={n === 0} ariaLabel={`Richtung Schritt ${n + 1}`} />
                  <label className="flex-1 min-w-0">
                    <span className="text-[13px] text-muted">Schritt {n + 1}</span>
                    <input
                      value={s.label}
                      onChange={(e) => updateStep(n, { label: e.target.value })}
                      className="w-full h-11 border-0 border-b border-ink bg-transparent text-lg focus:outline-none focus-visible:border-accent"
                    />
                  </label>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="text-[14px]">
                    <span className="text-muted">Hinweis (z. B. „3. Ausfahrt“)</span>
                    <input
                      value={s.hint ?? ""}
                      onChange={(e) => updateStep(n, { hint: e.target.value || undefined })}
                      className="w-full h-10 px-2 border border-rule bg-surface"
                    />
                  </label>
                  <label className="text-[14px]">
                    <span className="text-muted">Weitere Schreibweisen, mit Komma getrennt</span>
                    <input
                      value={s.aliases.join(", ")}
                      onChange={(e) =>
                        updateStep(n, {
                          aliases: e.target.value
                            .split(",")
                            .map((x) => x.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full h-10 px-2 border border-rule bg-surface"
                    />
                  </label>
                </div>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => move(n, -1)} disabled={n === 0} className="h-10 px-3 border border-rule disabled:opacity-40" aria-label={`Schritt ${n + 1} nach oben`}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(n, 1)} disabled={n === a.steps.length - 1} className="h-10 px-3 border border-rule disabled:opacity-40" aria-label={`Schritt ${n + 1} nach unten`}>
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => insertAfter(n)}
                    className="h-10 px-3 border border-rule"
                  >
                    Darunter einfügen
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStep(n)}
                    className="h-10 px-3 border border-rule text-accent ml-auto"
                  >
                    Entfernen
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => updateSteps((steps) => [...steps, emptyStep()])}
            className="mt-3 h-11 px-4 border border-dashed border-ink"
          >
            Schritt anfügen
          </button>

          <label className="block mt-5">
            <span className="font-semibold">Notiz</span>
            <textarea
              value={a.note ?? ""}
              onChange={(e) => updateApproach((x) => ({ ...x, note: e.target.value || undefined }))}
              rows={3}
              className="mt-1 w-full p-2 border border-rule bg-surface"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setDraft((previous) => previous!.filter((_, i) => i !== active));
              setActive(0);
            }}
            className="mt-3 text-[15px] text-accent underline underline-offset-2"
          >
            Diese Variante löschen
          </button>
        </section>
      )}

      <div className="sticky bottom-20 mt-6 py-3 bg-paper border-t border-rule flex flex-wrap items-center gap-3">
        <Button kind="primary" disabled={!modified} onClick={handleSave}>
          Speichern
        </Button>
        <Button
          kind="quiet"
          disabled={!modified}
          onClick={() => {
            setDraft(structuredClone(original.approaches));
            setActive(0);
          }}
        >
          Änderungen verwerfen
        </Button>
      </div>
      {message && <Feedback kind={message.kind}>{message.text}</Feedback>}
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
