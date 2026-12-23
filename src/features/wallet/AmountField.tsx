import { cleanAmount, formatUnitsPlain } from "../../lib/format";
import { useCurrency } from "../currency/CurrencyContext";
import { exceedsBalance } from "./exceedsBalance";
import type { Balance } from "../../api/types";
import styles from "../../pages/WalletActions.module.css";

interface AmountFieldProps {
  id: string;
  coin: Balance | undefined;
  value: string;
  onChange: (amount: string) => void;
}

/** How much to send or withdraw: Max, the rough fiat value, and a warning before submitting too much. */
export function AmountField({ id, coin, value, onChange }: AmountFieldProps) {
  const { money } = useCurrency();
  const held = coin ? formatUnitsPlain(coin.amount, coin.decimals) : "0";
  const tooMuch = exceedsBalance(value, coin);

  // Priced off the cached balance: a sense of scale before the real quote.
  const typed = Number(value);
  const usd =
    coin?.usdValue && Number(held) > 0 && typed > 0 ? (typed * Number(coin.usdValue)) / Number(held) : null;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        Amount
      </label>
      <div className={styles.row}>
        <input
          id={id}
          className={styles.input}
          value={value}
          onChange={(e) => {
            const next = cleanAmount(e.target.value, coin?.decimals ?? 18);
            if (next !== null) onChange(next);
          }}
          placeholder="0.00"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={tooMuch || undefined}
          aria-describedby={`${id}-held`}
          required
        />
        {coin && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(held)}>
            Max
          </button>
        )}
      </div>
      {usd !== null && <span className={styles.hint}>≈ {money(usd)}</span>}
      {coin && (
        <span id={`${id}-held`} className={tooMuch ? styles.error : styles.hint} role={tooMuch ? "alert" : undefined}>
          {tooMuch ? `That's more than you have. You hold ${held} ${coin.symbol}.` : `You hold ${held} ${coin.symbol}`}
        </span>
      )}
    </div>
  );
}
