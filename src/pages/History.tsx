import { useSearchParams } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { ActivityCard } from "../features/wallet/ActivityCard";
import { DepositHistoryCard } from "../features/wallet/DepositHistoryCard";
import { SwapHistoryCard } from "../features/wallet/SwapHistoryCard";
import { WithdrawHistoryCard } from "../features/wallet/WithdrawHistoryCard";
import cardStyles from "../features/wallet/cards.module.css";
import styles from "./WalletActions.module.css";

const TABS = [
  { id: "tips", label: "Tips & drops", Card: ActivityCard },
  { id: "deposits", label: "Deposits", Card: DepositHistoryCard },
  { id: "withdrawals", label: "Withdrawals", Card: WithdrawHistoryCard },
  { id: "swaps", label: "Swaps", Card: SwapHistoryCard },
];

export function History() {
  const [params, setParams] = useSearchParams();
  const active = TABS.find((t) => t.id === params.get("tab")) ?? TABS[0];

  return (
    <PageShell>
      <h1 className={styles.title}>Activity</h1>

      <div className={`${cardStyles.segmented} ${cardStyles.tabs}`} role="group" aria-label="Kind of activity">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t === active}
            className={cardStyles.segment}
            data-active={t === active}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <active.Card />
    </PageShell>
  );
}
