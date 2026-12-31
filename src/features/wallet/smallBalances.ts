type Held = { symbol: string; usdValue: string | null };

/** Worth less than $1, whatever money prices are shown in. A coin whose worth isn't known
 *  isn't small: it could be anything. */
export function isSmall(coin: Pick<Held, "usdValue">): boolean {
  if (!coin.usdValue) return false;
  return Number(coin.usdValue) < 1;
}

/** The coins the wallet lists: not the ones hidden by hand, nor small ones if they're off. */
export function listedCoins<C extends Held>(held: C[], hidden: string[], hideSmall: boolean): C[] {
  const off = new Set(hidden);
  return held.filter((c) => !off.has(c.symbol) && !(hideSmall && isSmall(c)));
}
