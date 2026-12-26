import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon";
import { absoluteTime, formatUnits, relativeTime } from "../../lib/format";
import type { WithdrawHistoryItem, WithdrawStatusValue } from "../../api/types";
import { useCurrency } from "../currency/CurrencyContext";
import styles from "./cards.module.css";

const STATUS: Record<WithdrawStatusValue, { label: string; color: string }> = {
  queued: { label: "Queued", color: "var(--ink-300)" },
  processing: { label: "Processing", color: "var(--gold)" },
  done: { label: "Done", color: "var(--pos)" },
  failed: { label: "Failed", color: "var(--neg)" },
};

/** One withdrawal in a list; it opens the withdrawal's own page. */
export function WithdrawalRow({ withdrawal: w }: { withdrawal: WithdrawHistoryItem }) {
  const { money } = useCurrency();
  return (
    <li className={styles.rowItem}>
      <Link to={`/wallet/withdraw/${w.id}`} className={`${styles.row} ${styles.rowButton}`}>
        <span className={styles.dirIcon} data-dir="out" aria-hidden="true">
          <Icon name="arrowUpRight" size={16} />
        </span>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>Withdrawal</span>
          <span className={styles.rowMeta}>
            <span style={{ color: STATUS[w.status].color }}>{STATUS[w.status].label}</span>
            {w.createdAt && (
              <>
                {" · "}
                <time dateTime={w.createdAt} title={absoluteTime(w.createdAt)}>
                  {relativeTime(w.createdAt)}
                </time>
              </>
            )}
          </span>
        </span>
        <span className={styles.rowAmount}>
          <span className="mono" style={{ color: "var(--neg)" }}>
            −{formatUnits(w.sendAmount, w.decimals)} {w.currency}
          </span>
          <span className={`${styles.rowMeta} mono`}>{money(w.sendAmountUsd)}</span>
        </span>
      </Link>
    </li>
  );
}
