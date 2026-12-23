import { useSyncExternalStore } from "react";
import { isInstalled, isIOS } from "./platform";

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "coindrop.install.dismissed";

// Chrome fires this once, often before React has rendered anything.
let promptEvent: InstallPromptEvent | null = null;
let dismissed = readDismissed();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((fn) => fn());

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  promptEvent = e as InstallPromptEvent;
  changed();
});
window.addEventListener("appinstalled", () => {
  promptEvent = null;
  changed();
});

/** "prompt": the browser can install it for us. "ios": only by hand, from the Share menu. */
export type InstallOffer = "prompt" | "ios" | null;

function currentOffer(): InstallOffer {
  if (dismissed || isInstalled() || !window.matchMedia("(pointer: coarse)").matches) return null;
  if (promptEvent) return "prompt";
  return isIOS ? "ios" : null;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useInstallOffer(): InstallOffer {
  return useSyncExternalStore(subscribe, currentOffer);
}

export async function install(): Promise<void> {
  const event = promptEvent;
  promptEvent = null; // each event can only prompt once
  await event?.prompt();
  changed();
}

export function dismissInstall(): void {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    /* storage blocked: stays away until the next page load */
  }
  changed();
}
