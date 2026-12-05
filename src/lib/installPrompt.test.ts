import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { installState, listenForInstallPrompt, promptInstall, subscribeToInstallState } from "./installPrompt";

const fakeWindow = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) });
let stopListening: () => void;

function installPromptEvent(prompt: () => Promise<void>): Event {
  return Object.assign(new Event("beforeinstallprompt"), { prompt, userChoice: Promise.resolve({ outcome: "accepted" }) });
}

beforeAll(() => {
  Object.assign(globalThis, { window: fakeWindow });
  stopListening = listenForInstallPrompt();
});

afterAll(() => {
  stopListening();
  Reflect.deleteProperty(globalThis, "window");
});

describe("install prompt", () => {
  it("is unavailable until the browser offers installation", () => {
    expect(installState()).toBe("unavailable");
  });

  it("offers the browser prompt once and notifies subscribers", async () => {
    const prompt = jest.fn(() => Promise.resolve());
    const listener = jest.fn();
    const unsubscribe = subscribeToInstallState(listener);
    fakeWindow.dispatchEvent(installPromptEvent(prompt));
    expect(installState()).toBe("available");
    await promptInstall();
    await promptInstall();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(installState()).toBe("unavailable");
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("reports the app as installed after installation", () => {
    fakeWindow.dispatchEvent(new Event("appinstalled"));
    expect(installState()).toBe("installed");
  });
});
