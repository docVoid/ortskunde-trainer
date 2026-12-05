"use client";

import { OfflineMap } from "@/components/OfflineMap";
import { AppearanceSettings } from "@/components/settings/AppearanceSettings";
import { InstallHelp } from "@/components/settings/InstallHelp";
import { SourcesAndLicenses } from "@/components/settings/SourcesAndLicenses";

function SettingsSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 first-of-type:mt-5" aria-labelledby={id}>
      <h2 id={id} className="heading text-xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div>
      <h1 className="heading text-3xl">Einstellungen</h1>
      <SettingsSection id="h-settings" title="Lernen und Darstellung">
        <AppearanceSettings />
      </SettingsSection>
      <SettingsSection id="h-offline" title="Offline-Karte">
        <p className="text-[15px] text-muted mt-1">
          Online zeigt die App basemap.de. Ohne Verbindung wird ein eigener Kartenausschnitt auf OpenStreetMap-Basis
          verwendet. Damit er unterwegs sicher verfügbar ist, hier einmal speichern.
        </p>
        <OfflineMap />
      </SettingsSection>
      <SettingsSection id="h-install" title="Als App installieren">
        <InstallHelp />
      </SettingsSection>
      <SettingsSection id="h-sources" title="Quellen und Lizenzen">
        <SourcesAndLicenses />
      </SettingsSection>
    </div>
  );
}
