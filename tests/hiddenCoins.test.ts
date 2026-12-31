import assert from "node:assert/strict";
import { test } from "node:test";
import { isSmall, listedCoins } from "../src/features/wallet/smallBalances.ts";

const b = (symbol: string, usdValue: string | null) => ({ symbol, usdValue });
const held = [b("SOL", "118.93"), b("EDGE", "1.00"), b("DORK", "0.47"), b("SHIT", "0"), b("NEW", null)];

test("small is under one dollar, and only when the worth is known", () => {
  assert.deepEqual(held.filter(isSmall).map((c) => c.symbol), ["DORK", "SHIT"]);
  assert.equal(isSmall(b("X", "0.9999")), true);
  assert.equal(isSmall(b("X", "")), false);
  assert.equal(isSmall(b("X", "oops")), false);
});

test("the list leaves out small ones only when asked to", () => {
  assert.deepEqual(listedCoins(held, [], false), held);
  assert.deepEqual(listedCoins(held, [], true).map((c) => c.symbol), ["SOL", "EDGE", "NEW"]);
});

test("coins hidden by hand stay hidden either way", () => {
  assert.deepEqual(listedCoins(held, ["SOL"], false).map((c) => c.symbol), ["EDGE", "DORK", "SHIT", "NEW"]);
  assert.deepEqual(listedCoins(held, ["SOL"], true).map((c) => c.symbol), ["EDGE", "NEW"]);
});
