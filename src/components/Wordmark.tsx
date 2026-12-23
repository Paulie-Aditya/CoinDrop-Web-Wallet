import { LogoMark } from "./LogoMark";
import { HolidayHat } from "../features/holiday/Holiday";
import styles from "./Wordmark.module.css";

/** Logo lockup: the coin+drop mark next to "CoinDrop". */
export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <span className={styles.lockup} style={{ fontSize: size }}>
      <span className={styles.mark}>
        <LogoMark size={size * 1.25} />
        <HolidayHat className={styles.hat} />
      </span>
      CoinDrop
    </span>
  );
}
