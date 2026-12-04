"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/Controls";
import { CategoryCounts } from "@/components/Category";
import { ErrorList } from "@/components/catalogs/ErrorList";
import { validateCatalog, type Catalog } from "@/lib/schema";

const INVALID_JSON_MESSAGE = "Die Datei ist kein gültiges JSON. Bitte die exportierte Katalogdatei (.katalog.json) wählen.";

export function CatalogPreview({ catalog, children }: { catalog: Catalog; children?: React.ReactNode }) {
  return (
    <div className="mt-3 border border-rule p-3">
      <p>
        <strong>{catalog.name}</strong> mit {catalog.entries.length} Einträgen
        {catalog.asOf ? `, Stand ${catalog.asOf}` : ""}.
      </p>
      <CategoryCounts entries={catalog.entries} className="mt-1" />
      {children && <div className="mt-3 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

export function CatalogFileImport({ confirmLabel, onConfirm }: { confirmLabel: string; onConfirm: (catalog: Catalog) => Promise<void> | void }) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[] | null>(null);
  const [preview, setPreview] = useState<Catalog | null>(null);

  const reset = () => {
    setPreview(null);
    if (input.current) input.current.value = "";
  };

  const readFile = async (file: File | undefined) => {
    setErrors(null);
    setPreview(null);
    if (!file) return;
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      setErrors([INVALID_JSON_MESSAGE]);
      return;
    }
    const result = validateCatalog(data);
    if (result.ok) setPreview(result.catalog);
    else setErrors(result.errors);
  };

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        id={inputId}
        onChange={(e) => readFile(e.target.files?.[0])}
      />
      <label htmlFor={inputId} className="mt-3 h-12 px-5 inline-flex items-center border border-ink cursor-pointer hover:bg-ink/5">
        Datei wählen …
      </label>
      {errors && <ErrorList title="Die Datei konnte nicht übernommen werden:" errors={errors} />}
      {preview && (
        <CatalogPreview catalog={preview}>
          <Button
            kind="primary"
            onClick={async () => {
              await onConfirm(preview);
              reset();
            }}
          >
            {confirmLabel}
          </Button>
          <Button onClick={reset}>Verwerfen</Button>
        </CatalogPreview>
      )}
    </div>
  );
}
