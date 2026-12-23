import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanAmount, parseUnits, toUnits } from "../src/lib/format.ts";

/** Feeds the text in one key at a time, the way a phone keyboard does. */
function type(text: string, decimals: number): string {
  let value = "";
  for (const key of text) value = cleanAmount(value + key, decimals) ?? value;
  return value;
}

test("a comma is a decimal point, never dropped", () => {
  assert.equal(cleanAmount("0,001", 8), "0.001");
  assert.equal(type("0,001", 8), "0.001");
  assert.equal(toUnits(type("0,001", 8), 8), "100000"); // was 100000000: 1 BTC
  assert.equal(toUnits(type("1,5", 6), 6), "1500000");
});

test("typing never makes an amount jump", () => {
  assert.equal(type("1.234,", 8), "1.234");
  assert.equal(type("1,234,5", 8), "1.2345");
  assert.equal(type("1.2.3", 8), "1.23");
});

test("a pasted amount with thousands separators keeps its size", () => {
  assert.equal(cleanAmount("1,234.56", 8), "1234.56");
  assert.equal(cleanAmount("1,234,567", 8), "1234567");
  assert.equal(cleanAmount(" 0.5 ", 8), "0.5");
});

test("anything that isn't a plain amount is refused", () => {
  for (const bad of ["1e-3", "-5", "abc", "1.234,56", "0x10", "$5"]) assert.equal(cleanAmount(bad, 8), null, bad);
});

test("digits the coin can't hold are cut, not rounded up", () => {
  assert.equal(cleanAmount("1.23456789", 6), "1.234567");
  assert.equal(cleanAmount("5.", 0), "5");
  assert.equal(cleanAmount("", 8), "");
});

test("toUnits gives null when there's nothing to send", () => {
  for (const none of ["", ".", "0", "0.00", "0,5", "1e5", "-1"]) assert.equal(toUnits(none, 8), null, none);
  assert.equal(toUnits("0.000000001", 8), null); // below the coin's smallest unit
  assert.equal(toUnits("5.", 8), "500000000");
  assert.equal(toUnits(".5", 8), "50000000");
  assert.equal(toUnits("0.75", 18), "750000000000000000");
});

test("parseUnits throws instead of guessing", () => {
  for (const bad of ["0,001", "1e-3", "-5", "1.2.3", "abc"]) assert.throws(() => parseUnits(bad, 8), RangeError, bad);
  assert.equal(parseUnits("0.5", 8), "50000000");
  assert.equal(parseUnits("", 8), "0");
});
