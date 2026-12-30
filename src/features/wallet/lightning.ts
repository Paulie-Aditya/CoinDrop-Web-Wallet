/** Bitcoin over Lightning: a coin of its own here, with its own balance. */
export const LIGHTNING = "LNBTC";

// lnbc, the amount and its unit (part of a bitcoin), then the data, which never has a "1" in it.
const INVOICE = /^lnbc(?:([1-9]\d*)([munp]?))?1[02-9ac-hj-np-z]{100,}$/;
const MSATS: Record<string, bigint> = { "": 100_000_000_000n, m: 100_000_000n, u: 100_000n, n: 100n };

function readInvoice(text: string): RegExpExecArray | null {
  return INVOICE.exec(text.trim().toLowerCase().replace(/^lightning:(\/\/)?/, ""));
}

/** A payment request that works once, as opposed to a Lightning address (name@domain). */
export function isInvoice(text: string): boolean {
  return readInvoice(text) !== null;
}

/** What an invoice asks for, in satoshis: it can only be paid exactly that. Null if it
 *  leaves the amount open or isn't one. The backend reads it again and has the last word. */
export function invoiceSats(text: string): string | null {
  const [, digits, unit] = readInvoice(text) ?? [];
  if (!digits) return null;
  const msats = unit === "p" ? BigInt(digits) / 10n : BigInt(digits) * MSATS[unit];
  return msats > 0n && msats % 1000n === 0n ? String(msats / 1000n) : null;
}

/** For showing: invoices are hundreds of characters long. */
export function shortAddress(address: string): string {
  return address.length <= 110 ? address : `${address.slice(0, 24)}…${address.slice(-12)}`;
}

/** Paid inside CoinDrop: the only Lightning withdrawal without a network fee. */
export function isFreeTransfer(quote: { currency: string; gasFee: string }): boolean {
  return quote.currency === LIGHTNING && quote.gasFee === "0";
}

/** Failed, and the coins came back by themselves. */
export function wasRefunded(error: string | null | undefined): boolean {
  return !!error?.includes("back in your balance");
}
