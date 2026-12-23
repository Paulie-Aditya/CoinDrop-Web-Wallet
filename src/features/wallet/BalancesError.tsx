import { StateBlock } from "../../components/StateBlock";
import { toApiError } from "../../api/http";
import styles from "../../pages/WalletActions.module.css";

/** For forms that need a balance: a failed load must never read as "you hold nothing".
 *  Takes the page's own query. Calling useBalances here would refetch on mount, which
 *  puts the page back to loading, which unmounts this, over and over. */
export function BalancesError({ balances }: { balances: { error: unknown; refetch: () => unknown } }) {
  return (
    <section className={`panel ${styles.card}`}>
      <StateBlock tone="error" title="Couldn't load your balances" onRetry={() => void balances.refetch()}>
        Your coins aren't affected, we just can't show them right now. {toApiError(balances.error).message}
      </StateBlock>
    </section>
  );
}
