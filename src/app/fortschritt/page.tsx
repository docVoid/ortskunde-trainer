"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { EmptyCatalogNotice } from "@/components/catalogs/EmptyCatalogNotice";
import { Button, ButtonLink } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { cardId, masteryOf, type Mastery, type Exercise } from "@/lib/leitner";
import { CATEGORIES, CATEGORY_LABEL, type Entry } from "@/lib/schema";
import { isSuitable, EXERCISES } from "@/lib/exercises";
import { entryPath } from "@/lib/paths";

const MASTERY_LABEL: Record<Mastery, string> = { solid: "sicher", shaky: "wackelig", unseen: "neu" };

function practiceHint(weakCount: number, unseenCount: number): string {
  if (weakCount) return `${weakCount} wackelige Einträge, die kommen zuerst.`;
  return unseenCount ? "Noch nichts wackelig. Es geht mit neuen Einträgen weiter." : "Alles sicher.";
}

export default function Progress() {
  const { catalog, cards, examHistory, clearProgress } = useAppData();
  const [confirmReset, setConfirmReset] = useState(false);

  const masteries = useMemo(() => {
    const m = new Map<string, Mastery>();
    for (const e of catalog.entries) {
      const ks = EXERCISES.filter((u) => isSuitable(e, u)).map((u) => cards[cardId(e.id, u)]);
      m.set(e.id, masteryOf(ks));
    }
    return m;
  }, [catalog, cards]);

  const tally = (list: Entry[]) => {
    const z = { solid: 0, shaky: 0, unseen: 0 };
    list.forEach((e) => z[masteries.get(e.id)!]++);
    return z;
  };

  const weak = catalog.entries.filter((e) => masteries.get(e.id) === "shaky");
  const unseen = catalog.entries.filter((e) => masteries.get(e.id) === "unseen");
  const practiceIds = (weak.length ? weak : unseen).slice(0, 30).map((e) => e.id);

  return (
    <div>
      <h1 className="heading text-3xl">Fortschritt</h1>
      <p className="text-muted mt-1">
        Sicher: in allen Übungen mehrmals hintereinander richtig. Wackelig: schon geübt, aber noch nicht sicher.
      </p>

      <table className="mt-5 w-full text-left border-t border-rule">
        <thead>
          <tr className="text-[15px] text-muted">
            <th className="py-2 font-normal">Kategorie</th>
            <th className="py-2 font-normal text-right">sicher</th>
            <th className="py-2 font-normal text-right">wackelig</th>
            <th className="py-2 font-normal text-right">neu</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {CATEGORIES.map((k) => {
            const list = catalog.entries.filter((e) => e.category === k);
            if (!list.length) return null;
            const z = tally(list);
            return (
              <tr key={k} className="border-t border-rule">
                <td className="py-2.5">
                  <CategoryBadge category={k} />
                  <div className="mt-1.5 flex h-1.5 w-full max-w-40" aria-hidden>
                    <span className="bg-ok" style={{ width: `${(z.solid / list.length) * 100}%` }} />
                    <span className="bg-warn" style={{ width: `${(z.shaky / list.length) * 100}%` }} />
                    <span className="bg-rule" style={{ width: `${(z.unseen / list.length) * 100}%` }} />
                  </div>
                </td>
                <td className="py-2.5 text-right">{z.solid}</td>
                <td className="py-2.5 text-right">{z.shaky}</td>
                <td className="py-2.5 text-right">{z.unseen}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink kind="primary" href={`/lernen/karten/?exercise=where&ids=${practiceIds.join(",")}`}>
          Schwache zuerst üben
        </ButtonLink>
        <ButtonLink href="/lernen/fahrt/">Fahrt üben</ButtonLink>
      </div>
      {catalog.entries.length === 0 ? (
        <EmptyCatalogNotice className="mt-4" />
      ) : (
        <p className="mt-2 text-[15px] text-muted">{practiceHint(weak.length, unseen.length)}</p>
      )}

      {weak.length > 0 && (
        <section className="mt-6">
          <h2 className="heading text-xl mb-1">Wackelig</h2>
          <ul className="border-t border-rule">
            {weak.slice(0, 15).map((e) => (
              <li key={e.id} className="border-b border-rule">
                <Link href={entryPath(e.id)} className="flex justify-between py-2 hover:bg-ink/4">
                  <span>{e.name}</span>
                  <span className="text-[15px] text-muted">
                    {CATEGORY_LABEL[e.category]} · {MASTERY_LABEL[masteries.get(e.id)!]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="heading text-xl mb-1">Prüfungen</h2>
        {examHistory.length === 0 ? (
          <p className="text-muted">Noch keine Prüfung gespeichert.</p>
        ) : (
          <ul className="border-t border-rule">
            {examHistory.slice(0, 10).map((v) => (
              <li key={v.date} className="flex justify-between gap-3 py-2 border-b border-rule">
                <span className="tabular">{new Date(v.date).toLocaleDateString("de-DE")}</span>
                <span className="text-[15px] text-muted tabular">
                  {CATEGORIES.map((k) => (v.result[k] ? `${v.result[k].correct}/${v.result[k].asked}` : "–")).join(" · ")}
                </span>
                <span className={v.passed ? "text-ok" : "text-accent"}>{v.passed ? "bestanden" : "nicht bestanden"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        {!confirmReset ? (
          <Button kind="quiet" onClick={() => setConfirmReset(true)}>
            Lernstand zurücksetzen
          </Button>
        ) : (
          <div className="border border-accent p-3">
            <p>Lernstand für diesen Katalog wirklich löschen? Das lässt sich nicht rückgängig machen.</p>
            <div className="mt-3 flex gap-3">
              <Button
                kind="primary"
                onClick={async () => {
                  await clearProgress();
                  setConfirmReset(false);
                }}
              >
                Löschen
              </Button>
              <Button onClick={() => setConfirmReset(false)}>Abbrechen</Button>
            </div>
          </div>
        )}
      </section>

    </div>
  );
}
