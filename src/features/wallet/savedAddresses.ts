import type { SavedAddress } from "../../api/types";

/** The ones a coin can be withdrawn to: an address is only good on its own network. */
export function onNetwork(saved: SavedAddress[], chainId: number | null | undefined): SavedAddress[] {
  return chainId == null ? [] : saved.filter((s) => s.chainId === chainId);
}

/** The saved address this is, if it's one. The memo counts: at an exchange, the same
 *  address with another memo is somebody else's account. */
export function findSaved(
  saved: SavedAddress[],
  chainId: number | null | undefined,
  address: string,
  memo: string | null | undefined,
): SavedAddress | undefined {
  return onNetwork(saved, chainId).find((s) => s.address === address.trim() && (s.memo ?? "") === (memo ?? "").trim());
}
