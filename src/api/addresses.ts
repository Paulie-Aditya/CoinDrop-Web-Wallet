import { http } from "./http";
import type { SavedAddress } from "./types";

export async function fetchSavedAddresses(): Promise<SavedAddress[]> {
  const { data } = await http.get<{ addresses: SavedAddress[] }>("/wallet/addresses");
  return data.addresses;
}

/** The backend copies the address, memo and network from the withdrawal itself. */
export async function saveAddress(input: { withdrawalId: string; label: string }): Promise<SavedAddress> {
  const { data } = await http.post<SavedAddress>("/wallet/addresses", input);
  return data;
}

export async function deleteSavedAddress(id: number): Promise<void> {
  await http.delete(`/wallet/addresses/${id}`);
}
