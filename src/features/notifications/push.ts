import { fetchPushKey, removePushSubscription, savePushSubscription } from "../../api/push";
import { hasServiceWorker, isInstalled, isIOS } from "../pwa/platform";

export type PushState =
  | "unavailable" // this browser or the backend can't: show nothing
  | "needs-install" // iOS only allows push for apps on the home screen
  | "blocked"
  | "off"
  | "on";

export interface PushStatus {
  state: PushState;
  /** whether this device gets tips too; undefined if it's off or the backend can't */
  tips?: boolean;
}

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
async function subscribe(key: string, tips?: boolean): Promise<boolean | undefined> {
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
  return savePushSubscription(subscription, tips);
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!hasServiceWorker) return { state: "unavailable" };
  if (isIOS && !isInstalled()) return { state: "needs-install" };
  const key = canPush ? await fetchPushKey() : null;
  if (!key) return { state: "unavailable" };
  if (Notification.permission === "denied") return { state: "blocked" };
  if (Notification.permission !== "granted" || !(await currentSubscription())) return { state: "off" };
  return { state: "on", tips: await subscribe(key) };
}

/** `permission` has to be asked for in the click handler itself: iOS ignores it any later. */
export async function turnPushOn(permission: Promise<NotificationPermission>): Promise<void> {
  if ((await permission) !== "granted") return;
  const key = await fetchPushKey();
  if (!key) throw new Error("Alerts aren't available right now.");
  await subscribe(key, true);
}

export async function setTipAlerts(tips: boolean): Promise<void> {
  const subscription = await currentSubscription();
  if (subscription) await savePushSubscription(subscription, tips);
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
