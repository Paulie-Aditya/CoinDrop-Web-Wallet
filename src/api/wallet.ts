import { http } from "./http";
import type {
  BalancesResponse,
  DepositAddress,
  DepositInvoice,
  DepositsResponse,
  SendConfirmResult,
  SendEstimate,
  SendEstimateInput,
  Swap,
  SwapAssetsResponse,
  SwapQuote,
  SwapQuoteInput,
  SwapsResponse,
  TransactionsResponse,
  TxFilter,
  WithdrawConfirmResult,
  WithdrawEstimate,
  WithdrawEstimateInput,
  WithdrawStatus,
  WithdrawStatusValue,
  WithdrawalsResponse,
  Currency,
} from "./types";

export async function fetchCurrencies(): Promise<Currency[]> {
  const { data } = await http.get<{ currencies: Currency[] }>("/wallet/currencies");
  return data.currencies;
}

export async function fetchBalances(): Promise<BalancesResponse> {
  const { data } = await http.get<BalancesResponse>("/wallet/balances");
  return data;
}

export interface TransactionQuery {
  filter: TxFilter;
  currency: string | null;
  cursor: string | null;
  /** at most 100 */
  limit?: number;
}

export async function fetchTransactions(
  query: TransactionQuery,
): Promise<TransactionsResponse> {
  const params: Record<string, string> = {};
  if (query.filter !== "all") params.direction = query.filter;
  if (query.currency) params.currency = query.currency;
  if (query.cursor) params.cursor = query.cursor;
  if (query.limit) params.limit = String(query.limit);
  const { data } = await http.get<TransactionsResponse>("/wallet/transactions", {
    params,
  });
  return data;
}

export async function fetchDepositAddress(symbol: string): Promise<DepositAddress> {
  const { data } = await http.get<DepositAddress>(
    `/wallet/deposit/${encodeURIComponent(symbol)}`,
  );
  return data;
}

/** LNBTC only: for exchanges that don't pay Lightning addresses. `amount` in satoshis. */
export async function createDepositInvoice(symbol: string, amount: string): Promise<DepositInvoice> {
  const { data } = await http.post<DepositInvoice>(
    `/wallet/deposit/${encodeURIComponent(symbol)}/invoice`,
    { amount },
  );
  return data;
}

export async function estimateSend(input: SendEstimateInput): Promise<SendEstimate> {
  const { data } = await http.post<SendEstimate>("/wallet/send/estimate", input);
  return data;
}

export async function confirmSend(token: string): Promise<SendConfirmResult> {
  const { data } = await http.post<SendConfirmResult>("/wallet/send/confirm", { token });
  return data;
}

export async function estimateWithdrawal(
  input: WithdrawEstimateInput,
): Promise<WithdrawEstimate> {
  const { data } = await http.post<WithdrawEstimate>("/wallet/withdraw/estimate", input);
  return data;
}

export async function confirmWithdrawal(token: string): Promise<WithdrawConfirmResult> {
  const { data } = await http.post<WithdrawConfirmResult>("/wallet/withdraw/confirm", {
    token,
  });
  return data;
}

export async function fetchWithdrawStatus(id: string): Promise<WithdrawStatus> {
  const { data } = await http.get<WithdrawStatus>(
    `/wallet/withdraw/${encodeURIComponent(id)}`,
  );
  return data;
}

export interface DepositHistoryQuery {
  currency?: string | null;
  cursor?: string | null;
  limit?: number;
}

export async function fetchDepositHistory(
  query: DepositHistoryQuery = {},
): Promise<DepositsResponse> {
  const params: Record<string, string> = {};
  if (query.currency) params.currency = query.currency;
  if (query.cursor) params.cursor = query.cursor;
  if (query.limit) params.limit = String(query.limit);
  const { data } = await http.get<DepositsResponse>("/wallet/deposits", { params });
  return data;
}

export interface WithdrawHistoryQuery {
  currency?: string | null;
  status?: WithdrawStatusValue | null;
  cursor?: string | null;
  limit?: number;
}

export async function fetchWithdrawHistory(
  query: WithdrawHistoryQuery = {},
): Promise<WithdrawalsResponse> {
  const params: Record<string, string> = {};
  if (query.currency) params.currency = query.currency;
  if (query.status) params.status = query.status;
  if (query.cursor) params.cursor = query.cursor;
  if (query.limit) params.limit = String(query.limit);
  const { data } = await http.get<WithdrawalsResponse>("/wallet/withdraw", { params });
  return data;
}

export async function fetchSwapAssets(): Promise<SwapAssetsResponse> {
  const { data } = await http.get<SwapAssetsResponse>("/wallet/swap/assets");
  return data;
}

export async function quoteSwap(input: SwapQuoteInput): Promise<SwapQuote> {
  const { data } = await http.post<SwapQuote>("/wallet/swap/quote", input);
  return data;
}

export async function confirmSwap(token: string): Promise<{ swap: Swap }> {
  const { data } = await http.post<{ swap: Swap }>("/wallet/swap/confirm", { token });
  return data;
}

export async function fetchSwaps(cursor: string | null = null): Promise<SwapsResponse> {
  const { data } = await http.get<SwapsResponse>("/wallet/swap", {
    params: cursor ? { cursor } : {},
  });
  return data;
}

/** Reading a pending swap also advances it on the backend. */
export async function fetchSwap(id: number): Promise<Swap> {
  const { data } = await http.get<Swap>(`/wallet/swap/${id}`);
  return data;
}
