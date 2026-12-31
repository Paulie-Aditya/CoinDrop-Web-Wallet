import { useSyncExternalStore } from "react";

// the coins someone un-ticked, not the ones they ticked — so a coin they
// receive later shows up without having to go and select it
const HIDDEN = "coindrop.balances.hidden.v1";
const SMALL = "coindrop.balances.hideSmall";

interface Choice {
  hidden: string[];
  hideSmall: boolean;
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function read(): Choice {
  const saved = readJson(HIDDEN);
  return {
    hidden: Array.isArray(saved) ? saved.filter((s): s is string => typeof s === "string") : [],
    hideSmall: readJson(SMALL) === true,
  };
}

let choice: Choice | null = null;
const current = (): Choice => (choice ??= read());
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function change(next: Partial<Choice>) {
  choice = { ...current(), ...next };
  try {
    if (next.hidden) localStorage.setItem(HIDDEN, JSON.stringify(next.hidden));
    if (next.hideSmall !== undefined) localStorage.setItem(SMALL, JSON.stringify(next.hideSmall));
  } catch {
    /* storage blocked — the choice just won't survive a reload */
  }
  tell();
}

// Another tab changed it
window.addEventListener("storage", (e) => {
  if (e.key !== HIDDEN && e.key !== SMALL && e.key !== null) return;
  choice = null;
  tell();
});

const save = (hidden: string[]) => change({ hidden });
const setHideSmall = (hideSmall: boolean) => change({ hideSmall });

export function useHiddenCoins() {
  const { hidden, hideSmall } = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, current);
  return { hidden, save, hideSmall, setHideSmall };
}
