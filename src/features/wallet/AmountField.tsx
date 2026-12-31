import { formatUnits, formatUnitsPlain } from "../../lib/format";
import { useCurrency } from "../currency/CurrencyContext";
import { pricePerCoin } from "./amountEntry";
import { currencySymbol } from "./swapMath";
import { UnitToggle } from "./UnitToggle";
import type { Amount } from "./useAmount";
import type { Balance } from "../../api/types";
import styles from "../../pages/WalletActions.module.css";

interface AmountFieldProps {
  id: string;
  coin: Balance | undefined;
  amount: Amount;
  note?: string;
}

/** How much to send or withdraw, in the coin or in money: Max, what it comes to in the
 *  other one, and a warning before submitting too much. */
export function AmountField({ id, coin, amount, note }: AmountFieldProps) {
  const { money } = useCurrency();
  const { text, units, tooMuch, unit } = amount;

  // Priced off the cached balance: a sense of scale before the real quote.
  const price = pricePerCoin(coin, 1);
  const about =
    !coin || units === null
      ? null
      : unit !== null
        ? `${formatUnits(units, coin.decimals)} ${coin.symbol}`
        : price !== null
          ? money(Number(formatUnitsPlain(units, coin.decimals)) * price)
          : null;
  const holding =
    coin &&
    `You hold ${formatUnitsPlain(coin.amount, coin.decimals)} ${coin.symbol}${unit === null ? "" : `, worth ${money(coin.usdValue)}`}`;

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={id}>
          Amount
        </label>
        {coin && amount.money && (
          <UnitToggle
            symbol={coin.symbol}
            money={amount.money}
            inMoney={unit !== null}
            onChange={(next) => next !== (unit !== null) && amount.switchUnit()}
          />
        )}
      </div>
      <div className={styles.row}>
        <div className={styles.amountBox}>
          {unit !== null && (
            <span className={styles.amountSign} aria-hidden="true">
              {currencySymbol(unit)}
            </span>
          )}
          <input
            id={id}
            className={styles.input}
            value={text}
            onChange={(e) => amount.type(e.target.value)}
            aria-label={coin ? `Amount in ${unit ?? coin.symbol}` : undefined}
            placeholder="0.00"
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={tooMuch || undefined}
            aria-describedby={`${id}-held`}
            required
          />
        </div>
        {coin && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={amount.max}>
            Max
          </button>
        )}
      </div>
      {about !== null && <span className={styles.hint}>≈ {about}</span>}
      {coin && (
        <span id={`${id}-held`} className={tooMuch ? styles.error : styles.hint} role={tooMuch ? "alert" : undefined}>
          {tooMuch ? `That's more than you have. ${holding}.` : holding}
        </span>
      )}
      {note && <span className={styles.hint}>{note}</span>}
    </div>
  );
}
