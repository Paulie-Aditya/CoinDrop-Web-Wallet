import { useState } from "react";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { Button } from "../../components/Button";
import { absoluteTime, formatUnits, relativeTime } from "../../lib/format";
import { toApiError } from "../../api/http";
import { useCurrency } from "../currency/CurrencyContext";
import type { WalletNotification } from "../../api/types";
import { TransactionSheet } from "./TransactionSheet";
import { SkeletonRows } from "./SkeletonRows";
import { useBalances } from "./useBalances";
import { useDepositHistory } from "./useHistory";
import styles from "./cards.module.css";

export function DepositHistoryCard() {
  const [currency, setCurrency] = useState<string | null>(null);
  const [open, setOpen] = useState<WalletNotification | null>(null);

  const balances = useBalances();
  const currencyOptions = [...new Set((balances.data?.balances ?? []).map((b) => b.symbol))].sort();
  const { money } = useCurrency();

  const query = useDepositHistory(currency);
  const rows = query.data?.pages.flatMap((p) => p.deposits) ?? [];

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <div>
          <p className="eyebrow">Deposit history</p>
        </div>
        {currencyOptions.length > 0 && (
          <div className={styles.filters}>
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
          </div>
        )}
      </header>

      <div className={styles.body} data-old={query.isPlaceholderData || undefined} aria-busy={query.isPlaceholderData}>
        {query.isPending || (query.isPlaceholderData && rows.length === 0) ? (
          <SkeletonRows count={4} />
        ) : query.isError ? (
          <StateBlock
            tone="error"
            title="Couldn't load deposit history"
            onRetry={() => void query.refetch()}
          >
            {toApiError(query.error).message}
          </StateBlock>
        ) : rows.length === 0 ? (
          <StateBlock title="No deposits yet">
            Send crypto to one of your CoinDrop addresses and it'll show up here.
          </StateBlock>
        ) : (
          <>
            <ul className={styles.rows}>
              {rows.map((d) => (
                <li key={d.id} className={styles.rowItem}>
                  <button type="button" className={`${styles.row} ${styles.rowButton}`} onClick={() => setOpen(d)}>
                    <span className={styles.dirIcon} data-dir="in" aria-hidden="true">
                      <Icon name="arrowDownLeft" size={16} />
                    </span>
                    <span className={styles.rowMain}>
                      <span className={styles.rowTitle}>
                        Deposit{d.chainName ? ` — ${d.chainName}` : ""}
                      </span>
                      <time
                        className={styles.rowMeta}
                        dateTime={d.createdAt}
                        title={absoluteTime(d.createdAt)}
                      >
                        {relativeTime(d.createdAt)}
                      </time>
                    </span>
                    <span className={styles.rowAmount}>
                      <span className="mono" style={{ color: "var(--pos)" }}>
                        +{formatUnits(d.amount, d.decimals)} {d.symbol}
                      </span>
                      <span className={`${styles.rowMeta} mono`}>{money(d.usdValue)}</span>
                    </span>
                  </button>
                </li>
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
      {open && (
        <TransactionSheet
          onClose={() => setOpen(null)}
          tx={{
            title: "Deposit",
            amount: `+${formatUnits(open.amount, open.decimals)} ${open.symbol}`,
            incoming: true,
            value: money(open.usdValue),
            timestamp: open.createdAt,
            facts: [
              ...(open.chainName ? [{ label: "Network", value: open.chainName }] : []),
              ...(open.txHash ? [{ label: "Transaction", value: open.txHash, copy: true }] : []),
            ],
          }}
        />
      )}
    </section>
  );
}
