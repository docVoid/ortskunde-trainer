"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppData } from "@/components/AppData";
import { EmptyCatalogNotice } from "@/components/catalogs/EmptyCatalogNotice";
import { Button, Checkbox } from "@/components/Controls";
import { CategoryBadge } from "@/components/Category";
import { Evaluation } from "@/components/exam/Evaluation";
import { ExamSheet } from "@/components/exam/ExamSheet";
import { loadExam, newExam, saveExam, type RunningExam } from "@/lib/exam";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/schema";
import { drawExam } from "@/lib/draw";

export default function Exam() {
  const { catalog, loaded, settings, updateSettings } = useAppData();
  const [p, setP] = useState<RunningExam | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    const previous = loadExam();
    setP(previous && previous.catalogName === catalog.name ? previous : null);
    setReady(true);
  }, [loaded, catalog.name]);

  const update = (f: (previous: RunningExam) => RunningExam) =>
    setP((previous) => {
      if (!previous) return previous;
      const created = f(previous);
      saveExam(created);
      return created;
    });

  const finish = () => {
    saveExam(null);
    setP(null);
  };

  const rules = catalog.rules;
  const preview = useMemo(() => drawExam(catalog.entries, rules, 1), [catalog, rules]);

  if (!ready) return null;

  if (!p) {
    const startExam = () => {
      const created = newExam(catalog, Date.now());
      saveExam(created);
      setP(created);
    };
    return (
      <div>
        <h1 className="heading text-3xl">Prüfung</h1>
        <p className="mt-1 text-muted">Schriftlich wie im Original: ohne Karte, ohne Vorschläge, mit Zeitvorgabe.</p>
        {catalog.demo && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-[15px]">
            Demo-Katalog: verkleinerte Probeprüfung. Mit einem eigenen Katalog gelten die Regeln aus der Katalogdatei.
          </p>
        )}

        <table className="mt-5 w-full text-left border-t border-rule">
          <thead>
            <tr className="text-[15px] text-muted">
              <th className="py-2 font-normal">Kategorie</th>
              <th className="py-2 font-normal text-right">gefragt</th>
              <th className="py-2 font-normal text-right">zum Bestehen</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {CATEGORIES.map((k) => (
              <tr key={k} className="border-t border-rule">
                <td className="py-2">
                  <CategoryBadge category={k} />
                </td>
                <td className="py-2 text-right">{rules.count[k]}</td>
                <td className="py-2 text-right">{rules.toPass[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="mt-4 space-y-1.5 text-[16px] list-disc pl-5">
          <li>Zeit: {rules.minutes} Minuten.</li>
          <li>
            Start: {catalog.start.name}, sofern nichts anderes vorgegeben ist. {catalog.start.hint}
          </li>
          <li>Pro Zeile Richtung ankreuzen und Straße eintragen, der Reihe nach bis zum Ziel.</li>
          <li>Eine Aufgabe ist erfüllt, wenn erkennbar das Ziel erreicht wird. Fehlen mehr als {rules.maxGap} Straßen am Stück, ist sie nicht erfüllt.</li>
          <li>Jede Kategorie muss für sich bestanden sein.</li>
        </ul>

        {catalog.entries.length === 0 && <EmptyCatalogNotice className="mt-4" />}

        {catalog.entries.length > 0 && preview.tooFew.length > 0 && (
          <p className="mt-4 border-l-4 border-warn pl-3 text-[15px]">
            Der Katalog ist kleiner als die Prüfung verlangt (
            {preview.tooFew.map((z) => `${z.available} statt ${z.required} ${CATEGORY_LABEL[z.category]}`).join(", ")}
            ). Es werden alle vorhandenen Einträge gefragt.
          </p>
        )}

        <Checkbox className="mt-5" isOn={settings.districtOnSheet} onValueChange={(isOn) => updateSettings({ districtOnSheet: isOn })}>
          Ortsteil im Bogen anzeigen
        </Checkbox>

        <Button kind="primary" className="mt-6 w-full sm:w-auto" disabled={catalog.entries.length === 0} onClick={startExam}>
          Prüfung starten
        </Button>
      </div>
    );
  }

  if (p.submittedAt === null) {
    return (
      <ExamSheet
        exam={p}
        update={update}
        submit={() => update((previous) => ({ ...previous, submittedAt: Date.now() }))}
        cancel={finish}
      />
    );
  }

  return (
    <Evaluation
      exam={p}
      update={update}
      created={finish}
    />
  );
}
