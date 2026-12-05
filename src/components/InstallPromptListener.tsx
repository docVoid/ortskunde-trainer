"use client";

import { useEffect } from "react";
import { listenForInstallPrompt } from "@/lib/installPrompt";

export function InstallPromptListener() {
  useEffect(listenForInstallPrompt, []);
  return null;
}
