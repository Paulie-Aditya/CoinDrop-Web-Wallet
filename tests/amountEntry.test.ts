import assert from "node:assert/strict";
import { test } from "node:test";
import { pricePerCoin, rewrite, shownText, typedUnits, typeMax, type Typed } from "../src/features/wallet/amountEntry.ts";

const btc = { symbol: "BTC", decimals: 8, amount: "4120000", usdValue: "2636.80" }; // $64,000 each
const eth = { symbol: "ETH", decimals: 18, amount: "750000000000000000", usdValue: "2325.00" }; // $3,100 each
const usdc = { symbol: "USDC", decimals: 6, amount: "340500000", usdValue: "340.50" };
const pepe = { symbol: "PEPE", decimals: 18, amount: "1234567890123456789012345", usdValue: "12.10" };
const typed = (text: string, symbol: string, unit: string | null): Typed => ({ text, symbol, unit, exact: null });

test("dollars become that many dollars of the coin", () => {
  assert.equal(typedUnits(typed("20", "BTC", "USD"), btc, "USD", 1), "31250");
  assert.equal(typedUnits(typed("20.50", "USDC", "USD"), usdc, "USD", 1), "20500000");
  assert.equal(typedUnits(typed("31", "ETH", "USD"), eth, "USD", 1), "10000000000000000");
});

test("another display money uses its own rate", () => {
  assert.equal(typedUnits(typed("1600", "USDC", "INR"), usdc, "INR", 80), "20000000");
});

test("a coin amount is untouched by prices", () => {
  assert.equal(typedUnits(typed("0.01", "BTC", null), btc, null, 80), "1000000");
  assert.equal(typedUnits(typed("0.01", "BTC", null), { ...btc, usdValue: null }, null, 1), "1000000");
});

test("a dollar amount never turns into that many coins", () => {
  const twenty = typed("20", "USDC", "USD");
  // the price went away, so the field fell back to coins
  assert.equal(typedUnits(twenty, { ...usdc, usdValue: null }, null, 1), null);
  assert.equal(shownText(twenty, usdc, null), "");
  assert.equal(typedUnits(twenty, { ...usdc, usdValue: null }, "USD", 1), null);
  assert.equal(typedUnits(twenty, { ...usdc, usdValue: "0.00" }, "USD", 1), null);
  // the display money changed under it
  assert.equal(typedUnits(twenty, usdc, "INR", 80), null);
  // the coin changed under it
  assert.equal(typedUnits(twenty, btc, "USD", 1), null);
  assert.equal(typedUnits(typeMax(usdc, "USD", 1), btc, "USD", 1), null);
  assert.equal(typedUnits(twenty, undefined, "USD", 1), null);
});

test("nothing typed, or not yet an amount, sends nothing", () => {
  assert.equal(typedUnits(null, btc, "USD", 1), null);
  for (const text of ["", ".", "0", "0.00", "0."]) assert.equal(typedUnits(typed(text, "BTC", "USD"), btc, "USD", 1), null, text);
});

test("Max is exactly the balance in either unit", () => {
  for (const coin of [btc, eth, usdc, pepe]) {
    assert.equal(typedUnits(typeMax(coin, null, 1), coin, null, 1), coin.amount, coin.symbol);
    assert.equal(typedUnits(typeMax(coin, "USD", 1), coin, "USD", 1), coin.amount, coin.symbol);
    assert.equal(typedUnits(typeMax(coin, "INR", 83.17), coin, "INR", 83.17), coin.amount, coin.symbol);
  }
  assert.equal(typeMax(btc, "USD", 1).text, "2636.80");
});

test("typing the worth of the whole balance takes the balance, a cent more is too much", () => {
  for (const coin of [btc, eth, usdc, pepe]) {
    const all = typedUnits(typed(coin.usdValue, coin.symbol, "USD"), coin, "USD", 1)!;
    assert.ok(BigInt(all) <= BigInt(coin.amount), coin.symbol);
    const over = typedUnits(typed((Number(coin.usdValue) + 0.01).toFixed(2), coin.symbol, "USD"), coin, "USD", 1)!;
    assert.ok(BigInt(over) > BigInt(coin.amount), coin.symbol);
  }
});

test("switching units keeps the same amount", () => {
  const units = "1234567";
  const asMoney = rewrite(units, btc, "USD", 1)!;
  assert.equal(asMoney.text, "790.12");
  assert.equal(typedUnits(asMoney, btc, "USD", 1), units); // not re-derived from the rounded $790.12
  const back = rewrite(units, btc, null, 1)!;
  assert.equal(back.text, "0.01234567");
  assert.equal(typedUnits(back, btc, null, 1), units);
  for (const coin of [btc, eth, usdc, pepe]) {
    const max = typeMax(coin, "USD", 1).exact;
    assert.equal(typedUnits(rewrite(max, coin, null, 1), coin, null, 1), coin.amount, coin.symbol);
    assert.equal(typedUnits(rewrite(coin.amount, coin, "USD", 1), coin, "USD", 1), coin.amount, coin.symbol);
  }
  assert.equal(rewrite(null, btc, "USD", 1), null);
});

test("a coin amount from money is shown tidy, and what's shown is what's sent", () => {
  const units = typedUnits(typed("20", "ETH", "USD"), eth, "USD", 1);
  const back = rewrite(units, eth, null, 1)!;
  assert.equal(back.text, "0.00645161");
  assert.equal(typedUnits(back, eth, null, 1), "6451610000000000");
  assert.equal(rewrite("1000", eth, null, 1)!.text, "0.000000000000001"); // never tidied to 0
});

test("no price, no money entry", () => {
  for (const usdValue of [null, "0.00", ""]) assert.equal(pricePerCoin({ ...btc, usdValue }, 1), null);
  assert.equal(pricePerCoin({ ...btc, amount: "0", usdValue: "0.00" }, 1), null);
  assert.equal(pricePerCoin(undefined, 1), null);
  assert.equal(pricePerCoin(usdc, 80), 80);
});

test("the rounded balance worth is never off by more than half a cent of money", () => {
  // the server rounds usdValue to the cent, so the price drawn from it is a little off
  const real = 0.0349 / 3; // $ per coin, 3 coins held
  const coin = { symbol: "X", decimals: 8, amount: "300000000", usdValue: "0.03" };
  const units = typedUnits(typed("0.02", "X", "USD"), coin, "USD", 1)!;
  assert.ok(Math.abs((Number(units) / 1e8) * real - 0.02) <= 0.005);
});
