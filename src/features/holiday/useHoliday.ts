import { useSyncExternalStore } from "react";
import { holidayFromUrl, type Holiday } from "./calendar";

let current: Holiday | null | undefined;

// Worked out once per page load, so a preview survives moving between pages.
const snapshot = () => (current ??= holidayFromUrl(window.location.search, new Date()) ?? null);
const subscribe = () => () => {};

/** Today's holiday, or null. Always null in server-rendered HTML, which can be days old. */
export function useHoliday(): Holiday | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
