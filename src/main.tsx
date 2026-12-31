import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { queryClient } from "./lib/queryClient";
import { CurrencyProvider } from "./features/currency/CurrencyProvider";
import { App } from "./app/App";
import { loadPage, loadWalletPages } from "./app/pages";
import { warmLinks } from "./app/warmLinks";
import { isUnauthenticated } from "./api/http";
import { keepLastVisit, restoreLastVisit } from "./lib/lastVisit";
import { setUpApp } from "./features/pwa/platform";
import "./features/pwa/install";
import { OverlayLive } from "./pages/OverlayLive";
import "./styles";

// The page inside OBS: transparent, and without the session, rates or analytics.
const isOverlay = window.location.pathname.replace(/\/$/, "") === "/overlay/live";
if (isOverlay) document.documentElement.classList.add("overlay-live");
else {
  setUpApp();
  const { pathname } = window.location;
  loadPage(pathname);
  const inWallet = pathname.startsWith("/wallet");
  // `localStorage` itself throws when storage is blocked; the wallet then just starts empty.
  try {
    if (inWallet) restoreLastVisit(queryClient, localStorage);
    keepLastVisit(queryClient, localStorage, isUnauthenticated);
  } catch {
    /* no storage */
  }
  warmLinks();
  if (inWallet) window.addEventListener("load", () => window.setTimeout(loadWalletPages, 1500));
}

createRoot(document.getElementById("root")!).render(
  isOverlay ? <OverlayLive /> : <StrictMode>
    <QueryClientProvider client={queryClient}>
      <CurrencyProvider>
        <App />
      </CurrencyProvider>
      <Analytics />
    </QueryClientProvider>
  </StrictMode>,
);
