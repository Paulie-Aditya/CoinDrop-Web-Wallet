import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { Button } from "../../components/Button";
import { formatUnits } from "../../lib/format";
import { downloadCsv } from "../../lib/exportCsv";
import { fetchAll } from "../../lib/fetchAll";
import { toApiError, withRateLimitRetry } from "../../api/http";
import { fetchTransactions } from "../../api/wallet";
import type { Transaction, TxFilter } from "../../api/types";
import { SkeletonRows } from "./SkeletonRows";
import { TransactionRows } from "./TransactionRows";
import { kindLabel } from "./transactionLabels";
import { useBalances } from "./useBalances";
import { useTransactions } from "./useTransactions";
import styles from "./cards.module.css";

const FILTERS: { id: TxFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "received", label: "Received" },
  { id: "sent", label: "Sent" },
];

const EMPTY_COPY: Record<TxFilter, string> = {
  all: "Once you send or receive a tip, it'll show up here.",
  received: "No incoming tips or drops yet.",
  sent: "You haven't sent anything yet.",
};

/** the most the backend returns at once */
const MAX_PAGE = 100;
const SCREENFUL = 25;

const timeOf = (tx: Transaction) => new Date(tx.timestamp).getTime();

export function ActivityCard() {
  const [filter, setFilter] = useState<TxFilter>("all");
  const [currency, setCurrency] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const balances = useBalances();
  const currencyOptions = (balances.data?.balances ?? [])
    .filter((b) => /[1-9]/.test(b.amount))
    .map((b) => b.symbol);

  const hasDateFilter = !!dateFrom || !!dateTo;
  const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : -Infinity;
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : Infinity;
  const inRange = (tx: Transaction) => timeOf(tx) >= fromMs && timeOf(tx) <= toMs;

  const query = useTransactions(filter, currency, hasDateFilter ? MAX_PAGE : undefined);
  const loaded = query.data?.pages.flatMap((p) => p.transactions) ?? [];
  const rows = loaded.filter(inRange);

  // The backend can't filter by date, so keep reading back until there's a screenful from
  // the range or it has been passed. Rows come newest first.
  const pastRange = loaded.length > 0 && timeOf(loaded[loaded.length - 1]) < fromMs;
  const hasMore = query.hasNextPage && !pastRange;
  const old = query.isPlaceholderData; // rows of the filter before this one
  const searching = !old && hasDateFilter && rows.length < SCREENFUL && hasMore && !query.isError;
  const { fetchNextPage, isFetchingNextPage } = query;
  useEffect(() => {
    if (searching && !isFetchingNextPage) void fetchNextPage();
  }, [searching, isFetchingNextPage, fetchNextPage]);

  const [exported, setExported] = useState(0);
  const exporting = useMutation({
    mutationFn: async () => {
      setExported(0);
      const all = await fetchAll(
        async (cursor) => {
          const page = await withRateLimitRetry(() => fetchTransactions({ filter, currency, cursor, limit: MAX_PAGE }));
          return { rows: page.transactions, nextCursor: page.nextCursor };
        },
        { isPast: (tx) => timeOf(tx) < fromMs, onProgress: setExported },
      );
      downloadCsv(
        `coindrop-activity-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Date", "Type", "Counterparty", "Symbol", "Amount", "USD value", "Direction"],
        all
          .filter(inRange)
          .map((tx) => [
            tx.timestamp,
            kindLabel(tx),
            tx.counterparty ?? "",
            tx.symbol,
            formatUnits(tx.amount, tx.decimals),
            tx.usdValue ?? "",
            tx.direction,
          ]),
      );
    },
  });

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <div className={styles.filters}>
          <div className={styles.segmented} role="group" aria-label="Filter activity">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                className={styles.segment}
                data-active={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          {currencyOptions.length > 0 ? (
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
          ) : null}
          <div className={styles.dateRange}>
            <input
              type="date"
              className={styles.dateInput}
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              data-empty={dateFrom ? undefined : "From"}
            />
            <span className={styles.rowMeta}>to</span>
            <input
              type="date"
              className={styles.dateInput}
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              data-empty={dateTo ? undefined : "To"}
            />
            {hasDateFilter && (
              <button
                type="button"
                className={styles.dateClear}
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                aria-label="Clear date filter"
              >
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => exporting.mutate()}
            disabled={exporting.isPending || rows.length === 0}
          >
            <Icon name="download" size={14} />
            {exporting.isPending ? `Reading ${exported}…` : "Export all to CSV"}
          </button>
          {exporting.isError && (
            <p className={styles.exportError} role="alert">
              Couldn't export, and nothing was saved. {toApiError(exporting.error).message}
            </p>
          )}
        </div>
      </header>

      <div className={styles.body} data-old={old || undefined} aria-busy={old}>
        {query.isPending || ((searching || old) && rows.length === 0) ? (
          <SkeletonRows count={6} />
        ) : query.isError && rows.length === 0 ? (
          <StateBlock tone="error" title="Couldn't load activity" onRetry={() => void query.refetch()}>
            {toApiError(query.error).message}
          </StateBlock>
        ) : rows.length === 0 ? (
          <StateBlock title={hasDateFilter ? "Nothing on these dates" : "Nothing here yet"}>
            {hasDateFilter ? "Try a wider range." : EMPTY_COPY[filter]}
          </StateBlock>
        ) : (
          <>
            <TransactionRows rows={rows} />
            {hasMore ? (
              <div className={styles.more}>
                <Button size="sm" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage || old}>
                  {isFetchingNextPage ? "Loading…" : "Load more"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
