import { ErrorList } from "@/components/catalogs/ErrorList";
import type { SubmissionError } from "./useSubmission";

export function SubmissionErrorMessage({ error }: { error: SubmissionError | null }) {
  if (!error) return null;
  return <ErrorList title={error.message} errors={error.details ?? []} />;
}
