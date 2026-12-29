/** A money amount turned into a coin amount, e.g. "0.00412000", or "" if it can't be priced. */
export function coinFromFiat(fiat: string, fiatPerCoin: number, decimals: number): string {
  const n = Number(fiat);
  if (!(n > 0) || !(fiatPerCoin > 0)) return "";
  const coins = n / fiatPerCoin;
  if (!Number.isFinite(coins) || coins >= 1e21) return "";
  return coins.toFixed(Math.min(decimals, 20));
}

/** What to show in the coin field after switching from money: at most 8 decimals, no trailing zeros. */
export function trimCoin(plain: string): string {
  const [whole, frac = ""] = plain.split(".");
  const cut = frac.slice(0, 8).replace(/0+$/, "");
  return cut ? `${whole}.${cut}` : whole;
}

/** "$", "₹", "€" for a currency code, or the code itself. */
export function currencySymbol(code: string): string {
  try {
    const parts = new Intl.NumberFormat("en-US", { style: "currency", currency: code }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value ?? code;
  } catch {
    return code;
  }
}
