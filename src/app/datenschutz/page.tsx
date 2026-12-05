import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY } from "@/lib/legalTexts";

export const metadata: Metadata = { title: "Datenschutz · Ortskunde-Trainer" };

export default function Privacy() {
  return <LegalPage content={PRIVACY} />;
}
