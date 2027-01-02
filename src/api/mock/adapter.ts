import { AxiosError, type AxiosAdapter, type AxiosResponse } from "axios";
import { MOCK_BALANCES, MOCK_CURRENCIES, MOCK_TRANSACTIONS, MOCK_USER } from "./data";
import type { LinkOffer, LinkPlatform, LinksResponse, SavedAddress, Swap, SwapQuote, Transaction, TransactionsResponse, WalletNotification, WithdrawHistoryItem } from "../types";

/* A tiny in-browser stand-in for the wallet backend. Auth state lives in
 * sessionStorage so a page reload keeps you logged in but a new tab doesn't.
 * Covers auth + balances/transactions, plus swaps (an in-memory swap that
 * completes after a few stages), past withdrawals and saved addresses. Making a
 * withdrawal isn't covered. */

const SESSION_KEY = "coindrop.mock.session";

export const mockSession = {
  isActive: () => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      return false;
    }
  },
  start: () => {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  },
  end: () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  },
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PAGE_SIZE = 8;

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
let mockNotifications: WalletNotification[] = [
  { symbol: "BNBUSDT", decimals: 18, amount: "5307304428663639086", usdValue: "5.30", shown: "5.30 USDT", network: "BNB Chain", hours: 11 },
  { symbol: "BTC", decimals: 8, amount: "17118", usdValue: "8.22", shown: "0.0001711 BTC", network: null, hours: 12 },
  { symbol: "BASEUSDC", decimals: 6, amount: "25000000", usdValue: "25.00", shown: "25 USDC", network: "Base", hours: 20 },
  { symbol: "LTC", decimals: 8, amount: "4629757", usdValue: "1.95", shown: "0.04629 LTC", network: null, hours: 72 },
  { symbol: "DORK", decimals: 8, amount: "123456789012345", usdValue: null, shown: "1,234,567.89 DORK", network: null, hours: 400 },
].map(({ hours, ...n }, i) => ({ ...n, id: i + 1, kind: "deposit", txHash: null, chainName: null, seen: i > 1, createdAt: hoursAgo(hours) }));

function transactionsPage(params: URLSearchParams): TransactionsResponse {
  const direction = params.get("direction"); // received | sent | all
  const currency = params.get("currency");
  const cursor = params.get("cursor");
  const size = Number(params.get("limit")) || PAGE_SIZE;

  let rows: Transaction[] = MOCK_TRANSACTIONS;
  if (direction === "received") rows = rows.filter((t) => t.direction === "in");
  if (direction === "sent") rows = rows.filter((t) => t.direction === "out");
  if (currency) rows = rows.filter((t) => t.symbol === currency);

  const start = cursor ? Number(cursor) : 0;
  const slice = rows.slice(start, start + size);
  const next = start + size;
  return {
    transactions: slice,
    nextCursor: next < rows.length ? String(next) : null,
  };
}

/* ── swaps: an in-memory swap that walks through each stage on a clock ── */
const SWAP_ASSETS = [
  { currencyId: 1, symbol: "BTC", decimals: 8, chainId: 100001, chainName: "Bitcoin", isToken: false, usd: 98000 },
  { currencyId: 2, symbol: "ETH", decimals: 18, chainId: 1, chainName: "Ethereum", isToken: false, usd: 3200 },
  { currencyId: 3, symbol: "SOL", decimals: 9, chainId: 100002, chainName: "Solana", isToken: false, usd: 180 },
  { currencyId: 4, symbol: "LTC", decimals: 8, chainId: 100003, chainName: "Litecoin", isToken: false, usd: 95 },
  { currencyId: 6, symbol: "USDC", decimals: 6, chainId: 1, chainName: "Ethereum", isToken: true, usd: 1 },
  { currencyId: 7, symbol: "USDT", decimals: 6, chainId: 1, chainName: "Ethereum", isToken: true, usd: 1 },
  { currencyId: 8, symbol: "SOLUSDC", decimals: 6, chainId: 100002, chainName: "Solana", isToken: true, usd: 1 },
];
const MOCK_SWAP_STAGE_MS = 6000;
const mockSwaps: (Swap & { startedAt: number; stopsHalfway?: boolean })[] = [];

/** The venues a mock quote goes through. LTC -> SOLUSDC has no direct route, so it goes in
 *  two steps through SOL: SwapKit (NEAR) into SOL, then Jupiter. */
function mockSteps(from: (typeof SWAP_ASSETS)[number], to: (typeof SWAP_ASSETS)[number]): string[] {
  if (from.symbol === "LTC" && to.symbol === "SOLUSDC") return ["NEAR", "Jupiter"];
  if (from.chainName === to.chainName) return [from.chainName === "Solana" ? "Jupiter" : "Uniswap"];
  return ["NEAR"];
}

function mockQuote(body: { fromSymbol: string; toSymbol: string; amount: string }): SwapQuote | null {
  const from = SWAP_ASSETS.find((a) => a.symbol === body.fromSymbol);
  const to = SWAP_ASSETS.find((a) => a.symbol === body.toSymbol);
  if (!from || !to) return null;
  const usdIn = (Number(body.amount) / 10 ** from.decimals) * from.usd;
  const out = (usdIn * 0.985) / to.usd; // ~1% CoinDrop fee + venue costs
  const sameChain = from.chainName === to.chainName;
  const toUnits = (v: number) => BigInt(Math.floor(v * 10 ** Math.min(to.decimals, 12))) * 10n ** BigInt(Math.max(0, to.decimals - 12));
  // ~$0.40 of gas to send it out of the hot wallet, in the from-coin's units.
  const fee = BigInt(Math.floor((0.4 / from.usd) * 10 ** Math.min(from.decimals, 12))) * 10n ** BigInt(Math.max(0, from.decimals - 12));
  const swapAmount = BigInt(body.amount) - fee;
  if (swapAmount <= 0n) return null;
  return {
    token: btoa(JSON.stringify({ ...body, fee: fee.toString(), out: toUnits(out).toString(), min: toUnits(out * 0.99).toString() })),
    from: { symbol: from.symbol, decimals: from.decimals, amount: body.amount, swapAmount: swapAmount.toString() },
    to: { symbol: to.symbol, decimals: to.decimals, amount: toUnits(out).toString(), minAmount: toUnits(out * 0.99).toString() },
    networkFee: fee.toString(),
    feeBps: 100,
    etaSeconds: sameChain ? 30 : 75,
    amountUsd: usdIn.toFixed(2),
    receiveUsd: (out * to.usd).toFixed(2),
    expiresInSeconds: 600,
    route: { steps: mockSteps(from, to), hub: mockHub(from, to, usdIn) },
  };
}

/** A two-step mock route's hub: SOL worth what goes in. */
function mockHub(from: (typeof SWAP_ASSETS)[number], to: (typeof SWAP_ASSETS)[number], usdIn: number) {
  if (mockSteps(from, to).length !== 2) return null;
  const sol = SWAP_ASSETS.find((a) => a.symbol === "SOL")!;
  const amount = BigInt(Math.floor((usdIn * 0.99 / sol.usd) * 10 ** sol.decimals));
  return { symbol: sol.symbol, decimals: sol.decimals, amount: amount.toString(), networkFee: "15000" };
}

function advance(swap: Swap & { startedAt: number; stopsHalfway?: boolean }): Swap {
  const age = Date.now() - swap.startedAt;
  if (swap.status === "pending") {
    const twoSteps = swap.legCount === 2;
    const stages = twoSteps
      ? (["awaiting_deposit", "confirming", "exchanging", "awaiting_next_leg", "exchanging"] as const)
      : (["awaiting_deposit", "confirming", "exchanging"] as const);
    const i = Math.floor(age / MOCK_SWAP_STAGE_MS);
    if (twoSteps && i >= 3) swap.amountHub = swap.amountHub ?? "70000000";
    if (twoSteps && i >= 4 && !swap.stopsHalfway) swap.leg = 2;
    if (twoSteps && i >= 4 && swap.stopsHalfway) {
      // Typing an amount starting with 77 shows a second step that never goes through.
      Object.assign(swap, { status: "hub_credited", progress: "awaiting_next_leg", hubCredited: swap.amountHub, settledAt: new Date().toISOString() });
    } else if (i < stages.length) swap.progress = stages[i];
    else Object.assign(swap, { status: "completed", progress: "completed", amountOut: swap.expectedOut, settledAt: new Date().toISOString() });
  }
  const rest: Swap & { startedAt?: number; stopsHalfway?: boolean } = { ...swap };
  delete rest.startedAt;
  delete rest.stopsHalfway;
  return rest;
}

function ok(data: unknown, config: Parameters<AxiosAdapter>[0]): AxiosResponse {
  return {
    data,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
    request: {},
  };
}

function fail(status: number, detail: string, config: Parameters<AxiosAdapter>[0]): never {
  throw new AxiosError(
    detail,
    status === 401 ? "ERR_UNAUTHENTICATED" : "ERR_BAD_RESPONSE",
    config,
    {},
    {
      data: { detail },
      status,
      statusText: detail,
      headers: {},
      config,
    } as AxiosResponse,
  );
}

const mockWithdrawal = (id: number, status: WithdrawHistoryItem["status"], hoursAgo: number, rest: Partial<WithdrawHistoryItem>): WithdrawHistoryItem => ({
  id: String(id), status, currency: "LTC", decimals: 8, chainId: 100003, toAddress: "ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9", memo: null,
  amount: "151000000", sendAmount: "150000000", platformFee: "755000", gasFee: "245000",
  amountUsd: "143.45", sendAmountUsd: "142.50", platformFeeUsd: "0.72", gasFeeUsd: "0.23",
  txHash: status === "done" ? "a91b".padEnd(64, "7") : null, explorerUrl: null,
  createdAt: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(), ...rest,
});
const mockWithdrawals = [
  mockWithdrawal(102, "processing", 0.05, {}),
  mockWithdrawal(101, "done", 30, { currency: "XRP", decimals: 6, chainId: 100008, toAddress: "rEb8TK3gBgk5auZkwc6sHnwrGVJH8DuaLh", memo: "4242", sendAmount: "25000000", sendAmountUsd: "13.00" }),
];
let mockAddresses: SavedAddress[] = [
  { id: 1, label: "Binance", address: "ltc1qexampleexampleexampleexampleexample00", memo: null, chainId: 100003, chainName: "Litecoin", createdAt: new Date(Date.now() - 9 * 86_400_000).toISOString() },
];

/* Linking: survives the reload that stands in for the other platform's login. Kick is
 * new, Telegram has its own balance; a second Telegram after that is refused. */
const LINKS_KEY = "coindrop.mock.links";
interface MockLinks extends LinksResponse {
  doneAt?: number;
  pending?: LinkOffer;
}
const readLinks = (): MockLinks =>
  JSON.parse(sessionStorage.getItem(LINKS_KEY) ?? "null") ?? { accounts: [{ platform: "discord", username: "nova" }], offer: null };
const writeLinks = (links: MockLinks) => sessionStorage.setItem(LINKS_KEY, JSON.stringify(links));

export function mockOfferLink(platform: LinkPlatform): void {
  const merge = platform === "telegram";
  writeLinks({
    ...readLinks(),
    offer: { id: Date.now(), platform, username: `nova_${platform}`, kind: merge ? "merge" : "new", totalUsd: merge ? "42.18" : null, detail: null },
  });
}

// Mock usernames: someone else already has "taken_name"; the mock user starts with none.
const mockHandles = new Map<string, "me" | "other">([["taken_name", "other"]]);
let mockHandle: string | null = null;
let mockChangeableAt: string | null = null;
const MOCK_HANDLE_RULES = "3-20 characters: letters, numbers and _, starting with a letter.";

function mockHandleProblem(name: string): string | null {
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(name)) return `Usernames are ${MOCK_HANDLE_RULES}`;
  if (/coindrop|admin|official|support|moderator|staff/.test(name)) {
    return "That username is reserved. Try another one.";
  }
  return null;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method ?? "get").toLowerCase();
  const raw = config.url ?? "";
  const url = new URL(raw, "http://mock.local");
  const path = url.pathname.replace(/\/$/, "");

  // axios hands a custom adapter its `params` separately from the URL —
  // fold them in so route handlers see one query bag.
  const params = (config.params ?? {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }

  await delay(260 + Math.random() * 260);

  if (path === "/auth/me" && method === "get") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    return ok({ user: { ...MOCK_USER, handle: mockHandle } }, config);
  }

  if (path === "/auth/logout" && method === "post") {
    mockSession.end();
    return ok({ ok: true }, config);
  }

  const depositMatch = path.match(/^\/wallet\/deposit\/([A-Z0-9]+)$/i);
  if (depositMatch && method === "get") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    const coin = MOCK_CURRENCIES.find((c) => c.symbol === depositMatch[1].toUpperCase());
    if (!coin) fail(404, `${depositMatch[1].toUpperCase()} isn't supported.`, config);
    const memo = coin!.chainName === "XRP" || coin!.chainName === "WAX";
    return ok(
      {
        symbol: coin!.symbol,
        chainName: coin!.chainName,
        address: coin!.symbol === "BCH" ? "qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a" : coin!.symbol === "LNBTC" ? "nova42@pay.example.com" : coin!.chainId === 1 || coin!.chainId === 56 ? "0x9f3c0d5be2a1c4e7b8d6f2a3c5e7d9b1a3c5e7f9" : `mock-${coin!.symbol.toLowerCase()}-deposit-address`,
        memo: coin!.chainName === "WAX" ? "nova42" : coin!.chainName === "TON" ? "1042" : null,
        destinationTag: coin!.chainName === "XRP" && memo ? "4242" : null,
        note: coin!.symbol === "BTC" ? "Deposit at least $5 of BTC. Smaller deposits wait until yours add up to that." : null,
        lnurl: coin!.symbol === "LNBTC" ? "LNURL1DP68GURN8GHJ7URP0YHX27RPD4CXCEFWVDHK6TEWWAJKCMPDDDHX7AMW9AKXUATJD3CZ7MN0WESNGVSNGNKML" : null,
        qr: coin!.symbol === "BCH" ? "bitcoincash:qpm2qsznhks23z7629mms6s4cwef74vcwvy22gdx6a" : null,
        legacyAddress: coin!.symbol === "BCH" ? "1BpEi6DfDAUFd7GtittLSdBeYJvcoaVggu" : null,
      },
      config,
    );
  }

  if (path === "/wallet/deposit/LNBTC/invoice" && method === "post") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    const { amount } = JSON.parse(String(config.data)) as { amount: string };
    if (Number(amount) < 200) fail(400, "The smallest deposit is $0.10.", config);
    return ok({ invoice: `lnbc${amount}0n1${"q9x8gf2tvd".repeat(28)}`, amount, expiresInSeconds: 86400 }, config);
  }

  if (path === "/wallet/currencies" && method === "get") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    return ok({ currencies: MOCK_CURRENCIES }, config);
  }

  if (path === "/wallet/balances" && method === "get") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    return ok(MOCK_BALANCES, config);
  }

  if (path === "/wallet/transactions" && method === "get") {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    return ok(transactionsPage(url.searchParams), config);
  }

  if (path.startsWith("/wallet/swap") && !mockSession.isActive()) fail(401, "Not signed in", config);

  if (path === "/wallet/swap/assets" && method === "get") {
    const assets = SWAP_ASSETS.map((a) => ({
      currencyId: a.currencyId, symbol: a.symbol, decimals: a.decimals,
      chainId: a.chainId, chainName: a.chainName, isToken: a.isToken,
    }));
    return ok({ assets, feeBps: 100 }, config);
  }

  if (path === "/wallet/swap/quote" && method === "post") {
    const body = JSON.parse(String(config.data ?? "{}"));
    // Typing 13 shows the "no route" message.
    const quote = Number(body.amount) > 0 && !String(body.amount).startsWith("13") ? mockQuote(body) : null;
    if (!quote) fail(422, "No route found for this swap right now.", config);
    return ok(quote, config);
  }

  if (path === "/wallet/swap/confirm" && method === "post") {
    const q = JSON.parse(atob(JSON.parse(String(config.data ?? "{}")).token));
    const from = SWAP_ASSETS.find((a) => a.symbol === q.fromSymbol)!;
    const to = SWAP_ASSETS.find((a) => a.symbol === q.toSymbol)!;
    const steps = mockSteps(from, to);
    const twoSteps = steps.length === 2;
    const swap = {
      route: { steps }, legCount: twoSteps ? 2 : 1, leg: 1,
      hubSymbol: twoSteps ? "SOL" : null, hubDecimals: twoSteps ? 9 : null, amountHub: null, hubCredited: null,
      stopsHalfway: twoSteps && String(q.amount).startsWith("77"),
      id: mockSwaps.length + 1, status: "pending" as const, progress: "awaiting_deposit" as const,
      fromSymbol: from.symbol, toSymbol: to.symbol, fromDecimals: from.decimals, toDecimals: to.decimals,
      amountIn: q.amount, networkFee: q.fee, expectedOut: q.out, minOut: q.min, amountOut: null,
      amountRefunded: null, feeBps: 100, depositTxHash: null, payoutTxHash: null,
      createdAt: new Date().toISOString(), settledAt: null, startedAt: Date.now(),
    };
    mockSwaps.unshift(swap);
    return ok({ swap: advance(swap) }, config);
  }

  if (path === "/wallet/swap" && method === "get") {
    return ok({ swaps: mockSwaps.map(advance), nextCursor: null }, config);
  }

  const swapMatch = path.match(/^\/wallet\/swap\/(\d+)$/);
  if (swapMatch && method === "get") {
    const swap = mockSwaps.find((s) => s.id === Number(swapMatch[1]));
    if (!swap) fail(404, "Swap not found.", config);
    return ok(advance(swap), config);
  }

  if (/^\/wallet\/(withdraw|addresses)/.test(path) && !mockSession.isActive()) fail(401, "Not signed in", config);

  if (path === "/wallet/withdraw" && method === "get") {
    return ok({ withdrawals: mockWithdrawals, nextCursor: null }, config);
  }

  const withdrawMatch = path.match(/^\/wallet\/withdraw\/(\d+)$/);
  if (withdrawMatch && method === "get") {
    const withdrawal = mockWithdrawals.find((w) => w.id === withdrawMatch[1]);
    if (!withdrawal) fail(404, "Withdrawal not found.", config);
    return ok(withdrawal, config);
  }

  if (path === "/wallet/addresses" && method === "get") return ok({ addresses: mockAddresses }, config);

  if (path === "/wallet/addresses" && method === "post") {
    const body = JSON.parse(String(config.data ?? "{}"));
    const from = mockWithdrawals.find((w) => w.id === String(body.withdrawalId));
    if (!from) fail(404, "Withdrawal not found.", config);
    if (mockAddresses.some((a) => a.chainId === from!.chainId && a.label === body.label)) {
      fail(409, "You already use that name on this network. Pick another one.", config);
    }
    const saved: SavedAddress = {
      id: Date.now(), label: body.label, address: from!.toAddress, memo: from!.memo,
      chainId: from!.chainId!, chainName: from!.currency === "XRP" ? "XRP" : "Litecoin", createdAt: new Date().toISOString(),
    };
    mockAddresses = [...mockAddresses, saved];
    return ok(saved, config);
  }

  const addressMatch = path.match(/^\/wallet\/addresses\/(\d+)$/);
  if (addressMatch && method === "delete") {
    mockAddresses = mockAddresses.filter((a) => a.id !== Number(addressMatch[1]));
    return ok("", config);
  }

  if (path === "/wallet/notifications" && method === "get") {
    return ok({ notifications: mockNotifications, nextCursor: null, unseenCount: mockNotifications.filter((n) => !n.seen).length }, config);
  }

  if (path.startsWith("/wallet/notifications/") && path.endsWith("seen") && method === "post") {
    mockNotifications = mockNotifications.map((n) => (path.endsWith(`/${n.id}/seen`) || path === "/wallet/notifications/seen" ? { ...n, seen: true } : n));
    return ok({ status: "seen" }, config);
  }

  if (path.startsWith("/wallet/links")) {
    if (!mockSession.isActive()) fail(401, "Not signed in", config);
    const links = readLinks();
    if (path === "/wallet/links") return ok({ accounts: links.accounts, offer: links.offer }, config);
    if (method === "delete") {
      writeLinks({ ...links, offer: null });
      return ok("", config);
    }
    if (method === "post") {
      writeLinks({ ...links, offer: null, pending: links.offer ?? undefined, doneAt: Date.now() + 3000 });
      return ok({ status: "linking", detail: null }, config);
    }
    if (Date.now() < (links.doneAt ?? 0)) return ok({ status: "linking", detail: null }, config);
    const { pending } = links;
    if (pending && !links.accounts.some((a) => a.platform === pending.platform)) {
      writeLinks({ accounts: [...links.accounts, pending], offer: null });
    }
    return ok({ status: "linked", detail: null }, config);
  }

  if (path === "/wallet/username" && method === "get") {
    return ok({ handle: mockHandle, changeableAt: mockChangeableAt, rules: MOCK_HANDLE_RULES }, config);
  }

  const availableMatch = path.match(/^\/wallet\/username\/(.+)\/available$/);
  if (availableMatch && method === "get") {
    const name = decodeURIComponent(availableMatch[1]).trim().replace(/^@/, "").toLowerCase();
    const problem = mockHandleProblem(name);
    if (problem) return ok({ available: false, detail: problem }, config);
    return ok({ available: !mockHandles.has(name), handle: name }, config);
  }

  if (path === "/wallet/username" && method === "post") {
    const body = typeof config.data === "string" ? JSON.parse(config.data) : (config.data ?? {});
    const name = String(body.handle ?? "").trim().replace(/^@/, "").toLowerCase();
    const problem = mockHandleProblem(name);
    if (problem) fail(400, problem, config);
    if (mockHandles.get(name) === "other") fail(400, `${name} is taken. Try another one.`, config);
    mockHandles.set(name, "me");
    mockHandle = name;
    // the real backend makes you wait 30 days before the next change
    mockChangeableAt = new Date(Date.now() + 30 * 86_400_000).toISOString();
    return ok({ handle: name, changeableAt: mockChangeableAt }, config);
  }

  fail(404, `No mock handler for ${method.toUpperCase()} ${path}`, config);
};
