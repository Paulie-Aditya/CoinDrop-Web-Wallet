import { useEffect } from "react";
import { queryClient } from "../../lib/queryClient";

const STALE_AFTER_MS = 15_000;
const REFRESH = [
  ["wallet", "balances"],
  ["wallet", "transactions"],
  ["wallet", "deposits"],
  ["wallet", "withdrawals"],
  ["notifications"],
];

/** An installed app stays open in the background for days. Coming back to it
 *  should show current balances, not the ones from when it was last used. */
export function useAppResume(): void {
  useEffect(() => {
    let hiddenAt: number | null = null;
    function onChange() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt > STALE_AFTER_MS) {
        for (const queryKey of REFRESH) void queryClient.invalidateQueries({ queryKey });
      }
      hiddenAt = null;
    }
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
}
