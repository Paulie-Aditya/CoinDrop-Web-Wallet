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

/** A tip, drop or send in a list; tapping it shows its details. */
export function TransactionRow({ tx }: { tx: Transaction }) {
  const { money } = useCurrency();
  const [open, setOpen] = useState(false);
  const incoming = tx.direction === "in";

  return (
    <li className={styles.rowItem}>
      <button type="button" className={`${styles.row} ${styles.rowButton}`} onClick={() => setOpen(true)}>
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
      {open && (
        <TransactionSheet
          onClose={() => setOpen(false)}
          tx={{
            title: describe(tx),
            amount: signed(tx),
            incoming,
            value: money(tx.usdValue),
            timestamp: tx.timestamp,
            facts: [{ label: "Reference", value: tx.id, copy: true }],
          }}
        />
      )}
    </li>
  );
}

export function TransactionRows({ rows }: { rows: Transaction[] }) {
  return (
    <ul className={styles.rows}>
      {rows.map((tx) => (
        <TransactionRow key={tx.id} tx={tx} />
      ))}
    </ul>
  );
}
