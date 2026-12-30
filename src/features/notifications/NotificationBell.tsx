import { useEffect, useRef, useState } from "react";
import { CoinChip } from "../../components/CoinChip";
import { Icon } from "../../components/Icon";
import { CoinLoader } from "../../components/CoinLoader";
import { StateBlock } from "../../components/StateBlock";
import { toApiError } from "../../api/http";
import { absoluteTime, formatUnits, relativeTime } from "../../lib/format";
import { useCurrency } from "../currency/CurrencyContext";
import {
  useMarkAllNotificationsSeen,
  useMarkNotificationSeen,
  useNotificationsList,
  useUnseenCount,
} from "./useNotifications";
import { PushToggle } from "./PushToggle";
import styles from "./NotificationBell.module.css";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const unseenCount = useUnseenCount();
  const query = useNotificationsList(open);
  const markSeen = useMarkNotificationSeen();
  const markAllSeen = useMarkAllNotificationsSeen();
  const { money } = useCurrency();

  const badgeCount = unseenCount.data ?? 0;
  const rows = query.data?.pages.flatMap((p) => p.notifications) ?? [];
  const hasUnseen = badgeCount > 0 || rows.some((n) => !n.seen);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.wrap} ref={wrapRef} data-coachmark="notifications">
      <button
        type="button"
        className="btn btn--ghost btn--sm"
        onClick={() => setOpen((v) => !v)}
        aria-label={badgeCount > 0 ? `${badgeCount} unread notifications` : "Notifications"}
        aria-expanded={open}
      >
        <span className={styles.bellWrap}>
          <Icon name="bell" size={17} />
          {badgeCount > 0 && (
            <span className={styles.badge}>{badgeCount > 9 ? "9+" : badgeCount}</span>
          )}
        </span>
      </button>

      {open && (
        <div className={styles.panel} role="menu">
          <div className={styles.panelHead}>
            <p className="eyebrow">Notifications</p>
            {hasUnseen && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => markAllSeen.mutate()}
                disabled={markAllSeen.isPending}
              >
                <Icon name="check" size={14} />
                {markAllSeen.isPending ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>

          <div className={styles.panelBody}>
            {query.isPending ? (
              <CoinLoader label="Loading" size={30} />
            ) : query.isError ? (
              <StateBlock
                tone="error"
                title="Couldn't load notifications"
                onRetry={() => void query.refetch()}
              >
                {toApiError(query.error).message}
              </StateBlock>
            ) : rows.length === 0 ? (
              <StateBlock title="Nothing yet">
                Deposits will show up here as they land.
              </StateBlock>
            ) : (
              <>
                <ul className={styles.rows}>
                  {rows.map((n) => {
                    const exact = `${formatUnits(n.amount, n.decimals)} ${n.symbol}`;
                    const from = [n.usdValue && money(n.usdValue), n.network && `via ${n.network}`].filter(Boolean).join(" ");
                    return (
                      <li key={n.id} className={styles.row}>
                        <button
                          type="button"
                          className={styles.rowButton}
                          data-seen={n.seen}
                          onClick={() => !n.seen && markSeen.mutate(n.id)}
                        >
                          <CoinChip symbol={n.symbol} size={32} />
                          <span className={styles.rowMain}>
                            <span className={styles.rowTitle} title={exact}>
                              You received {n.shown ?? exact}
                            </span>
                            <span className={styles.rowMeta}>
                              {from && `${from} · `}
                              <time dateTime={n.createdAt} title={absoluteTime(n.createdAt)}>
                                {relativeTime(n.createdAt)}
                              </time>
                            </span>
                          </span>
                          {!n.seen && <span className={styles.dot} role="img" aria-label="Unread" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {query.hasNextPage && (
                  <div className={styles.more}>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => void query.fetchNextPage()}
                      disabled={query.isFetchingNextPage}
                    >
                      {query.isFetchingNextPage ? "Loading…" : "Load more"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          <PushToggle />
        </div>
      )}
    </div>
  );
}
