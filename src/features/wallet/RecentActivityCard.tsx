import { Link } from "react-router-dom";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { toApiError } from "../../api/http";
import { SkeletonRows } from "./SkeletonRows";
import { TransactionRows } from "./TransactionRows";
import { useTransactions } from "./useTransactions";
import styles from "./cards.module.css";

/** The last few on the wallet page. Filters and export live on the Activity page. */
export function RecentActivityCard() {
  const query = useTransactions("all", null);
  const rows = query.data?.pages[0]?.transactions.slice(0, 5) ?? [];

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
        {query.isPending ? (
          <SkeletonRows count={5} />
        ) : query.isError && !query.data ? (
          <StateBlock tone="error" title="Couldn't load activity" onRetry={() => void query.refetch()}>
            {toApiError(query.error).message}
          </StateBlock>
        ) : rows.length === 0 ? (
          <StateBlock title="Nothing here yet">Once you send or receive a tip, it'll show up here.</StateBlock>
        ) : (
          <TransactionRows rows={rows} />
        )}
      </div>
    </section>
  );
}
