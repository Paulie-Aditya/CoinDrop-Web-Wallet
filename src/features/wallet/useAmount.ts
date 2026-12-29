import { useState } from "react";
import type { Balance } from "../../api/types";
import { cleanAmount } from "../../lib/format";
import { useCurrency } from "../currency/CurrencyContext";
import { pricePerCoin, rewrite, shownText, typedUnits, typeMax, type Typed } from "./amountEntry";

/** An amount of `coin`, typed in the coin or in the display money. */
export function useAmount(coin: Balance | undefined) {
  const { fiatCode, fiatRate } = useCurrency();
  const [typed, setTyped] = useState<Typed | null>(null);
  const [inMoney, setInMoney] = useState(false);

  const priced = pricePerCoin(coin, fiatRate) !== null;
  const unit = inMoney && priced ? fiatCode : null;
  const units = typedUnits(typed, coin, unit, fiatRate);

  return {
    text: shownText(typed, coin, unit),
    /** smallest units, or null when there's nothing to send yet */
    units,
    tooMuch: units !== null && !!coin && BigInt(units) > BigInt(coin.amount),
    /** the money it's typed in, or null for the coin */
    unit,
    /** the money it could be typed in, or null when the coin has no price */
    money: priced ? fiatCode : null,
    /** Takes an edit, or refuses it and returns false. */
    type(raw: string): boolean {
      const text = coin ? cleanAmount(raw, unit === null ? coin.decimals : 2) : null;
      if (!coin || text === null) return false;
      setTyped({ text, symbol: coin.symbol, unit, exact: null });
      return true;
    },
    max() {
      if (coin) setTyped(typeMax(coin, unit, fiatRate));
    },
    /** Between typing coins and typing money, keeping the same amount. */
    switchUnit() {
      if (!coin || !priced) return;
      setTyped(rewrite(units, coin, unit === null ? fiatCode : null, fiatRate));
      setInMoney(unit === null);
    },
    clear() {
      setTyped(null);
    },
  };
}

export type Amount = ReturnType<typeof useAmount>;
