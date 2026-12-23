import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { queryClient } from "./lib/queryClient";
import { CurrencyProvider } from "./features/currency/CurrencyProvider";
import { App } from "./app/App";
import { setUpApp } from "./features/pwa/platform";
import "./features/pwa/install";
import { OverlayLive } from "./pages/OverlayLive";
import "./index.css";

// The page inside OBS: transparent, and without the session, rates or analytics.
const isOverlay = window.location.pathname.replace(/\/$/, "") === "/overlay/live";
if (isOverlay) document.documentElement.classList.add("overlay-live");
else setUpApp();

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
