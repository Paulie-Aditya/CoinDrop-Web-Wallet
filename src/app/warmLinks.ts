import { queryClient } from "../lib/queryClient";
import { addressesQuery } from "../features/wallet/useSavedAddresses";
import { balancesQuery, currenciesQuery } from "../features/wallet/useBalances";
import { transactionsQuery } from "../features/wallet/useTransactions";
import { swapAssetsQuery } from "../features/wallet/useSwap";
import { usernameQuery } from "../features/profile/useUsername";
import { loadPage } from "./pages";

/** What each page asks for first. Only things that are safe to read at any time. */
function loadData(path: string): void {
  const get = queryClient;
  if (path.startsWith("/wallet")) void get.prefetchQuery(balancesQuery);
  if (path === "/wallet/history") void get.prefetchInfiniteQuery(transactionsQuery("all", null));
  if (path === "/wallet/swap") void get.prefetchQuery(swapAssetsQuery);
  if (path === "/wallet/deposit") void get.prefetchQuery(currenciesQuery);
  if (path === "/wallet/withdraw") void get.prefetchQuery(addressesQuery);
  if (path === "/wallet/profile") void get.prefetchQuery(usernameQuery);
}

const RESTING_MS = 80;

/** Starts on a page when the mouse rests on its link, or a finger or the keyboard gets to it. */
export function warmLinks(): void {
  let over: Element | null = null;
  let timer = 0;

  function warm(link: HTMLAnchorElement) {
    if (link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
    loadPage(link.pathname);
    loadData(link.pathname);
  }
  const linkAt = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null);

  document.addEventListener("pointerover", (e) => {
    const link = linkAt(e);
    if (link === over) return;
    over = link;
    window.clearTimeout(timer);
    if (link && e.pointerType === "mouse") timer = window.setTimeout(() => warm(link), RESTING_MS);
  });
  for (const event of ["pointerdown", "focusin"]) {
    document.addEventListener(event, (e) => {
      const link = linkAt(e);
      if (link) warm(link);
    }, { passive: true });
  }
}
