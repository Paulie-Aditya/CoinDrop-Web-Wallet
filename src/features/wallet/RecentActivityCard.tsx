import { Link } from "react-router-dom";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { toApiError } from "../../api/http";
import { latestActivity } from "./activity";
import { SkeletonRows } from "./SkeletonRows";
import { TransactionRow } from "./TransactionRows";
import { useWithdrawHistory } from "./useHistory";
import { useTransactions } from "./useTransactions";
import { WithdrawalRow } from "./WithdrawalRow";
import styles from "./cards.module.css";

/** The last few on the wallet page. Filters and export live on the Activity page. */
export function RecentActivityCard() {
  const transactions = useTransactions("all", null);
  const withdrawals = useWithdrawHistory(null);
  const rows = latestActivity(
    transactions.data?.pages[0]?.transactions ?? [],
    withdrawals.data?.pages[0]?.withdrawals ?? [],
    5,
  );
  // One list missing would look like nothing happened, so say so rather than show the other alone.
  const failed = [transactions, withdrawals].filter((q) => q.isError && !q.data);

  return (
    <section className={styles.card}>
      <header className={styles.head} style={{ alignItems: "center" }}>
        <p className="eyebrow">Recent activity</p>
        <Link to="/wallet/history" className="btn btn--ghost btn--sm">
          See all
          <Icon name="arrowRight" size={14} />
        </Link>
      </header>
      <div className={styles.body}>
        {transactions.isPending || withdrawals.isPending ? (
          <SkeletonRows count={5} />
        ) : failed.length > 0 ? (
          <StateBlock tone="error" title="Couldn't load activity" onRetry={() => failed.forEach((q) => void q.refetch())}>
            {toApiError(failed[0].error).message}
          </StateBlock>
        ) : rows.length === 0 ? (
          <StateBlock title="Nothing here yet">Tips, sends and withdrawals show up here.</StateBlock>
        ) : (
          <ul className={styles.rows}>
            {rows.map((row) =>
              row.type === "withdrawal" ? (
                <WithdrawalRow key={row.id} withdrawal={row.item} />
              ) : (
                <TransactionRow key={row.id} tx={row.item} />
              ),
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
