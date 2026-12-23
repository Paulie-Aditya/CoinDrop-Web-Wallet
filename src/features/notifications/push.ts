import { fetchPushKey, removePushSubscription, savePushSubscription } from "../../api/push";
import { hasServiceWorker, isInstalled, isIOS } from "../pwa/platform";

export type PushStatus =
  | "unavailable" // this browser or the backend can't: show nothing
  | "needs-install" // iOS only allows push for apps on the home screen
  | "blocked"
  | "off"
  | "on";

const canPush = hasServiceWorker && "PushManager" in window && "Notification" in window;

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!canPush) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

function toBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function usesKey(subscription: PushSubscription, key: string): boolean {
  const current = subscription.options.applicationServerKey;
  // Some browsers don't report the key; assume it's still ours.
  if (!current) return true;
  const a = new Uint8Array(current);
  const b = toBytes(key);
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

/** Browsers that can't reach their push service leave subscribe() hanging. */
function orTimeOut<T>(work: Promise<T>): Promise<T> {
  return Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Timed out")), 15_000)),
  ]);
}

/** Subscribes this device (or reuses its subscription) and tells the backend whose it is. */
async function subscribe(key: string): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !usesKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await orTimeOut(
    registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(key),
    }),
  );
  await savePushSubscription(subscription);
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!hasServiceWorker) return "unavailable";
  if (isIOS && !isInstalled()) return "needs-install";
  if (!canPush || !(await fetchPushKey())) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && (await currentSubscription()) ? "on" : "off";
}

/** `permission` has to be asked for in the click handler itself: iOS ignores it any later. */
export async function turnPushOn(permission: Promise<NotificationPermission>): Promise<void> {
  if ((await permission) !== "granted") return;
  const key = await fetchPushKey();
  if (!key) throw new Error("Deposit alerts aren't available right now.");
  await subscribe(key);
}

export async function turnPushOff(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  // The device first: once that's done nothing can arrive, whatever the backend says.
  await subscription.unsubscribe();
  await removePushSubscription(subscription.endpoint).catch(() => {
    /* the push service reports it gone on the next alert, and the backend drops it */
  });
}

/** On opening the wallet: an already subscribed device follows whoever is
 *  signed in now, and moves over if the backend's key changed. */
export async function syncPush(): Promise<void> {
  if (!canPush || Notification.permission !== "granted" || !(await currentSubscription())) return;
  const key = await fetchPushKey();
  if (key) await subscribe(key);
}
