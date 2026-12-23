import assert from "node:assert/strict";
import { test } from "node:test";
import { afterFailedConfirm, quoteIsStale, sameSend } from "../src/features/wallet/sendSafety.ts";

const quote = { toPublicId: "5", symbol: "BTC", decimals: 8, amount: "100000" };

test("a refreshed quote only counts as the same send if person, coin and amount all match", () => {
  assert.equal(sameSend(quote, { ...quote }), true);
  assert.equal(sameSend(quote, { ...quote, toPublicId: "6" }), false); // the username moved to someone else
  assert.equal(sameSend(quote, { ...quote, amount: "100001" }), false);
  assert.equal(sameSend(quote, { ...quote, symbol: "LTC" }), false);
});

test("a quote is refreshed shortly before the server would refuse it", () => {
  assert.equal(quoteIsStale({ quotedAt: 1_000, expiresInSeconds: 30 }, 1_000 + 24_000), false);
  assert.equal(quoteIsStale({ quotedAt: 1_000, expiresInSeconds: 30 }, 1_000 + 25_000), true);
  assert.equal(quoteIsStale({ quotedAt: 1_000, expiresInSeconds: 30 }, 1_000 + 600_000), true);
});

test("only a rate limit, refused before anything is spent, may be tried again", () => {
  assert.equal(afterFailedConfirm(429), "retry");
});

test("no answer or a server error might have gone through, so it's never retried", () => {
  for (const status of [null, 500, 502, 503, 504]) assert.equal(afterFailedConfirm(status), "unknown", String(status));
});

test("a clear refusal means starting again, not resending", () => {
  for (const status of [400, 403, 409]) assert.equal(afterFailedConfirm(status), "refused", String(status));
});
