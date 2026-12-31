import type { QueryClient } from "@tanstack/react-query";
import type { BalancesResponse, SessionUser } from "../api/types";

/** Who was signed in and what they held, for showing the wallet before the backend answers.
 *  Nothing else is kept: no addresses, no history. */
interface LastVisit {
  user: SessionUser;
  balances: BalancesResponse;
  savedAt: number;
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "coindrop.lastVisit.v1";
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const SESSION = ["session"];
const BALANCES = ["wallet", "balances"];

export function forgetLastVisit(store: Store): void {
  try {
    store.removeItem(KEY);
  } catch {
    /* storage blocked: nothing was kept either */
  }
}

/** Puts the last visit on the screen. Dated 0, so both are asked for again at once, and
 *  `dataUpdatedAt === 0` says what's shown is from last time. */
export function restoreLastVisit(client: QueryClient, store: Store, now = Date.now()): void {
  try {
    const last = JSON.parse(store.getItem(KEY) ?? "null") as LastVisit | null;
    if (!last) return;
    if (!last.user?.id || !Array.isArray(last.balances?.balances) || !(now - last.savedAt < MAX_AGE_MS)) {
      forgetLastVisit(store);
      return;
    }
    client.setQueryData(SESSION, last.user, { updatedAt: 0 });
    client.setQueryData(BALANCES, last.balances, { updatedAt: 0 });
  } catch {
    forgetLastVisit(store);
  }
}

/** Keeps the last visit up to date, and never shows one person's to another. */
export function keepLastVisit(client: QueryClient, store: Store, isSignedOut: (error: unknown) => boolean): void {
  let userId = client.getQueryData<SessionUser>(SESSION)?.id;

  client.getQueryCache().subscribe((event) => {
    if (event.type !== "updated") return;
    const [area, what] = event.query.queryKey;
    const isSession = area === "session";
    if (!isSession && !(area === "wallet" && what === "balances")) return;

    if (event.action.type === "error") {
      if (isSession && isSignedOut(event.action.error)) forgetLastVisit(store);
      return;
    }
    if (event.action.type !== "success") return;

    const session = client.getQueryState<SessionUser>(SESSION);
    if (!session?.data || !session.dataUpdatedAt) return; // not confirmed by the backend yet

    const changed = userId !== undefined && userId !== session.data.id;
    userId = session.data.id;
    if (changed) {
      // Someone else signed in, perhaps in another tab: drop everything of the first person.
      forgetLastVisit(store);
      void client.resetQueries({ predicate: (q) => q.queryKey[0] === "wallet" || q.queryKey[0] === "notifications" });
      return;
    }

    const balances = client.getQueryState<BalancesResponse>(BALANCES);
    if (!balances?.data || !balances.dataUpdatedAt) return;
    const visit: LastVisit = { user: session.data, balances: balances.data, savedAt: Date.now() };
    try {
      store.setItem(KEY, JSON.stringify(visit));
    } catch {
      /* storage full or blocked: the next visit starts empty */
    }
  });
}
