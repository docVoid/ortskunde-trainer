"use client";

import { useAppData } from "@/components/AppData";
import { Checkbox, ToggleButton } from "@/components/Controls";
import type { Settings } from "@/lib/storage";

const THEME_OPTIONS: [Settings["theme"], string][] = [
  ["system", "wie System"],
  ["light", "hell"],
  ["dark", "dunkel"],
];

export function AppearanceSettings() {
  const { settings, updateSettings } = useAppData();
  return (
    <>
      <fieldset className="mt-2">
        <legend className="text-[15px] text-muted mb-1">Darstellung</legend>
        <div className="flex flex-wrap gap-2">
          {THEME_OPTIONS.map(([theme, label]) => (
            <ToggleButton key={theme} isOn={settings.theme === theme} onClick={() => updateSettings({ theme })}>
              {label}
            </ToggleButton>
          ))}
        </div>
      </fieldset>
      <Checkbox className="mt-4" isOn={settings.blankMap} onValueChange={(isOn) => updateSettings({ blankMap: isOn })}>
        Beim Lernen Karte ohne Straßennamen
      </Checkbox>
      <Checkbox className="mt-3" isOn={settings.districtOnSheet} onValueChange={(isOn) => updateSettings({ districtOnSheet: isOn })}>
        Ortsteil im Prüfungsbogen anzeigen
      </Checkbox>
    </>
  );
}
