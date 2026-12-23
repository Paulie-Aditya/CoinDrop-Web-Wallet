import type { Transaction, TxKind } from "../../api/types";

const KIND_LABEL: Record<TxKind, string> = {
  tip: "Tip",
  airdrop: "Airdrop",
  raffle: "Raffle",
  quickdrop: "QuickDrop",
  slowdrop: "SlowDrop",
  mathtip: "MathTip",
  triviadrop: "TriviaDrop",
  swap: "Swap",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
};

export function kindLabel(tx: Transaction): string {
  return KIND_LABEL[tx.kind] ?? (tx.direction === "in" ? "Received" : "Sent");
}
