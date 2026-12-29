import type { Balance } from "../../api/types";
import { formatUnitsPlain, toUnits } from "../../lib/format.ts";
import { coinFromFiat, trimCoin } from "./swapMath.ts";

type Coin = Pick<Balance, "symbol" | "decimals" | "amount" | "usdValue">;

/** What was typed, and what it was typed for: "20" is a different amount in dollars, in
 *  rupees and in each coin, so it only counts while that coin and unit are the ones shown. */
export interface Typed {
  text: string;
  symbol: string;
  /** a money code such as "USD", or null for the coin itself */
  unit: string | null;
  /** smallest units, when the text is only a rounded view of them */
  exact: string | null;
}

/** What one coin is worth in the display money, or null when that isn't known. */
export function pricePerCoin(coin: Coin | undefined, fiatRate: number): number | null {
  if (!coin) return null;
  const price = (Number(coin.usdValue ?? 0) / Number(formatUnitsPlain(coin.amount, coin.decimals))) * fiatRate;
  return Number.isFinite(price) && price > 0 ? price : null;
}

const toCents = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
const heldWorth = (coin: Coin, fiatRate: number) => toCents(Number(coin.usdValue ?? 0) * fiatRate);

/** The text to show, or "" if it was typed for another coin or another unit. */
export function shownText(typed: Typed | null, coin: Coin | undefined, unit: string | null): string {
  return typed && typed.symbol === coin?.symbol && typed.unit === unit ? typed.text : "";
}

/** The typed amount in the coin's smallest units, or null when there's nothing to send. */
export function typedUnits(typed: Typed | null, coin: Coin | undefined, unit: string | null, fiatRate: number): string | null {
  const text = shownText(typed, coin, unit);
  if (!typed || !coin || !text) return null;
  if (typed.exact !== null) return typed.exact;
  if (unit === null) return toUnits(text, coin.decimals);

  const price = pricePerCoin(coin, fiatRate);
  if (price === null) return null;
  const units = toUnits(coinFromFiat(text, price, coin.decimals), coin.decimals);
  // Typing the worth we show for the whole balance means the whole balance, not a hair over it.
  if (units !== null && BigInt(units) > BigInt(coin.amount) && Number(text) <= Number(heldWorth(coin, fiatRate))) {
    return coin.amount;
  }
  return units;
}

/** Everything held: exactly the balance, whatever the money rounding says. */
export function typeMax(coin: Coin, unit: string | null, fiatRate: number): Typed {
  if (unit === null) {
    return { text: formatUnitsPlain(coin.amount, coin.decimals), symbol: coin.symbol, unit, exact: null };
  }
  return { text: heldWorth(coin, fiatRate), symbol: coin.symbol, unit, exact: coin.amount };
}

/** The same amount, written in the other unit. */
export function rewrite(units: string | null, coin: Coin, unit: string | null, fiatRate: number): Typed | null {
  if (units === null) return null;
  const plain = formatUnitsPlain(units, coin.decimals);
  if (unit === null) {
    // What's shown is what's sent, so a tidied amount isn't kept exact, but it never becomes zero
    // and the whole balance stays whole.
    const tidy = trimCoin(plain);
    const text = units === coin.amount || !/[1-9]/.test(tidy) ? plain : tidy;
    return { text, symbol: coin.symbol, unit, exact: null };
  }
  const price = pricePerCoin(coin, fiatRate);
  if (price === null) return null;
  const text = units === coin.amount ? heldWorth(coin, fiatRate) : toCents(Number(plain) * price);
  return { text, symbol: coin.symbol, unit, exact: units };
}
