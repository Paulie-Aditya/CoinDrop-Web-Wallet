import { useSyncExternalStore } from "react";

/** The colours for each are in index.css; index.html applies a saved one before the page is drawn. */
export type Theme = "blue" | "dark";

const STORAGE_KEY = "coindrop.theme";
const PAGE_COLOR: Record<Theme, string> = { blue: "#1c398e", dark: "#0b0d12" };
const listeners = new Set<() => void>();

function apply(theme: Theme): void {
  if (theme === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  // The browser's own bar, and the status bar of the installed app
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", PAGE_COLOR[theme]);
  listeners.forEach((l) => l());
}

export function setTheme(theme: Theme): void {
  apply(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* storage disabled: it lasts until the page is closed */
  }
}

// Another tab changed it
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY || e.key === null) apply(e.newValue === "dark" ? "dark" : "blue");
});

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "blue"),
  );
}
