import { lazy, type ComponentType } from "react";

// Where visits start. In the first file, or opening the wallet would take one more trip.
export { AuthCallback } from "../pages/AuthCallback";
export { Login } from "../pages/Login";
export { Wallet } from "../pages/Wallet";

const RELOADED = "coindrop.reloadedAt";

/** Loads the site again, with fresh copies of the page files this one asked for: Safari
 *  remembers a file that failed, and wouldn't ask for it again even after a reload. */
export async function startOver(): Promise<void> {
  const files = document.querySelectorAll<HTMLLinkElement>('link[rel$="preload"][href*="/assets/"]');
  await Promise.allSettled([...files].map((file) => fetch(file.href, { cache: "reload", signal: AbortSignal.timeout(8000) })));
  window.location.reload();
}

/** A page's file can be gone: a new version was published while this tab was open. Loading
 *  the site again gets the new one. At most once a minute, so a real failure still shows. */
async function orReload<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (err) {
    let last = Date.now();
    try {
      last = Number(sessionStorage.getItem(RELOADED));
      sessionStorage.setItem(RELOADED, String(Date.now()));
    } catch {
      /* storage blocked: can't tell, so show the error */
    }
    if (!navigator.onLine || Date.now() - last < 60_000) throw err;
    void startOver();
    return new Promise(() => {});
  }
}

const files: [path: RegExp, load: () => Promise<unknown>][] = [];

function page<K extends string>(path: RegExp, load: () => Promise<Record<K, ComponentType>>, name: K) {
  files.push([path, load]);
  return lazy(() => orReload(load).then((m) => ({ default: m[name] })));
}

export const Landing = page(/^\/$/, () => import("../pages/Landing"), "Landing");
export const History = page(/^\/wallet\/history$/, () => import("../pages/History"), "History");
export const Send = page(/^\/wallet\/send$/, () => import("../pages/Send"), "Send");
export const Swap = page(/^\/wallet\/swap$/, () => import("../pages/Swap"), "Swap");
export const Deposit = page(/^\/wallet\/deposit$/, () => import("../pages/Deposit"), "Deposit");
export const Withdraw = page(/^\/wallet\/withdraw$/, () => import("../pages/Withdraw"), "Withdraw");
export const WithdrawStatus = page(/^\/wallet\/withdraw\/./, () => import("../pages/WithdrawStatus"), "WithdrawStatus");
export const Profile = page(/^\/wallet\/profile$/, () => import("../pages/Profile"), "Profile");
export const BulkSend = page(/^\/wallet\/send\/bulk$/, () => import("../pages/BulkSend"), "BulkSend");
export const Overlay = page(/^\/overlay$/, () => import("../pages/Overlay"), "Overlay");
export const TipPage = page(/^\/tip\//, () => import("../pages/TipPage"), "TipPage");
export const NotFound = page(/^$/, () => import("../pages/NotFound"), "NotFound");

const trimmed = (path: string) => path.replace(/(.)\/+$/, "$1");

/** Gets a page's file ahead of time. A failure is left for when it's opened. */
export function loadPage(path: string): void {
  void files.find(([p]) => p.test(trimmed(path)))?.[1]().catch(() => {});
}

/** The wallet's other pages, once the first one is up. */
export function loadWalletPages(): void {
  for (const path of ["history", "send", "swap", "deposit", "withdraw", "withdraw/1", "profile"]) loadPage(`/wallet/${path}`);
}
