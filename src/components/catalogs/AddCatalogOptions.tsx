"use client";

import { useState } from "react";
import { ButtonLink, Feedback } from "@/components/Controls";
import { CatalogFileImport } from "@/components/catalogs/CatalogFileImport";
import { useCatalogs } from "@/components/catalogs/CatalogProvider";
import { fileCatalog } from "@/lib/catalogLibrary";
import { requestPersistentStorage } from "@/lib/storage";

function OptionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-rule p-3 flex flex-col">
      <h3 className="heading text-lg">{title}</h3>
      {children}
    </div>
  );
}

function FileImportOption() {
  const { addCatalog } = useCatalogs();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <OptionCard title="Datei einlesen">
      <p className="text-[15px] mt-1 flex-1">Eine Katalogdatei (.katalog.json). Sie bleibt auf diesem Gerät, nichts wird hochgeladen.</p>
      <CatalogFileImport
        confirmLabel="Übernehmen"
        onConfirm={async (imported) => {
          await addCatalog(fileCatalog(imported));
          void requestPersistentStorage();
          setMessage(`„${imported.name}“ ist jetzt aktiv.`);
        }}
      />
      {message && (
        <div className="mt-3">
          <Feedback kind="correct">{message}</Feedback>
        </div>
      )}
    </OptionCard>
  );
}

function LinkOption({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <OptionCard title={title}>
      <p className="text-[15px] mt-1 flex-1">{text}</p>
      <ButtonLink href={href} className="mt-3 self-start">
        {label}
      </ButtonLink>
    </OptionCard>
  );
}

export function AddCatalogOptions() {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <LinkOption
        title="Selbst erstellen"
        text="Einen eigenen Katalog anlegen, leer oder mit einem vorhandenen als Vorlage. Gespeichert wird nur auf diesem Gerät."
        href="/erstellen/"
        label="Katalog erstellen"
      />
      <FileImportOption />
      <LinkOption
        title="Öffentliche Kataloge"
        text="Von Organisationen veröffentlichte und geprüfte Kataloge abonnieren. Neue Versionen kommen automatisch."
        href="/kataloge/"
        label="Kataloge durchsuchen"
      />
      <LinkOption
        title="Mit Code freischalten"
        text="Für private Kataloge deiner Organisation: Kennung und Mitglieder-Code eingeben."
        href="/freischalten/"
        label="Freischalten"
      />
    </div>
  );
}
