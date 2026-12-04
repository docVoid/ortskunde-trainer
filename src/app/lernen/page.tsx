"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { CategoryFilter } from "@/components/Category";
import { cardId, type Exercise } from "@/lib/leitner";
import type { Category } from "@/lib/schema";
import { isSuitable, EXERCISE_LABEL, EXERCISE_DESCRIPTION, EXERCISES } from "@/lib/exercises";

export default function Learn() {
  const { catalog, cards } = useAppData();
  const [categories, setCategories] = useState<Category[]>([]);

  const filtered = useMemo(
    () => catalog.entries.filter((e) => categories.length === 0 || categories.includes(e.category)),
    [catalog, categories],
  );

  const now = Date.now();
  const info = (u: Exercise) => {
    const matching = filtered.filter((e) => isSuitable(e, u));
    const due = matching.filter((e) => {
      const k = cards[cardId(e.id, u)];
      return !k || k.due <= now;
    }).length;
    return { total: matching.length, due };
  };

  const categoryQuery = categories.length ? `&categories=${categories.join(",")}` : "";

  return (
    <div>
      <h1 className="heading text-3xl">Lernen</h1>
      <p className="text-muted mt-1">Karteikarten nach dem Leitner-System. Was du sicher kannst, kommt seltener dran.</p>

      <div className="mt-4">
        <CategoryFilter selected={categories} onValueChange={setCategories} legend="Kategorien (keine Auswahl = alle)" />
      </div>

      <ul className="mt-5 border-t border-rule">
        {EXERCISES.map((u) => {
          const { total, due } = info(u);
          const href = u === "drive" ? `/lernen/fahrt/?x=1${categoryQuery}` : `/lernen/karten/?exercise=${u}${categoryQuery}`;
          return (
            <li key={u} className="border-b border-rule">
              {total === 0 ? (
                <div className="py-3 opacity-60">
                  <div className="font-semibold">{EXERCISE_LABEL[u]}</div>
                  <div className="text-[15px] text-muted">Keine passenden Einträge.</div>
                </div>
              ) : (
                <Link href={href} className="flex items-center justify-between gap-3 py-3 hover:bg-ink/4">
                  <span>
                    <span className="block font-semibold">{EXERCISE_LABEL[u]}</span>
                    <span className="block text-[15px] text-muted">{EXERCISE_DESCRIPTION[u]}</span>
                  </span>
                  <span className="shrink-0 text-right text-[15px] tabular">
                    <span className="block font-semibold">{due}</span>
                    <span className="block text-muted">fällig</span>
                  </span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>

    </div>
  );
}
