import type { SendEstimate } from "../../api/types";

/** Seconds before the server's limit at which a quote is replaced. */
const REFRESH_EARLY_S = 5;

export function quoteIsStale(quote: { quotedAt: number; expiresInSeconds: number }, now = Date.now()): boolean {
  return now - quote.quotedAt >= (quote.expiresInSeconds - REFRESH_EARLY_S) * 1000;
}

type Quote = Pick<SendEstimate, "toPublicId" | "symbol" | "amount">;

/** Whether a refreshed quote is still the send the user approved. */
export function sameSend(approved: Quote, fresh: Quote): boolean {
  return approved.toPublicId === fresh.toPublicId && approved.symbol === fresh.symbol && approved.amount === fresh.amount;
}

/** What a failed confirm means. "unknown" may have gone through (no answer, or a server
 *  error after the coins moved), so offering to send again could pay twice. */
export function afterFailedConfirm(status: number | null): "retry" | "refused" | "unknown" {
  if (status === 429) return "retry"; // refused before the quote is spent
  if (status === null || status >= 500) return "unknown";
  return "refused";
}
