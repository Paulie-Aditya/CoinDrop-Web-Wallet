import { useState } from "react";
import { Icon } from "../../components/Icon";
import { absoluteTime, formatUnits, relativeTime } from "../../lib/format";
import type { Transaction } from "../../api/types";
import { useCurrency } from "../currency/CurrencyContext";
import { TransactionSheet } from "./TransactionSheet";
import { kindLabel } from "./transactionLabels";
import styles from "./cards.module.css";

function describe(tx: Transaction): string {
  if (!tx.counterparty) return kindLabel(tx);
  return `${kindLabel(tx)} ${tx.direction === "in" ? "from" : "to"} ${tx.counterparty}`;
}

const signed = (tx: Transaction) =>
  `${tx.direction === "in" ? "+" : "−"}${formatUnits(tx.amount, tx.decimals)} ${tx.symbol}`;

/** Tips, drops and sends; tapping one shows its details. */
export function TransactionRows({ rows }: { rows: Transaction[] }) {
  const { money } = useCurrency();
  const [open, setOpen] = useState<Transaction | null>(null);

  return (
    <>
      <ul className={styles.rows}>
        {rows.map((tx) => {
          const incoming = tx.direction === "in";
          return (
            <li key={tx.id} className={styles.rowItem}>
              <button type="button" className={`${styles.row} ${styles.rowButton}`} onClick={() => setOpen(tx)}>
                <span className={styles.dirIcon} data-dir={tx.direction} aria-hidden="true">
                  <Icon name={incoming ? "arrowDownLeft" : "arrowUpRight"} size={16} />
                </span>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{describe(tx)}</span>
                  <time className={styles.rowMeta} dateTime={tx.timestamp} title={absoluteTime(tx.timestamp)}>
                    {relativeTime(tx.timestamp)}
                  </time>
                </span>
                <span className={styles.rowAmount}>
                  <span className="mono" style={{ color: incoming ? "var(--pos)" : "var(--neg)" }}>
                    {signed(tx)}
                  </span>
                  <span className={`${styles.rowMeta} mono`}>{money(tx.usdValue)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && (
        <TransactionSheet
          onClose={() => setOpen(null)}
          tx={{
            title: describe(open),
            amount: signed(open),
            incoming: open.direction === "in",
            value: money(open.usdValue),
            timestamp: open.timestamp,
            facts: [{ label: "Reference", value: open.id, copy: true }],
          }}
        />
      )}
    </>
  );
}
