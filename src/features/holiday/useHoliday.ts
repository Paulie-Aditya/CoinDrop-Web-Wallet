import { useSyncExternalStore } from "react";
import { holidayOn, type Holiday } from "./calendar";

let current: Holiday | null | undefined;

// Worked out once per page load.
const snapshot = () => (current === undefined ? (current = holidayOn(new Date())) : current);
const subscribe = () => () => {};

/** Today's holiday, or null. Always null in server-rendered HTML, which can be days old. */
export function useHoliday(): Holiday | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
