import { http } from "./http";

/** The key to subscribe with, or null while the backend has push turned off. */
export async function fetchPushKey(): Promise<string | null> {
  const { data } = await http.get<{ publicKey: string | null }>("/wallet/notifications/push");
  return data.publicKey;
}

/** Without `tips` the device keeps its choice. Returns whether it gets tip alerts;
 *  undefined from a backend that doesn't have them yet. */
export async function savePushSubscription(subscription: PushSubscription, tips?: boolean): Promise<boolean | undefined> {
  const { data } = await http.post<{ tips?: boolean }>("/wallet/notifications/push", { ...subscription.toJSON(), tips });
  return data.tips;
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await http.delete("/wallet/notifications/push", { data: { endpoint } });
}
