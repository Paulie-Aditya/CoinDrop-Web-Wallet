/** Shapes the frontend expects from the CoinDrop wallet backend.
 *  Amounts that come from the ledger are DECIMAL(65,0) integers in the
 *  currency's smallest unit — always carried as strings, never numbers. */

export interface RatesResponse {
  base: string;
  /** code -> decimal string rate, USD-based (e.g. "INR": "96.40063400") */
  rates: Record<string, string>;
  updatedAt: string;
}

export type AuthPlatform = "discord" | "kick" | "telegram" | "google";

export interface SessionUser {
  id: string;
  username: string;
  /** the CoinDrop username others can send to instead of `publicId`, e.g.
   *  "nova"; null until they pick one (see `/wallet/username`) */
  handle: string | null;
  avatarUrl: string | null;
  platform: AuthPlatform;
  /** the numeric CoinDrop ID other users send to with `POST /wallet/send/estimate` */
  publicId: number;
}

export type LinkPlatform = Extract<AuthPlatform, "discord" | "telegram" | "kick">;

/** An account they just logged in to, waiting for their yes to share this wallet. */
export interface LinkOffer {
  id: number;
  platform: LinkPlatform;
  username: string;
  /** new: nothing to merge; merge: it has its own balance, `totalUsd`; blocked: `detail` says why */
  kind: "new" | "merge" | "blocked";
  totalUsd: string | null;
  detail: string | null;
}

/** GET /wallet/links */
export interface LinksResponse {
  accounts: { platform: LinkPlatform; username: string | null }[];
  offer: LinkOffer | null;
}

export interface LinkOutcome {
  status: "linking" | "linked" | "failed";
  detail: string | null;
}

export interface Balance {
  currencyId: number;
  symbol: string;
  name: string;
  decimals: number;
  /** smallest-unit integer, as a string */
  amount: string;
  /** USD value of `amount`, as a decimal string; null if the coin has no price */
  usdValue: string | null;
  /** the coin's chain; older backends omit these */
  chainId?: number | null;
  chainName?: string | null;
  isToken?: boolean;
}

/** Every coin CoinDrop supports (GET /wallet/currencies), for coin pickers. */
export interface Currency {
  currencyId: number;
  symbol: string;
  decimals: number;
  chainId: number | null;
  chainName: string | null;
  isToken: boolean;
  /** /wallet/deposit can hand out an address for it */
  depositable: boolean;
}

export interface BalancesResponse {
  /** sum of every balance's usdValue, decimal string */
  totalUsd: string;
  balances: Balance[];
}

export type TxDirection = "in" | "out";

export type TxKind =
  | "tip"
  | "airdrop"
  | "raffle"
  | "quickdrop"
  | "slowdrop"
  | "mathtip"
  | "triviadrop"
  | "swap"
  | "deposit"
  | "withdrawal";

export interface Transaction {
  id: string;
  direction: TxDirection;
  kind: TxKind;
  /** the other party's username, when there is one */
  counterparty: string | null;
  symbol: string;
  decimals: number;
  amount: string;
  usdValue: string | null;
  /** ISO 8601 */
  timestamp: string;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  nextCursor: string | null;
}

export type TxFilter = "all" | "received" | "sent";

export interface DepositAddress {
  symbol: string;
  chainName: string;
  address: string;
  /** shared-hot-wallet coins (WAX, XRP, XLM, …) require this on every deposit */
  memo: string | null;
  /** XRP-style numeric tag; mutually exclusive with `memo` in practice */
  destinationTag: string | null;
  /** something to know before sending, such as BTC's minimum */
  note?: string | null;
  /** the same Lightning address for wallets that only take LNURLs; null for other coins */
  lnurl?: string | null;
  /** what the QR code holds, when that isn't `address`: BCH's keeps its prefix */
  qr?: string | null;
  /** BCH only: the same address in its older format, for sites that refuse `address` */
  legacyAddress?: string | null;
}

export interface DepositInvoice {
  /** a Lightning payment request, good for one payment of exactly `amount` */
  invoice: string;
  /** satoshis */
  amount: string;
  expiresInSeconds: number;
}

export interface WithdrawEstimateInput {
  symbol: string;
  toAddress: string;
  /** what should arrive: a smallest-unit integer string, same convention as balances/transactions —
   *  convert the user's typed decimal amount with `parseUnits` first. Fees go on top, except
   *  that asking for the whole balance has them taken out. Ignored for a
   *  Lightning invoice that names its own. */
  amount: string;
  memo?: string;
}

export interface WithdrawEstimate {
  /** opaque, single-use, expires after `expiresInSeconds` */
  token: string;
  currency: string;
  decimals: number;
  /** the chain this withdrawal moves on, e.g. "Solana"; null if unknown */
  chainName: string | null;
  toAddress: string;
  memo: string | null;
  /** all four amounts are smallest-unit integer strings — format with
   *  `decimals` above before displaying. `amount` is what leaves the balance:
   *  `sendAmount` and both fees */
  amount: string;
  sendAmount: string;
  platformFee: string;
  gasFee: string;
  /** decimal-string USD value of the matching amount above, priced off one
   *  snapshot so they're mutually consistent; null (not "0") if uncached */
  amountUsd: string | null;
  sendAmountUsd: string | null;
  platformFeeUsd: string | null;
  gasFeeUsd: string | null;
  expiresInSeconds: number;
}

export interface WithdrawConfirmResult {
  /** the withdrawal_queue row id — poll it with GET /wallet/withdraw/<id> */
  id: string;
  status: "queued";
}

export type WithdrawStatusValue = "queued" | "processing" | "done" | "failed";

/** A withdrawal address the user named to use again (GET /wallet/addresses). */
export interface SavedAddress {
  id: number;
  label: string;
  address: string;
  memo: string | null;
  chainId: number;
  chainName: string | null;
  /** when it was added; saved addresses can't be edited */
  createdAt: string;
}

export interface WithdrawStatus {
  id: string;
  status: WithdrawStatusValue;
  currency: string;
  decimals: number;
  /** older backends omit it */
  chainId?: number | null;
  toAddress: string;
  memo: string | null;
  amount: string;
  sendAmount: string;
  platformFee: string;
  gasFee: string;
  amountUsd: string | null;
  sendAmountUsd: string | null;
  platformFeeUsd: string | null;
  gasFeeUsd: string | null;
  /** set once the send actually broadcasts (status "done") */
  txHash: string | null;
  /** ready-to-click block-explorer link for txHash; null until then */
  explorerUrl: string | null;
  /** why it failed */
  error?: string | null;
}

/** exactly one way of addressing the recipient */
export type SendRecipient =
  | { toPublicId: number }
  /** a CoinDrop username; case and a leading @ are ignored */
  | { toHandle: string }
  /** a string, not a number: Discord snowflakes overflow a JS number */
  | { toDiscordId: string }
  | { toDiscordUsername: string };

export type SendEstimateInput = SendRecipient & {
  symbol: string;
  /** smallest-unit integer string, same convention as everywhere else */
  amount: string;
  /** from a tip page: shows on the recipient's stream, with this message */
  tip?: boolean;
  message?: string;
};

export interface UsernameStatus {
  handle: string | null;
  /** ISO time the username can next change; null when it can change now */
  changeableAt: string | null;
  /** the format rules, in words */
  rules?: string;
}

export interface UsernameAvailability {
  available: boolean;
  /** the name as it would be stored (lowercased, no @) */
  handle?: string;
  /** why it can't be used: bad format or reserved */
  detail?: string;
}

export interface SendEstimate {
  /** opaque, single-use, expires after `expiresInSeconds` */
  token: string;
  toPublicId: string;
  toUsername: string;
  toHandle: string | null;
  /** the recipient's linked Discord account, if any */
  toDiscordId: string | null;
  symbol: string;
  decimals: number;
  amount: string;
  usdValue: string | null;
  expiresInSeconds: number;
  /** a tip's message as it will appear on stream */
  message?: string | null;
}

export interface SendConfirmResult {
  status: "sent";
}

/** Currently deposit-only — kept open in case other kinds show up later. */
export type NotificationKind = "deposit";

export interface WalletNotification {
  id: number;
  kind: NotificationKind;
  symbol: string;
  decimals: number;
  /** smallest-unit integer string */
  amount: string;
  usdValue: string | null;
  /** null for coins with no sweep tx (e.g. WAX/XRP deposits) */
  txHash: string | null;
  chainName: string | null;
  seen: boolean;
  /** ISO 8601 */
  createdAt: string;
  /** "5.30 USDT": the amount as the alerts put it. Only /wallet/notifications sends these two. */
  shown?: string;
  /** "BNB Chain", for coins kept once per network. */
  network?: string | null;
}

export interface NotificationsResponse {
  notifications: WalletNotification[];
  nextCursor: string | null;
  unseenCount: number;
}

/** GET /wallet/deposits reads the same wallet_notifications table as
 *  /wallet/notifications, so the row shape is identical. Only has data from
 *  whenever deposit notifications started landing — no historical backfill. */
export interface DepositsResponse {
  deposits: WalletNotification[];
  nextCursor: string | null;
}

/** GET /wallet/withdraw (list) shares _serialize_withdrawal_row with
 *  GET /wallet/withdraw/<id>, so each row matches WithdrawStatus (decimals
 *  included, confirmed live 2026-09-28) — plus a createdAt this endpoint is
 *  expected to add for a history view (not confirmed on the single-status
 *  lookup, so it's optional here). */
export interface WithdrawHistoryItem extends WithdrawStatus {
  createdAt?: string;
}

export interface WithdrawalsResponse {
  withdrawals: WithdrawHistoryItem[];
  nextCursor: string | null;
}

/* ── Swap (POST /wallet/swap/quote → /confirm, GET /wallet/swap[/<id>]) ──
 * Amounts are smallest-unit integer strings, like everywhere else. CoinDrop's
 * fee is taken inside the swap, so `to.amount` is already after it. */

export interface SwapAsset {
  currencyId: number;
  symbol: string;
  decimals: number;
  chainName: string;
  /** CoinDrop's chain id; older backends omit it */
  chainId?: number;
  /** a token on its chain rather than the chain's own coin; older backends omit it */
  isToken?: boolean;
}

export interface SwapAssetsResponse {
  assets: SwapAsset[];
  feeBps: number;
}

export interface SwapQuoteInput {
  fromSymbol: string;
  toSymbol: string;
  /** smallest-unit integer string */
  amount: string;
}

/** The steps a swap takes, named by venue ("Uniswap") or SwapKit provider ("CHAINFLIP"). */
export interface SwapRoute {
  steps: string[];
  /** Two-step routes: the coin the swap waits in between steps, how much of it the second
   *  step runs on, and how much is kept back to pay the second step's network fee. */
  hub?: { symbol: string; decimals: number; amount: string; networkFee: string } | null;
}

export interface SwapQuote {
  token: string;
  /** amount: what leaves the balance; swapAmount: what's swapped after the network fee */
  from: { symbol: string; decimals: number; amount: string; swapAmount: string };
  to: { symbol: string; decimals: number; amount: string; minAmount: string };
  /** gas for sending the coins out of CoinDrop's wallet, in the from-currency */
  networkFee: string;
  feeBps: number;
  etaSeconds: number;
  amountUsd: string | null;
  receiveUsd: string | null;
  expiresInSeconds: number;
  /** older backends omit it */
  route?: SwapRoute;
}

/** pending until CrossFare reports it final; needs_review means support looks at it;
 *  hub_credited: a two-step swap whose second step never went through, so the user got the
 *  coin in between (hubSymbol) instead. */
export type SwapStatusValue = "pending" | "completed" | "refunded" | "needs_review" | "hub_credited";

/** CrossFare's live stage while pending. */
export type SwapProgress =
  | "awaiting_deposit"
  /** a two-step swap's first step delivered; the second is being started */
  | "awaiting_next_leg"
  | "confirming"
  | "exchanging"
  | "completed"
  | "refunded"
  | "failed"
  | "expired";

export interface Swap {
  id: number;
  status: SwapStatusValue;
  progress: SwapProgress | null;
  fromSymbol: string;
  toSymbol: string;
  fromDecimals: number;
  toDecimals: number;
  /** what left the balance, network fee included */
  amountIn: string;
  networkFee: string;
  expectedOut: string;
  minOut: string;
  /** set once completed: what the chain shows arrived, not what was quoted */
  amountOut: string | null;
  /** set once refunded: what came back, in the from currency */
  amountRefunded: string | null;
  feeBps: number;
  depositTxHash: string | null;
  /** the on-chain transfer the output was credited from */
  payoutTxHash: string | null;
  createdAt: string;
  settledAt: string | null;
  /** older backends omit these */
  route?: { steps: string[] };
  legCount?: number;
  /** the step in progress, 1-based */
  leg?: number;
  hubSymbol?: string | null;
  hubDecimals?: number | null;
  /** what the first step delivered, in the hub coin */
  amountHub?: string | null;
  /** set when status is hub_credited: what was credited, in the hub coin */
  hubCredited?: string | null;
}

export interface SwapsResponse {
  swaps: Swap[];
  nextCursor: string | null;
}
