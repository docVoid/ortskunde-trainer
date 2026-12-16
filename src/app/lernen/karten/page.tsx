"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useAppData } from "@/components/AppData";
import { ProgressBar, Button, ButtonLink, Feedback } from "@/components/Controls";
import { MapView } from "@/components/MapView";
import { CategoryBadge } from "@/components/Category";
import { catalogBounds } from "@/lib/catalogBounds";
import { rateGuess, type GuessResult, type HitRating } from "@/lib/geo";
import type { Exercise } from "@/lib/leitner";
import { nameMatches } from "@/lib/names";
import type { Entry, LngLat } from "@/lib/schema";
import { answerOptions, buildRound, EXERCISE_LABEL } from "@/lib/exercises";
import { seededRandom } from "@/lib/draw";
import { entryPath, categoriesFromParam, filterByCategories } from "@/lib/paths";

const CARDS_PER_ROUND = 10;

function useQueryParams() {
  const sp = useSearchParams();
  const exercise = (["where", "name", "district"].includes(sp.get("exercise") ?? "") ? sp.get("exercise") : "where") as Exercise;
  const categories = categoriesFromParam(sp.get("categories"));
  const ids = (sp.get("ids") ?? "").split(",").filter(Boolean);
  return { exercise, categories, ids };
}

function Session() {
  const { exercise, categories, ids } = useQueryParams();
  const { catalog, cards, recordAnswer, loaded, settings } = useAppData();
  const [deck, setDeck] = useState<Entry[] | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  const newRound = () => {
    const matching = filterByCategories(catalog.entries, categories);
    const pool = ids.length ? matching.filter((e) => ids.includes(e.id)) : matching;
    return buildRound(pool, exercise, cards, CARDS_PER_ROUND, Date.now());
  };

  useEffect(() => {
    if (loaded && !deck) setDeck(newRound());
  }, [loaded]);

  if (!deck) return null;
  if (deck.length === 0) {
    return (
      <div>
        <p>Für diese Auswahl gibt es keine passenden Einträge.</p>
        <ButtonLink href="/lernen/" className="mt-4">
          Zurück
        </ButtonLink>
      </div>
    );
  }

  if (index >= deck.length) {
    const correct = results.filter(Boolean).length;
    return (
      <div>
        <h1 className="heading text-3xl">Runde geschafft</h1>
        <p className="mt-2 text-lg">
          {correct} von {deck.length} richtig.
        </p>
        <ul className="mt-4 border-t border-rule">
          {deck.map((e, i) => (
            <li key={e.id} className="flex justify-between py-2 border-b border-rule">
              <Link href={entryPath(e.id)} className="underline-offset-2 hover:underline">
                {e.name}
              </Link>
              <span className={results[i] ? "text-ok" : "text-accent"}>{results[i] ? "richtig" : "falsch"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            kind="primary"
            onClick={() => {
              setIndex(0);
              setResults([]);
              setDeck(newRound());
            }}
          >
            Nächste Runde
          </Button>
          <ButtonLink href="/lernen/">Andere Übung</ButtonLink>
        </div>
      </div>
    );
  }

  const e = deck[index];
  const done = (correct: boolean) => {
    recordAnswer(e.id, exercise, correct);
    setResults((a) => [...a, correct]);
  };
  const goNext = () => setIndex((i) => i + 1);
  const props = { entry: e, onResult: done, onContinue: goNext, blind: settings.blankMap };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="heading text-xl">{EXERCISE_LABEL[exercise]}</h1>
        <Link href="/lernen/" className="text-[15px] text-muted hover:text-ink">
          Beenden
        </Link>
      </div>
      <div className="mt-2">
        <ProgressBar value={index} max={deck.length} label="Fortschritt der Runde" />
      </div>
      <div className="mt-4">
        {exercise === "where" && <WhereIsIt key={e.id} {...props} allItems={catalog.entries} />}
        {exercise === "name" && <WhatsTheName key={e.id} {...props} />}
        {exercise === "district" && <WhichDistrict key={e.id} {...props} allItems={catalog.entries} />}
      </div>
    </div>
  );
}

interface QuestionProps {
  entry: Entry;
  onResult: (correct: boolean) => void;
  onContinue: () => void;
  blind: boolean;
}

function QuestionHeader({ e }: { e: Entry }) {
  return (
    <p className="text-[15px] flex gap-3">
      <CategoryBadge category={e.category} />
      <span className="text-muted">Nr. {e.number}</span>
    </p>
  );
}

function ContinueButton({ onContinue }: { onContinue: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <Button ref={ref} kind="primary" onClick={onContinue}>
      Weiter
    </Button>
  );
}

function CheckOrGiveUp({
  canCheck,
  onCheck,
  onGiveUp,
}: {
  canCheck: boolean;
  onCheck?: () => void;
  onGiveUp: () => void;
}) {
  return (
    <div className="flex gap-3">
      <Button kind="primary" type={onCheck ? "button" : "submit"} disabled={!canCheck} onClick={onCheck}>
        Prüfen
      </Button>
      <Button kind="quiet" onClick={onGiveUp}>
        Weiß nicht
      </Button>
    </div>
  );
}

const HIT_FEEDBACK: Record<HitRating, { kind: "correct" | "near" | "wrong"; text: string }> = {
  hit: { kind: "correct", text: "Richtig." },
  near: { kind: "near", text: "Knapp daneben." },
  miss: { kind: "wrong", text: "Daneben." },
};

function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}

function guessFeedbackText(result: GuessResult): string {
  const closer = result.closerEntryName ? ` Näher liegt ${result.closerEntryName}.` : "";
  const distance = Number.isFinite(result.meters) ? ` Abstand etwa ${formatDistance(result.meters)}.` : "";
  return `${HIT_FEEDBACK[result.rating].text}${closer}${distance}`;
}

function WhereIsIt({ entry: e, onResult, onContinue, blind, allItems }: QuestionProps & { allItems: Entry[] }) {
  const [guess, setGuess] = useState<LngLat | null>(null);
  const [checked, setChecked] = useState<GuessResult | null>(null);
  const { catalog } = useAppData();
  const catalogArea = useMemo(() => catalogBounds(catalog), [catalog]);

  const check = () => {
    if (!guess || !e.geometry) return;
    const result = rateGuess(guess, e, allItems);
    setChecked(result);
    onResult(result.rating === "hit");
  };

  return (
    <div>
      <QuestionHeader e={e} />
      <p className="heading text-3xl mt-1">{e.name}</p>
      {e.district && checked && <p className="text-muted">{e.district}</p>}
      <p className="text-[15px] text-muted mt-1">{checked ? "" : "Tippe auf die Karte, wo das Ziel liegt."}</p>
      <div className="mt-3">
        <MapView
          target={e.geometry}
          hideTarget={!checked}
          marker={guess}
          blind={blind && !checked}
          area={catalogArea}
          onMapClick={checked ? undefined : setGuess}
          heightClass="h-[52vh]"
          ariaLabel="Karte ohne Beschriftung zum Antippen"
        />
      </div>
      <div className="mt-3 space-y-3">
        {checked ? (
          <>
            <Feedback kind={HIT_FEEDBACK[checked.rating].kind}>
              {guessFeedbackText(checked)}
            </Feedback>
            <ContinueButton onContinue={onContinue} />
          </>
        ) : (
          <CheckOrGiveUp
            canCheck={!!guess}
            onCheck={check}
            onGiveUp={() => {
              setChecked({ meters: Infinity, rating: "miss" });
              onResult(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

function WhatsTheName({ entry: e, onResult, onContinue, blind }: QuestionProps) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const check = (ev?: React.FormEvent) => {
    ev?.preventDefault();
    if (checked !== null) return;
    const ok = nameMatches(answer, [e.name, ...e.aliases, ...(e.sourceName ? [e.sourceName] : [])]);
    setChecked(ok);
    onResult(ok);
  };
  return (
    <div>
      <QuestionHeader e={e} />
      <div className="mt-2">
        <MapView target={e.geometry} blind={blind && checked === null} heightClass="h-[45vh]" ariaLabel="Karte mit markierter Straße" />
      </div>
      <form onSubmit={check} className="mt-3 space-y-3">
        <label htmlFor="answer" className="block font-semibold">
          Wie heißt die markierte Straße?
        </label>
        <input
          id="answer"
          value={answer}
          onChange={(x) => setAnswer(x.target.value)}
          readOnly={checked !== null}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          className="w-full h-12 px-3 border border-ink bg-surface"
        />
        {checked === null ? (
          <CheckOrGiveUp
            canCheck={!!answer.trim()}
            onGiveUp={() => {
              setChecked(false);
              onResult(false);
            }}
          />
        ) : (
          <>
            <Feedback kind={checked ? "correct" : "wrong"}>
              {checked ? "Richtig: " : "Richtig wäre: "}
              <strong>{e.name}</strong>
              {e.district ? ` (${e.district})` : ""}
            </Feedback>
            <ContinueButton onContinue={onContinue} />
          </>
        )}
      </form>
    </div>
  );
}

function WhichDistrict({ entry: e, onResult, onContinue, allItems }: QuestionProps & { allItems: Entry[] }) {
  const options = useMemo(
    () => answerOptions(e.district!, allItems.map((x) => x.district).filter((o): o is string => !!o), seededRandom(Date.now() + e.number)),
    [e, allItems],
  );
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div>
      <QuestionHeader e={e} />
      <p className="heading text-3xl mt-1">{e.name}</p>
      <p className="mt-3 font-semibold">In welchem Ortsteil liegt das?</p>
      <div className="mt-2 grid gap-2">
        {options.map((o) => {
          const isCorrect = o === e.district;
          const style =
            chosen === null ? "border-ink hover:bg-ink/5" : isCorrect ? "border-ok bg-ok/10" : o === chosen ? "border-accent bg-accent/10" : "border-rule opacity-60";
          return (
            <button
              key={o}
              type="button"
              disabled={chosen !== null}
              onClick={() => {
                setChosen(o);
                onResult(isCorrect);
              }}
              className={`h-12 px-4 text-left border ${style}`}
            >
              {o}
              {chosen !== null && isCorrect && <span className="sr-only"> (richtig)</span>}
            </button>
          );
        })}
      </div>
      {chosen !== null && (
        <div className="mt-4 space-y-3">
          <Feedback kind={chosen === e.district ? "correct" : "wrong"}>
            {chosen === e.district ? "Richtig." : `Richtig wäre: ${e.district}.`}
          </Feedback>
          <ContinueButton onContinue={onContinue} />
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Session />
    </Suspense>
  );
}
