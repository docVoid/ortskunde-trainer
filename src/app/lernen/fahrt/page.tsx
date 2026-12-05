"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, X } from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useAppData } from "@/components/AppData";
import { Button, ButtonLink, Feedback } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { DirectionPicker } from "@/components/DirectionPicker";
import { StatusBadge } from "@/components/StepList";
import { nameMatches } from "@/lib/names";
import { DIRECTION_LABEL, type Approach, type Entry, type Direction } from "@/lib/schema";
import { answerOptions, buildRound } from "@/lib/exercises";
import { seededRandom } from "@/lib/draw";
import { entryPath, categoriesFromParam, filterByCategories } from "@/lib/paths";

interface CompletedStep {
  direction: Direction | null;
  text: string;
  ok: boolean;
  hintLevel: number;
}

const HINT_LEVEL = { none: 0, firstLetter: 1, answerOptions: 2, solution: 3 } as const;
const HINT_LEVEL_LABEL = ["", "Anfangsbuchstabe", "Auswahl", "Lösung"];
const CHOICE_SEED_SPREAD = 104729;

function pickApproach(e: Entry): Approach | undefined {
  return e.approaches.find((a) => a.status === "verified") ?? e.approaches.find((a) => a.status === "matched") ?? e.approaches[0];
}

function DrivePractice() {
  const sp = useSearchParams();
  const id = sp.get("id");
  const categories = categoriesFromParam(sp.get("categories"));
  const { catalog, cards, recordAnswer, loaded, entry } = useAppData();
  const [target, setTarget] = useState<Entry | null>(null);
  const [driveCount, setDriveCount] = useState(0);

  useEffect(() => {
    if (!loaded) return;
    if (id && driveCount === 0) {
      setTarget(entry(id) ?? null);
      return;
    }
    setTarget(buildRound(filterByCategories(catalog.entries, categories), "drive", cards, 1, Date.now())[0] ?? null);
  }, [loaded, driveCount]);

  const allStreets = useMemo(
    () => [...new Set(catalog.entries.flatMap((e) => e.approaches.flatMap((a) => a.steps.map((s) => s.label))))],
    [catalog],
  );

  if (!loaded) return null;
  if (!target) return <p>Keine Anfahrt zum Üben gefunden.</p>;
  const approach = pickApproach(target);
  if (!approach) return <p>Für „{target.name}“ ist noch keine Anfahrt erfasst.</p>;

  return (
    <DriveSession
      key={`${target.id}-${driveCount}`}
      target={target}
      approach={approach}
      startName={catalog.start.name}
      startHint={catalog.start.hint}
      allStreets={allStreets}
      onFinish={(ok) => recordAnswer(target.id, "drive", ok)}
      onNext={() => setDriveCount((d) => d + 1)}
    />
  );
}

function DriveSession({
  target,
  approach,
  startName,
  startHint,
  allStreets,
  onFinish,
  onNext,
}: {
  target: Entry;
  approach: Approach;
  startName: string;
  startHint?: string;
  allStreets: string[];
  onFinish: (ok: boolean) => void;
  onNext: () => void;
}) {
  const [completed, setCompleted] = useState<CompletedStep[]>([]);
  const [direction, setDirection] = useState<Direction | null>(null);
  const [text, setText] = useState("");
  const [hintLevel, setHintLevel] = useState<number>(HINT_LEVEL.none);
  const [message, setMessage] = useState<string | null>(null);
  const userInput = useRef<HTMLInputElement>(null);
  const reported = useRef(false);

  const i = completed.length;
  const done = i >= approach.steps.length;
  const expectedStep = approach.steps[Math.min(i, approach.steps.length - 1)];

  const options = useMemo(
    () => answerOptions(expectedStep.label, allStreets, seededRandom(i * CHOICE_SEED_SPREAD + expectedStep.label.length)),
    [expectedStep, allStreets, i],
  );

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true;
      onFinish(completed.every((s) => s.ok && s.hintLevel < HINT_LEVEL.solution));
    }
  }, [done, completed, onFinish]);

  const nextStep = (ok: boolean) => {
    setCompleted((e) => [...e, { direction, text: ok ? text : expectedStep.label, ok, hintLevel }]);
    setDirection(null);
    setText("");
    setHintLevel(HINT_LEVEL.none);
    setMessage(null);
    setTimeout(() => userInput.current?.focus(), 0);
  };

  const check = (ev?: React.FormEvent) => {
    ev?.preventDefault();
    const nameCorrect = nameMatches(text, [expectedStep.label, ...expectedStep.aliases]);
    const directionCorrect = direction === expectedStep.direction;
    if (nameCorrect && directionCorrect) return nextStep(true);
    const parts = [];
    if (!direction) parts.push("Bitte eine Richtung ankreuzen.");
    else if (!directionCorrect) parts.push("Die Richtung stimmt nicht.");
    if (!nameCorrect) parts.push(text.trim() ? "Die Straße stimmt nicht." : "Bitte die Straße eintragen.");
    setMessage(parts.join(" "));
  };

  const moreHelp = () => {
    const h = Math.min(HINT_LEVEL.solution, hintLevel + 1);
    setHintLevel(h);
    if (h === HINT_LEVEL.solution) {
      setText(expectedStep.label);
      setDirection(expectedStep.direction);
    }
  };

  const withoutHint = completed.filter((s) => s.ok && s.hintLevel === HINT_LEVEL.none).length;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="heading text-xl">Fahrt üben</h1>
        <Link href="/lernen/" className="text-[15px] text-muted hover:text-ink">
          Beenden
        </Link>
      </div>

      <div className="mt-3 border border-ink">
        <div className="px-3 py-2 border-b border-ink flex flex-wrap items-baseline justify-between gap-2">
          <p>
            <span className="text-muted">Straße: </span>
            <span className="font-semibold text-lg">{target.name}</span>
            {target.district && <span className="text-muted"> / {target.district}</span>}
          </p>
          <span className="flex items-center gap-2">
            <CategoryBadge category={target.category} />
            <StatusBadge status={approach.status} />
          </span>
        </div>
        <p className="px-3 py-2 text-[15px] text-muted border-b border-rule">
          Start: {startName}. {startHint}
        </p>
        <ol>
          {completed.map((s, n) => (
            <li key={n} className="flex items-center gap-3 px-3 py-1.5 border-b border-rule">
              <DirectionPicker value={approach.steps[n].direction} size="small" withArrows={false} ariaLabel={`Schritt ${n + 1}`} />
              <span className="flex-1">{approach.steps[n].label}</span>
              {s.ok ? (
                <Check aria-hidden className="w-5 h-5 text-ok" />
              ) : (
                <span className="inline-flex items-center gap-1 text-[14px] text-accent">
                  <X aria-hidden className="w-4 h-4" /> Lösung
                </span>
              )}
              {s.ok && s.hintLevel > HINT_LEVEL.none && <span className="text-[13px] text-muted">mit Hilfe</span>}
            </li>
          ))}
        </ol>

        {!done && (
          <form onSubmit={check} className="px-3 py-3 space-y-3">
            <p className="text-[15px] text-muted">
              Schritt {i + 1} von {approach.steps.length}
            </p>
            <div className="flex items-end gap-3">
              <DirectionPicker value={direction} onChange={setDirection} ariaLabel={`Richtung für Schritt ${i + 1}`} />
              <div className="flex-1 min-w-0">
                <label htmlFor="street" className="sr-only">
                  Straße
                </label>
                <input
                  id="street"
                  ref={userInput}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={hintLevel >= HINT_LEVEL.firstLetter ? `${expectedStep.label.slice(0, 1)} …` : "Straße"}
                  className="w-full h-12 px-0 border-0 border-b border-ink bg-transparent text-lg focus:outline-none focus-visible:border-accent"
                />
              </div>
            </div>

            {hintLevel === HINT_LEVEL.answerOptions && (
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Auswahl">
                {options.map((o) => (
                  <button key={o} type="button" onClick={() => setText(o)} className={`min-h-11 px-2 text-left border ${text === o ? "border-ink bg-ink/8" : "border-rule"}`}>
                    {o}
                  </button>
                ))}
              </div>
            )}
            {hintLevel === HINT_LEVEL.solution && (
              <Feedback kind="info">
                Lösung: {DIRECTION_LABEL[expectedStep.direction]} in <strong>{expectedStep.label}</strong>
                {expectedStep.hint ? ` (${expectedStep.hint})` : ""}
              </Feedback>
            )}
            {message && <Feedback kind="wrong">{message}</Feedback>}

            <div className="flex flex-wrap gap-3">
              {hintLevel < HINT_LEVEL.solution ? (
                <Button kind="primary" type="submit">
                  Prüfen
                </Button>
              ) : (
                <Button kind="primary" onClick={() => nextStep(false)}>
                  Übernehmen und weiter
                </Button>
              )}
              {hintLevel < HINT_LEVEL.solution && (
                <Button kind="quiet" onClick={moreHelp}>
                  Hilfe: {HINT_LEVEL_LABEL[hintLevel + 1]}
                </Button>
              )}
            </div>
          </form>
        )}
      </div>

      {done && (
        <div className="mt-5 space-y-4">
          <Feedback kind={completed.every((s) => s.ok && s.hintLevel === HINT_LEVEL.none) ? "correct" : "near"}>
            Ziel erreicht. {withoutHint} von {approach.steps.length} Schritten ohne Hilfe.
          </Feedback>
          <div className="flex flex-wrap gap-3">
            <Button kind="primary" onClick={onNext}>
              Nächste Fahrt
            </Button>
            <ButtonLink href={entryPath(target.id)}>Eintrag ansehen</ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DrivePractice />
    </Suspense>
  );
}
