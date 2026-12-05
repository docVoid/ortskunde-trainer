"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Feedback } from "@/components/Controls";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { loadSubscription } from "@/components/catalogs/subscribe";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { useSubmission } from "@/components/forms/useSubmission";
import { listPublicCatalogs } from "@/lib/catalogApi";
import type { PublicCatalogSummary } from "@/lib/catalogApiTypes";
import { onlineCatalogKey } from "@/lib/catalogLibrary";
import { formatDate } from "@/lib/dateFormat";


function PublicCatalogRow({ summary }: { summary: PublicCatalogSummary }) {
  const { catalogs, addCatalog } = useCatalogs();
  const { busy, error, submit } = useSubmission();
  const [subscribed, setSubscribed] = useState(false);
  const alreadyThere = subscribed || catalogs.some((stored) => stored.key === onlineCatalogKey(summary.slug));

  const subscribe = async () => {
    const stored = await submit(() => loadSubscription(summary.slug));
    if (!stored) return;
    await addCatalog(stored);
    setSubscribed(true);
  };

  return (
    <li className="py-3 border-b border-rule">
      <p>
        <strong>{summary.name}</strong>
      </p>
      <p className="text-[15px] text-muted">
        {summary.region} · {summary.publisher} · {summary.entryCount} Einträge · Version {summary.version} vom{" "}
        {formatDate(summary.updatedAt)}
      </p>
      <div className="mt-2">
        {alreadyThere ? (
          <p className="text-[15px] text-ok">{subscribed ? "Abonniert und aktiv." : "Auf diesem Gerät gespeichert."}</p>
        ) : (
          <Button kind="primary" disabled={busy} onClick={subscribe}>
            {busy ? "Lade …" : "Abonnieren"}
          </Button>
        )}
      </div>
      <SubmissionErrorMessage error={error} />
    </li>
  );
}

export default function PublicCatalogsPage() {
  const [summaries, setSummaries] = useState<PublicCatalogSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    listPublicCatalogs().then((result) => {
      if (result.ok) setSummaries(result.data.catalogs);
      else setError(result.error);
    });
  }, []);

  const query = search.trim().toLowerCase();
  const visible = (summaries ?? []).filter((s) => !query || [s.name, s.region, s.publisher, s.slug].some((t) => t.toLowerCase().includes(query)));

  return (
    <div>
      <h1 className="heading text-3xl">Öffentliche Kataloge</h1>
      <p className="mt-1 text-[15px]">
        Diese Kataloge wurden von ihren Herausgebern veröffentlicht und vor der Freigabe geprüft. Ein abonnierter Katalog
        wird auf dem Gerät gespeichert und funktioniert offline. Für private Kataloge:{" "}
        <Link href="/freischalten/" className="underline underline-offset-2">
          mit Code freischalten
        </Link>
        .
      </p>
      <label htmlFor="catalog-search" className="sr-only">
        Kataloge durchsuchen
      </label>
      <input
        id="catalog-search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Ort, Region oder Herausgeber"
        className="mt-4 w-full h-12 px-3 border border-ink bg-surface placeholder:text-muted"
      />
      {error && (
        <div className="mt-3">
          <Feedback kind="wrong">{error}</Feedback>
        </div>
      )}
      {summaries === null && !error && <p className="mt-3 text-muted">Lade Kataloge …</p>}
      {summaries !== null && visible.length === 0 && <p className="mt-3 text-muted">Keine öffentlichen Kataloge gefunden.</p>}
      <ul className="mt-3 border-t border-rule">
        {visible.map((summary) => (
          <PublicCatalogRow key={summary.slug} summary={summary} />
        ))}
      </ul>
    </div>
  );
}
