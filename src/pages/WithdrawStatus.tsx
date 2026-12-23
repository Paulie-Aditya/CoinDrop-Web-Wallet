import { Link, useParams } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { WithdrawStatusPanel } from "../features/wallet/WithdrawStatusPanel";
import styles from "./WalletActions.module.css";

/** One withdrawal at its own address, so a reload or the history can bring it back. */
export function WithdrawStatus() {
  const { id = "" } = useParams();
  return (
    <PageShell>
      <Link to="/wallet/history?tab=withdrawals" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        All withdrawals
      </Link>
      <section className={`panel ${styles.card}`}>
        <WithdrawStatusPanel id={id} />
      </section>
    </PageShell>
  );
}
