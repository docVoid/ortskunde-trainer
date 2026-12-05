"use client";

import { useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/Controls";
import { installState, promptInstall, serverInstallState, subscribeToInstallState } from "@/lib/installPrompt";

export function InstallButton() {
  const state = useSyncExternalStore(subscribeToInstallState, installState, serverInstallState);
  if (state === "installed") return <p className="mt-1 text-[16px]">Die App ist auf diesem Gerät installiert.</p>;
  if (state === "unavailable") return null;
  return (
    <Button kind="primary" className="mt-2" onClick={() => void promptInstall()}>
      <Download aria-hidden className="w-5 h-5" />
      App installieren
    </Button>
  );
}
