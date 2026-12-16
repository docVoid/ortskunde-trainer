"use client";

import { Check, X } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useAppData } from "@/components/AppData";
import { Button, ButtonLink, ToggleButton } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { DirectionPicker } from "@/components/DirectionPicker";
import { StatusBadge } from "@/components/StepList";
import { filledRows, gradeTask, evaluateExam, type TaskResult, type Row } from "@/lib/grading";
import { MS_PER_MINUTE, type RunningExam } from "@/lib/exam";
import { recordExamOutcomes } from "@/lib/examRecording";
import type { Entry } from "@/lib/schema";

interface Props {
  exam: RunningExam;
  update: (f: (previous: RunningExam) => RunningExam) => void;
  created: () => void;
}

export function Evaluation({ exam: p, update, created }: Props) {
  const { entry, catalog, cards, saveCards, addExamResult } = useAppData();

  const tasks = useMemo(
    () =>
      p.ids
        .map((id) => entry(id))
        .filter((e): e is Entry => !!e)
        .map((e) => {
          const auto = gradeTask(p.answers[e.id] ?? [], e, catalog.rules.maxGap);
          const manual = p.manual[e.id];
          return { e, auto, manual, fulfilled: manual ?? auto.fulfilled };
        }),
    [p, entry, catalog.rules.maxGap],
  );

  const total = evaluateExam(
    tasks.map((a) => ({ category: a.e.category, fulfilled: a.fulfilled })),
    catalog.rules,
  );

  const duration = p.submittedAt ? Math.round((p.submittedAt - p.startedAt) / MS_PER_MINUTE) : 0;

  useEffect(() => {
    const answeredAt = p.submittedAt ?? Date.now();
    const outcomes = tasks.map((a) => ({ entryId: a.e.id, fulfilled: a.fulfilled }));
    const recording = recordExamOutcomes(p, outcomes, cards, answeredAt);
    if (!recording) return;
    const { updatedCards, cardsBefore, recordedOutcomes } = recording;
    saveCards(updatedCards);
    addExamResult({
      date: answeredAt,
      passed: total.passed,
      result: Object.fromEntries(total.categories.map((k) => [k.category, { correct: k.correct, asked: k.asked }])),
    });
    update((previous) => ({ ...previous, cardsBefore, recordedOutcomes }));
  }, [tasks]);

  return (
    <div>
      <h1 className="heading text-3xl">Auswertung</h1>
      <p className="text-muted text-[15px]">Abgegeben nach {duration} Minuten.</p>

      <div className={`mt-4 border-l-4 pl-3 py-2 ${total.passed ? "border-ok" : "border-accent"}`} role="status">
        <p className={`heading text-2xl ${total.passed ? "text-ok" : "text-accent"}`}>{total.passed ? "Bestanden" : "Nicht bestanden"}</p>
        <p className="text-[15px] text-muted">Vorschlag der Automatik. Einzelne Aufgaben kannst du unten selbst werten. Das Ergebnis wird im Fortschritt gespeichert.</p>
      </div>

      <table className="mt-4 w-full text-left border-t border-rule">
        <thead>
          <tr className="text-[15px] text-muted">
            <th className="py-2 font-normal">Kategorie</th>
            <th className="py-2 font-normal text-right">richtig</th>
            <th className="py-2 font-normal text-right">nötig</th>
            <th className="py-2 font-normal text-right">Ergebnis</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {total.categories.map((k) => (
            <tr key={k.category} className="border-t border-rule">
              <td className="py-2">
                <CategoryBadge category={k.category} />
              </td>
              <td className="py-2 text-right">
                {k.correct} von {k.asked}
              </td>
              <td className="py-2 text-right">{k.needed}</td>
              <td className={`py-2 text-right ${k.passed ? "text-ok" : "text-accent"}`}>{k.passed ? "erfüllt" : "nicht erfüllt"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="heading text-xl mt-8 mb-2">Aufgaben</h2>
      <ol className="border-t border-rule">
        {tasks.map(({ e, auto, manual, fulfilled }, i) => (
          <li key={e.id} className="border-b border-rule">
            <details>
              <summary className="flex items-center gap-3 py-3 cursor-pointer list-none">
                <span className="w-6 text-muted tabular">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-medium truncate">{e.name}</span>
                  <span className="block text-[14px]">
                    <CategoryBadge category={e.category} />
                    {manual !== undefined && <span className="text-muted"> · selbst gewertet</span>}
                  </span>
                </span>
                {fulfilled ? (
                  <span className="inline-flex items-center gap-1 text-ok">
                    <Check aria-hidden className="w-5 h-5" /> erfüllt
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-accent">
                    <X aria-hidden className="w-4 h-4" /> nicht erfüllt
                  </span>
                )}
              </summary>
              <TaskDetail
                entry={e}
                rows={p.answers[e.id] ?? []}
                auto={auto}
                manual={manual}
                setManual={(w) =>
                  update((previous) => {
                    const m = { ...previous.manual };
                    if (w === undefined) delete m[e.id];
                    else m[e.id] = w;
                    return { ...previous, manual: m };
                  })
                }
              />
            </details>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button kind="primary" onClick={created}>
          Neue Prüfung
        </Button>
        <ButtonLink href="/fortschritt/" kind="quiet">
          Zum Fortschritt
        </ButtonLink>
      </div>
    </div>
  );
}

function TaskDetail({
  entry: e,
  rows,
  auto,
  manual,
  setManual,
}: {
  entry: Entry;
  rows: Row[];
  auto: TaskResult;
  manual: boolean | undefined;
  setManual: (w: boolean | undefined) => void;
}) {
  const filled = filledRows(rows);
  const reference = e.approaches.find((a) => a.id === auto.approachId);
  const matched = new Set(auto.comparison.map((v) => v.row).filter((x): x is number => x !== null));

  return (
    <div className="pb-4 pl-9">
      <p className="text-[15px]">
        <span className="text-muted">Automatik: </span>
        {auto.reason}
        {auto.directionErrors > 0 && ` ${auto.directionErrors} Richtung(en) abweichend.`}
      </p>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="text-[15px] font-semibold mb-1">Deine Route</h3>
          {filled.length === 0 ? (
            <p className="text-muted text-[15px]">Nichts eingetragen.</p>
          ) : (
            <ol className="border-t border-rule">
              {filled.map((z, n) => (
                <li key={n} className="flex items-center gap-2 py-1.5 border-b border-rule">
                  <DirectionPicker value={z.direction} size="small" withArrows={false} ariaLabel={`Deine Zeile ${n + 1}`} />
                  <span className={`flex-1 ${matched.has(n) ? "" : "text-muted"}`}>{z.text}</span>
                  {matched.has(n) && <Check aria-hidden className="w-4 h-4 text-ok" />}
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <h3 className="text-[15px] font-semibold mb-1 flex items-center gap-2">
            Referenzroute {reference && <StatusBadge status={reference.status} />}
          </h3>
          {!reference ? (
            <p className="text-muted text-[15px]">Keine Referenzroute vorhanden.</p>
          ) : (
            <ol className="border-t border-rule">
              {auto.comparison.map((v, n) => (
                <li key={n} className="flex items-center gap-2 py-1.5 border-b border-rule">
                  <DirectionPicker value={v.reference.direction} size="small" withArrows={false} ariaLabel={`Referenz Schritt ${n + 1}`} />
                  <span className="flex-1">
                    {v.reference.label}
                    {v.reference.hint && <span className="text-muted"> · {v.reference.hint}</span>}
                  </span>
                  {v.row === null ? (
                    <span className="text-[13px] text-accent">fehlt</span>
                  ) : v.directionMatches === false ? (
                    <span className="text-[13px] text-warn">Richtung</span>
                  ) : (
                    <Check aria-hidden className="w-4 h-4 text-ok" />
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="text-[15px] font-semibold mb-1.5">Wertung</legend>
        <div className="flex flex-wrap gap-2">
          {[
            { w: true, label: "Ziel erreicht" },
            { w: false, label: "Nicht erreicht" },
            { w: undefined, label: "Automatik" },
          ].map((o) => (
            <ToggleButton key={o.label} isOn={manual === o.w} onClick={() => setManual(o.w)}>
              {o.label}
            </ToggleButton>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
