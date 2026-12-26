import type { Transaction, WithdrawHistoryItem } from "../../api/types";

export type Activity =
  | { type: "transaction"; id: string; at: string; item: Transaction }
  | { type: "withdrawal"; id: string; at: string; item: WithdrawHistoryItem };

/** Tips, drops, sends and withdrawals in one list, newest first. Both lists have to
 *  come in newest first and at least `count` long, or cut short only by their end. */
export function latestActivity(transactions: Transaction[], withdrawals: WithdrawHistoryItem[], count: number): Activity[] {
  const all: Activity[] = [
    ...transactions.map((t) => ({ type: "transaction" as const, id: t.id, at: t.timestamp, item: t })),
    ...withdrawals.flatMap((w) =>
      w.createdAt ? [{ type: "withdrawal" as const, id: `withdrawal_${w.id}`, at: w.createdAt, item: w }] : [],
    ),
  ];
  return all.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, count);
}
