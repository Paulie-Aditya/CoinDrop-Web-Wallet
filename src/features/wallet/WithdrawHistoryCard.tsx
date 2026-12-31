import { useState } from "react";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { Button } from "../../components/Button";
import { toApiError } from "../../api/http";
import { SkeletonRows } from "./SkeletonRows";
import { useBalances } from "./useBalances";
import { useWithdrawHistory } from "./useHistory";
import { WithdrawalRow } from "./WithdrawalRow";
import styles from "./cards.module.css";

export function WithdrawHistoryCard() {
  const [currency, setCurrency] = useState<string | null>(null);

  const balances = useBalances();
  const currencyOptions = [...new Set((balances.data?.balances ?? []).map((b) => b.symbol))].sort();

  const query = useWithdrawHistory(currency);
  const rows = query.data?.pages.flatMap((p) => p.withdrawals) ?? [];

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <p className="eyebrow">Withdrawal history</p>
        <div className={styles.filters}>
          {currencyOptions.length > 0 && (
            <div className={styles.selectWrap}>
              <select
                className={styles.select}
                value={currency ?? ""}
                onChange={(e) => setCurrency(e.target.value || null)}
                aria-label="Filter by coin"
              >
                <option value="">All coins</option>
                {currencyOptions.map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}
                  </option>
                ))}
              </select>
              <Icon name="chevronDown" size={14} className={styles.selectChevron} />
            </div>
          )}
        </div>
      </header>

      <div className={styles.body} data-old={query.isPlaceholderData || undefined} aria-busy={query.isPlaceholderData}>
        {query.isPending || (query.isPlaceholderData && rows.length === 0) ? (
          <SkeletonRows count={4} />
        ) : query.isError ? (
          <StateBlock
            tone="error"
            title="Couldn't load withdrawal history"
            onRetry={() => void query.refetch()}
          >
            {toApiError(query.error).message}
          </StateBlock>
        ) : rows.length === 0 ? (
          <StateBlock title="No withdrawals yet">
            Withdrawals you make show up here, from any platform.
          </StateBlock>
        ) : (
          <>
            <ul className={styles.rows}>
              {rows.map((w) => (
                <WithdrawalRow key={w.id} withdrawal={w} />
              ))}
            </ul>

            {query.hasNextPage ? (
              <div className={styles.more}>
                <Button
                  size="sm"
                  onClick={() => void query.fetchNextPage()}
                  disabled={query.isFetchingNextPage || query.isPlaceholderData}
                >
                  {query.isFetchingNextPage ? "Loading…" : "Load more"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
