import { useHiddenCoins } from "./hiddenCoins";
import styles from "./SmallBalancesSwitch.module.css";

export function SmallBalancesSwitch({ detail }: { detail?: string }) {
  const { hideSmall, setHideSmall } = useHiddenCoins();
  return (
    <label className={styles.row}>
      <span className={styles.text}>
        Hide balances under $1
        {detail && <small>{detail}</small>}
      </span>
      <input type="checkbox" role="switch" className={styles.switch} checked={hideSmall} onChange={(e) => setHideSmall(e.target.checked)} />
    </label>
  );
}
