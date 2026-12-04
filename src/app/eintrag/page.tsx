"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useAppData } from "@/components/AppData";
import { MapView } from "@/components/MapView";
import { Checkbox } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { StepList } from "@/components/StepList";
import { Star } from "@/components/Icons";
import { CATEGORY_DESCRIPTION } from "@/lib/schema";

function EntryDetail() {
  const id = useSearchParams().get("id") ?? "";
  const { entry, catalog, bookmarks, toggleBookmark, loaded } = useAppData();
  const e = entry(id);
  const [blind, setBlind] = useState(false);

  if (!e) {
    return loaded ? (
      <p>
        Eintrag nicht gefunden.{" "}
        <Link href="/" className="underline">
          Zurück zur Liste
        </Link>
      </p>
    ) : null;
  }
  const bookmarked = bookmarks.includes(e.id);

  return (
    <article>
      <Link href="/" className="text-[15px] text-muted hover:text-ink">
        ← Alle Einträge
      </Link>
      <header className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="heading text-3xl leading-tight">{e.name}</h1>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[15px]">
            <CategoryBadge category={e.category} />
            <span className="text-muted">
              Nr. {e.number} · {CATEGORY_DESCRIPTION[e.category]}
            </span>
            {e.district && <span>{e.district}</span>}
          </p>
          {e.street && <p className="text-[15px] mt-1">Zufahrt: {e.street}</p>}
          {e.aliases.length > 0 && <p className="text-[15px] text-muted mt-1">Auch: {e.aliases.join(", ")}</p>}
        </div>
        <button
          type="button"
          onClick={() => toggleBookmark(e.id)}
          aria-pressed={bookmarked}
          className="shrink-0 h-11 px-3 border border-rule inline-flex items-center gap-1.5"
        >
          <Star solid={bookmarked} className={`w-5 h-5 ${bookmarked ? "text-accent" : ""}`} />
          {bookmarked ? "Gemerkt" : "Merken"}
        </button>
      </header>

      {e.reviewStatus !== "ok" && (
        <p className="mt-3 text-[15px] text-warn">
          {e.reviewStatus === "missing"
            ? "Für diesen Eintrag gibt es keine Kartendaten."
            : "Lage nicht eindeutig geprüft. Bitte mit dem Stadtplan abgleichen."}
        </p>
      )}

      <section className="mt-4" aria-labelledby="h-map">
        <div className="flex items-center justify-between mb-2">
          <h2 id="h-map" className="heading text-xl">
            Lage
          </h2>
          <Checkbox className="text-[15px]" isOn={blind} onValueChange={setBlind}>
            Straßennamen ausblenden
          </Checkbox>
        </div>
        {e.geometry ? (
          <MapView target={e.geometry} start={catalog.start.point} blind={blind} ariaLabel={`Karte: ${e.name}`} heightClass="h-80" />
        ) : (
          <p className="text-muted border border-rule p-4">Keine Kartendaten vorhanden.</p>
        )}
      </section>

      <section className="mt-6" aria-labelledby="h-approach">
        <div className="flex items-center justify-between mb-2">
          <h2 id="h-approach" className="heading text-xl">
            Anfahrt
          </h2>
          <Link href={`/editor/?id=${encodeURIComponent(e.id)}`} className="text-[15px] underline underline-offset-2">
            Bearbeiten
          </Link>
        </div>
        {e.approaches.length === 0 && <p className="text-muted">Noch keine Anfahrt erfasst.</p>}
        <div className="space-y-6">
          {e.approaches.map((a, i) => (
            <div key={a.id}>
              {e.approaches.length > 1 && <h3 className="font-semibold mb-1">Variante {i + 1}</h3>}
              <StepList approach={a} startName={catalog.start.name} />
            </div>
          ))}
        </div>
        <Link
          href={`/lernen/fahrt/?id=${encodeURIComponent(e.id)}`}
          className="mt-5 inline-flex items-center h-12 px-5 bg-accent text-accent-text font-semibold"
        >
          Diese Fahrt üben
        </Link>
      </section>
    </article>
  );
}

export default function Page() {
  return (
    <Suspense>
      <EntryDetail />
    </Suspense>
  );
}
