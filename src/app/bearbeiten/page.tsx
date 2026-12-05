"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { EditorLogin } from "@/components/catalogEditor/EditorLogin";
import { EditorWorkspace } from "@/components/catalogEditor/EditorWorkspace";
import { editorSession, logoutEditor } from "@/lib/catalogApi";
import type { EditorCatalogInfo } from "@/lib/catalogApiTypes";
import { editorPath } from "@/lib/paths";

type SessionState = { status: "checking" } | { status: "anonymous" } | { status: "editing"; info: EditorCatalogInfo };

function CatalogEditorPage() {
  const router = useRouter();
  const slug = useSearchParams().get("kennung") ?? "";
  const [session, setSession] = useState<SessionState>({ status: slug ? "checking" : "anonymous" });

  useEffect(() => {
    if (!slug) return;
    editorSession(slug).then((result) => setSession(result.ok ? { status: "editing", info: result.data } : { status: "anonymous" }));
  }, [slug]);

  const loggedIn = (info: EditorCatalogInfo) => {
    setSession({ status: "editing", info });
    router.replace(editorPath(info.slug));
  };

  const logout = async (info: EditorCatalogInfo) => {
    await logoutEditor(info.slug);
    setSession({ status: "anonymous" });
  };

  return (
    <div>
      <h1 className="heading text-3xl">Online-Katalog bearbeiten</h1>
      {session.status === "checking" && <p className="mt-4 text-muted">Prüfe Anmeldung …</p>}
      {session.status === "anonymous" && (
        <>
          <p className="mt-1 text-[15px]">
            Anmeldung mit Kennung und Bearbeiter-Code. Noch kein Online-Katalog?{" "}
            <Link href="/erstellen/" className="underline underline-offset-2">
              Katalog erstellen
            </Link>{" "}
            und danach unter „Weitergeben“ online bereitstellen.
          </p>
          <EditorLogin initialSlug={slug} onLoggedIn={loggedIn} />
        </>
      )}
      {session.status === "editing" && (
        <EditorWorkspace
          info={session.info}
          onInfo={(info) => setSession({ status: "editing", info })}
          onLogout={() => logout(session.info)}
        />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <CatalogEditorPage />
    </Suspense>
  );
}
