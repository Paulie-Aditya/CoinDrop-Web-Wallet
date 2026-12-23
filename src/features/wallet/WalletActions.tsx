import { Link } from "react-router-dom";
import { Icon } from "../../components/Icon";
import styles from "./WalletActions.module.css";

const ACTIONS = [
  { id: "send", label: "Send", icon: "arrowUpRight" },
  { id: "deposit", label: "Deposit", icon: "arrowDownLeft" },
  { id: "swap", label: "Swap", icon: "swap" },
  { id: "withdraw", label: "Withdraw", icon: "external" },
];

export function WalletActions() {
  return (
    <div className={styles.actions}>
      {ACTIONS.map((a) => (
        <Link key={a.id} to={`/wallet/${a.id}`} className="btn btn--outline" data-coachmark={a.id}>
          <Icon name={a.icon} size={17} />
          {a.label}
        </Link>
      ))}
    </div>
  );
}
