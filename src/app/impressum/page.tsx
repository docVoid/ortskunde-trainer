import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { IMPRINT } from "@/lib/legalTexts";

export const metadata: Metadata = { title: "Impressum · Ortskunde-Trainer" };

export default function Imprint() {
  return <LegalPage content={IMPRINT} />;
}
