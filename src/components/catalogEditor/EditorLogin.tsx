"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { TextField } from "@/components/forms/TextField";
import { useSubmission } from "@/components/forms/useSubmission";
import { loginEditor } from "@/lib/catalogApi";
import type { EditorCatalogInfo } from "@/lib/catalogApiTypes";

export function EditorLogin({ initialSlug, onLoggedIn }: { initialSlug: string; onLoggedIn: (info: EditorCatalogInfo) => void }) {
  const { busy, error, submit } = useSubmission();
  const [slug, setSlug] = useState(initialSlug);
  const [editorCode, setEditorCode] = useState("");

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    const info = await submit(() => loginEditor(slug.trim().toLowerCase(), editorCode));
    if (info) onLoggedIn(info);
  };

  return (
    <form onSubmit={login} className="mt-4 space-y-4 max-w-md">
      <TextField label="Kennung" value={slug} onValueChange={setSlug} autoCapitalize="none" autoComplete="username" required />
      <TextField
        label="Bearbeiter-Code"
        type="password"
        value={editorCode}
        onValueChange={setEditorCode}
        autoComplete="current-password"
        hint="Code verloren? Dann bitte an den Betreiber wenden. Er setzt ihn nach Rückfrage neu."
        required
      />
      <Button kind="primary" type="submit" disabled={busy}>
        {busy ? "Prüfe …" : "Anmelden"}
      </Button>
      <SubmissionErrorMessage error={error} />
    </form>
  );
}
