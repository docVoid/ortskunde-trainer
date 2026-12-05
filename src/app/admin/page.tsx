"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Feedback, ToggleButton } from "@/components/Controls";
import { AdminCatalogRow } from "@/components/admin/AdminCatalogRow";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { adminSession, listAllCatalogs, logoutAdmin } from "@/lib/catalogApi";
import type { AdminCatalogSummary } from "@/lib/catalogApiTypes";

type AdminState = { status: "checking" } | { status: "anonymous" } | { status: "signedIn" };

function CatalogAdministration({ onLogout }: { onLogout: () => void }) {
  const [catalogs, setCatalogs] = useState<AdminCatalogSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyRequested, setOnlyRequested] = useState(false);

  useEffect(() => {
    listAllCatalogs().then((result) => (result.ok ? setCatalogs(result.data.catalogs) : setError(result.error)));
  }, []);

  const replace = (updated: AdminCatalogSummary) => setCatalogs((list) => list?.map((c) => (c.slug === updated.slug ? updated : c)) ?? null);
  const remove = (slug: string) => setCatalogs((list) => list?.filter((c) => c.slug !== slug) ?? null);
  const visible = (catalogs ?? []).filter((c) => !onlyRequested || c.publicationRequestedAt);
  const requestedCount = (catalogs ?? []).filter((c) => c.publicationRequestedAt).length;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleButton isOn={onlyRequested} onClick={() => setOnlyRequested((value) => !value)}>
          Nur beantragte ({requestedCount})
        </ToggleButton>
        <Button kind="quiet" onClick={onLogout}>
          Abmelden
        </Button>
      </div>
      {error && (
        <div className="mt-3">
          <Feedback kind="wrong">{error}</Feedback>
        </div>
      )}
      {catalogs === null && !error && <p className="mt-3 text-muted">Lade Kataloge …</p>}
      {catalogs !== null && visible.length === 0 && <p className="mt-3 text-muted">Keine Kataloge.</p>}
      <ul className="mt-3 border-t border-rule">
        {visible.map((summary) => (
          <AdminCatalogRow key={summary.slug} summary={summary} onChanged={replace} onRemoved={remove} />
        ))}
      </ul>
    </div>
  );
}

export default function AdminPage() {
  const [state, setState] = useState<AdminState>({ status: "checking" });

  useEffect(() => {
    adminSession().then((result) => setState({ status: result.ok ? "signedIn" : "anonymous" }));
  }, []);

  const logout = useCallback(async () => {
    await logoutAdmin();
    setState({ status: "anonymous" });
  }, []);

  return (
    <div>
      <h1 className="heading text-3xl">Verwaltung</h1>
      {state.status === "checking" && <p className="mt-4 text-muted">Prüfe Anmeldung …</p>}
      {state.status === "anonymous" && <AdminLogin onLoggedIn={() => setState({ status: "signedIn" })} />}
      {state.status === "signedIn" && <CatalogAdministration onLogout={logout} />}
    </div>
  );
}
