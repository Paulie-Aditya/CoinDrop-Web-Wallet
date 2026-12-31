import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** The colours for each are in index.css; index.html applies a saved one before the page is drawn. */
export type Theme = "blue" | "dark";

const STORAGE_KEY = "coindrop.theme";
const PAGE_COLOR: Record<Theme, string> = { blue: "#1c398e", dark: "#090c16" };
const REVEAL_MS = 620;
const listeners = new Set<() => void>();
const root = document.documentElement;

const current = (): Theme => (root.dataset.theme === "dark" ? "dark" : "blue");

function apply(theme: Theme): void {
  if (theme === "dark") root.dataset.theme = "dark";
  else delete root.dataset.theme;
  // The browser's own bar, and the status bar of the installed app
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", PAGE_COLOR[theme]);
  listeners.forEach((l) => l());
}

/** Two circle() clips around the middle of `from`: closed, and just covering the page. In
 *  percentages, as Chrome misplaces pixels on displays scaled to 125% or 150%. */
function circles(from: Element): [string, string] {
  const { innerWidth: w, innerHeight: h } = window;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const at = `at ${(x / w) * 100}% ${(y / h) * 100}%`;
  // A circle's percentage is of the page's diagonal / √2
  return [`circle(0% ${at})`, `circle(${(radius / (Math.hypot(w, h) / Math.SQRT2)) * 100}% ${at})`];
}

/** Changes the theme, which opens as a circle from `from` where the browser can. */
export function setTheme(theme: Theme, from: Element): void {
  if (theme === current() || root.dataset.themeSwitching !== undefined) return;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* storage disabled: it lasts until the page is closed */
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) return apply(theme);

  const clipPath = circles(from);
  root.dataset.themeSwitching = "";
  const transition = document.startViewTransition(() => flushSync(() => apply(theme)));
  transition.ready
    .then(() => {
      root.animate(
        { clipPath },
        {
          duration: REVEAL_MS,
          easing: "cubic-bezier(0.65, 0, 0.2, 1)",
          fill: "forwards",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {}); // skipped, e.g. the tab was hidden: the theme has changed all the same
  void transition.finished.finally(() => delete root.dataset.themeSwitching).catch(() => {});
}

// Another tab changed it
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY || e.key === null) apply(e.newValue === "dark" ? "dark" : "blue");
});

export function useTheme(): Theme {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, current);
}
