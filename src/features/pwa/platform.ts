/** iPadOS calls itself a Mac, but Macs have no touch screen. */
export const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Opened from the home screen rather than in a browser tab. */
export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Off in development, where a service worker would sit in front of Vite. */
export const hasServiceWorker = import.meta.env.PROD && "serviceWorker" in navigator;

export function setUpApp(): void {
  if (isIOS) {
    // iOS zooms the page into any small input on focus and never zooms back.
    // This stops that; iOS still lets people pinch to zoom.
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (viewport) viewport.content += ", maximum-scale=1";
  }
  if (hasServiceWorker) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err: unknown) => {
        console.warn("[coindrop] service worker not registered", err);
      });
    });
  }
}
