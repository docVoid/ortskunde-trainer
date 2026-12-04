"use client";

import { useEffect, useState } from "react";
import { useAppData } from "@/components/AppData";
import { Button } from "@/components/Controls";
import { CATEGORY_BORDER, CategoryBadge } from "@/components/Category";
import { DirectionPicker } from "@/components/DirectionPicker";
import { formatTime, MS_PER_MINUTE, remainingTime, type RunningExam } from "@/lib/exam";
import { CATEGORY_LABEL } from "@/lib/schema";

const LOW_TIME_MINUTES = 5;

interface Props {
  exam: RunningExam;
  update: (f: (previous: RunningExam) => RunningExam) => void;
  submit: () => void;
  cancel: () => void;
}

export function ExamSheet({ exam: p, update, submit, cancel }: Props) {
  const { entry, settings, catalog } = useAppData();
  const [active, setActive] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState<null | "submit" | "cancel">(null);

  const rest = remainingTime(p, now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (rest <= 0) submit();
  }, [rest, submit]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [active]);

  const id = p.ids[active];
  const e = entry(id);
  const rows = p.answers[id] ?? [];
  const edited = (i: string) => (p.answers[i] ?? []).some((z) => z.text.trim());

  const updateRow = (n: number, part: Partial<(typeof rows)[number]>) =>
    update((previous) => ({
      ...previous,
      answers: { ...previous.answers, [id]: previous.answers[id].map((z, i) => (i === n ? { ...z, ...part } : z)) },
    }));

  const addRow = () =>
    update((previous) => ({ ...previous, answers: { ...previous.answers, [id]: [...previous.answers[id], { direction: null, text: "" }] } }));

  const lowTime = rest < LOW_TIME_MINUTES * MS_PER_MINUTE;

  return (
    <div>
      <div className="sticky top-12 z-10 bg-paper border-b border-rule -mx-4 px-4 py-2 flex items-center justify-between gap-3">
        <span className="heading text-lg">Prüfung</span>
        <span className={`tabular heading text-2xl ${lowTime ? "text-accent" : ""}`} role="timer" aria-label="Restzeit">
          {formatTime(rest)}
        </span>
      </div>

      <nav aria-label="Aufgaben" className="mt-3">
        <ol className="grid grid-cols-9 gap-1">
          {p.ids.map((x, i) => {
            const entryOfTask = entry(x);
            return (
              <li key={x}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={i === active ? "step" : undefined}
                  aria-label={`Aufgabe ${i + 1}${entryOfTask ? `, ${CATEGORY_LABEL[entryOfTask.category]}` : ""}${edited(x) ? ", bearbeitet" : ""}`}
                  className={`w-full h-10 border-b-4 text-[15px] tabular ${entryOfTask ? CATEGORY_BORDER[entryOfTask.category] : ""} ${
                    i === active ? "bg-ink text-paper font-semibold" : edited(x) ? "bg-ink/10" : "bg-surface"
                  }`}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {e && (
        <section className="mt-4 border border-ink" aria-label={`Aufgabe ${active + 1}`}>
          <div className="px-3 py-2 border-b border-ink flex flex-wrap items-baseline justify-between gap-2">
            <p>
              <span className="text-muted">{e.category === "blue" ? "Objekt: " : "Straße: "}</span>
              <span className="font-semibold text-lg">{e.name}</span>
              {settings.districtOnSheet && e.district && <span className="text-muted"> / {e.district}</span>}
            </p>
            <CategoryBadge category={e.category} />
          </div>
          <p className="px-3 py-1.5 text-[14px] text-muted border-b border-rule">Start: {catalog.start.name}</p>
          <ol>
            {rows.map((z, n) => (
              <li key={n} className="flex items-end gap-3 px-3 py-2 border-b border-rule">
                <DirectionPicker
                  value={z.direction}
                  onChange={(r) => updateRow(n, { direction: r })}
                  size="large"
                  withArrows={n === 0}
                  ariaLabel={`Richtung Zeile ${n + 1}`}
                />
                <label className="flex-1 min-w-0">
                  <span className="sr-only">Straße Zeile {n + 1}</span>
                  <input
                    value={z.text}
                    onChange={(ev) => updateRow(n, { text: ev.target.value })}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    name={`z-${active}-${n}-${p.seed}`}
                    className="w-full h-12 border-0 border-b border-ink bg-transparent text-lg focus:outline-none focus-visible:border-accent"
                  />
                </label>
              </li>
            ))}
          </ol>
          <div className="px-3 py-2">
            <button type="button" onClick={addRow} className="h-11 text-[15px] underline underline-offset-2">
              Zeile hinzufügen
            </button>
          </div>
        </section>
      )}

      <div className="mt-4 flex justify-between gap-3">
        <Button disabled={active === 0} onClick={() => setActive((a) => a - 1)}>
          Zurück
        </Button>
        {active < p.ids.length - 1 ? (
          <Button onClick={() => setActive((a) => a + 1)}>Nächste Aufgabe</Button>
        ) : (
          <Button kind="primary" onClick={() => setConfirm("submit")}>
            Abgeben
          </Button>
        )}
      </div>

      <div className="mt-8 pt-4 border-t border-rule flex flex-wrap gap-3">
        {active < p.ids.length - 1 && (
          <Button kind="secondary" onClick={() => setConfirm("submit")}>
            Jetzt abgeben
          </Button>
        )}
        <Button kind="quiet" onClick={() => setConfirm("cancel")}>
          Prüfung abbrechen
        </Button>
      </div>

      {confirm && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-50 bg-ink/40 flex items-end sm:items-center justify-center p-4">
          <div className="bg-paper border border-ink p-4 w-full max-w-md">
            <p id="confirm-title" className="font-semibold">
              {confirm === "submit"
                ? `Prüfung abgeben? ${p.ids.filter((x) => !edited(x)).length} Aufgabe(n) sind noch leer.`
                : "Prüfung abbrechen? Alle Eingaben gehen verloren."}
            </p>
            <div className="mt-4 flex gap-3">
              <Button
                kind="primary"
                autoFocus
                onClick={() => {
                  const action = confirm;
                  setConfirm(null);
                  if (action === "submit") submit();
                  else cancel();
                }}
              >
                {confirm === "submit" ? "Abgeben" : "Abbrechen"}
              </Button>
              <Button onClick={() => setConfirm(null)}>Weiter bearbeiten</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
