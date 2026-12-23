import { toUnits } from "../../lib/format";
import type { Balance } from "../../api/types";

/** Whether the typed amount is more than the balance. */
export function exceedsBalance(amount: string, coin: Balance | undefined): boolean {
  const units = coin ? toUnits(amount, coin.decimals) : null;
  return units !== null && BigInt(units) > BigInt(coin!.amount);
}
