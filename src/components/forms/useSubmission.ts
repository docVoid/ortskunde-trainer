"use client";

import { useState } from "react";
import type { ApiResult } from "@/lib/catalogApi";

export interface SubmissionError {
  message: string;
  details?: string[];
}

export function useSubmission() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SubmissionError | null>(null);

  async function submit<T>(action: () => Promise<ApiResult<T>>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result.ok) return result.data;
      setError({ message: result.error, details: result.details });
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, submit };
}
