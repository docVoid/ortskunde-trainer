export type InstallState = "available" | "installed" | "unavailable";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const STANDALONE_QUERY = "(display-mode: standalone)";

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function listenForInstallPrompt(): () => void {
  const keepPrompt = (event: Event) => {
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  };
  const markInstalled = () => {
    deferredPrompt = null;
    installedNow = true;
    notify();
  };
  window.addEventListener("beforeinstallprompt", keepPrompt);
  window.addEventListener("appinstalled", markInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", keepPrompt);
    window.removeEventListener("appinstalled", markInstalled);
  };
}

export function subscribeToInstallState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function installState(): InstallState {
  if (installedNow || window.matchMedia(STANDALONE_QUERY).matches) return "installed";
  return deferredPrompt ? "available" : "unavailable";
}

export function serverInstallState(): InstallState {
  return "unavailable";
}

export async function promptInstall(): Promise<void> {
  const prompt = deferredPrompt;
  if (!prompt) return;
  deferredPrompt = null;
  await prompt.prompt();
  await prompt.userChoice;
  notify();
}
