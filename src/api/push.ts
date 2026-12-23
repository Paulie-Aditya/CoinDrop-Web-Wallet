import { http } from "./http";

/** The key to subscribe with, or null while the backend has push turned off. */
export async function fetchPushKey(): Promise<string | null> {
  const { data } = await http.get<{ publicKey: string | null }>("/wallet/notifications/push");
  return data.publicKey;
}

export async function savePushSubscription(subscription: PushSubscription): Promise<void> {
  await http.post("/wallet/notifications/push", subscription.toJSON());
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await http.delete("/wallet/notifications/push", { data: { endpoint } });
}
