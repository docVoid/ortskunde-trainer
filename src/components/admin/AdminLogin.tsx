"use client";

import { useState } from "react";
import { Button } from "@/components/Controls";
import { SubmissionErrorMessage } from "@/components/forms/SubmissionErrorMessage";
import { TextField } from "@/components/forms/TextField";
import { useSubmission } from "@/components/forms/useSubmission";
import { loginAdmin } from "@/lib/catalogApi";

export function AdminLogin({ onLoggedIn }: { onLoggedIn: () => void }) {
  const { busy, error, submit } = useSubmission();
  const [password, setPassword] = useState("");

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await submit(() => loginAdmin(password))) onLoggedIn();
  };

  return (
    <form onSubmit={login} className="mt-4 space-y-4 max-w-md">
      <TextField label="Passwort" type="password" value={password} onValueChange={setPassword} autoComplete="current-password" required />
      <Button kind="primary" type="submit" disabled={busy}>
        {busy ? "Prüfe …" : "Anmelden"}
      </Button>
      <SubmissionErrorMessage error={error} />
    </form>
  );
}
