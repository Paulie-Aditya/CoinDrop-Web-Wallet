import { currencySymbol } from "./swapMath";
import styles from "./UnitToggle.module.css";

interface UnitToggleProps {
  symbol: string;
  /** the display money, such as "USD" */
  money: string;
  inMoney: boolean;
  onChange: (inMoney: boolean) => void;
}

/** Whether an amount is typed in the coin or in money. */
export function UnitToggle({ symbol, money, inMoney, onChange }: UnitToggleProps) {
  const sign = currencySymbol(money);
  return (
    <div className={styles.unitToggle} role="group" aria-label="Enter the amount in">
      <button type="button" aria-pressed={!inMoney} onClick={() => onChange(false)}>
        {symbol}
      </button>
      <button type="button" aria-pressed={inMoney} onClick={() => onChange(true)} title={`Enter the amount in ${money}`}>
        {sign === money ? money : `${sign} ${money}`}
      </button>
    </div>
  );
}
