import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestUsernames } from "../src/features/profile/suggestUsername.ts";

test("a name that already fits is kept, then tried with the CoinDrop ID", () => {
  assert.deepEqual(suggestUsernames("max_drops", 57), ["max_drops", "max_drops57"]);
  assert.deepEqual(suggestUsernames("Max_", 57), ["max_", "max_57"]);
});

test("everything else is cleaned up to fit the rules", () => {
  assert.equal(suggestUsernames("max.drops", 57)[0], "max_drops");
  assert.equal(suggestUsernames("0xmax", 57)[0], "xmax");
  assert.equal(suggestUsernames("José Núñez!", 57)[0], "jose_nunez");
  assert.equal(suggestUsernames("_max_", 57)[0], "max");
});

test("too short on its own only works with the ID", () => {
  assert.deepEqual(suggestUsernames("Al", 5716), ["al5716"]);
  assert.deepEqual(suggestUsernames("a", 5), []);
});

test("nothing usable suggests nothing", () => {
  for (const name of ["", "123456789012345678", "🔥🔥", "Макс", "___"]) {
    assert.deepEqual(suggestUsernames(name, 57), [], name);
  }
});

test("never breaks the rules the backend enforces", () => {
  const long = "a_very_long_name_that_goes_on";
  for (const name of [long, "abcdefghijklmnopqrs.tuv", "9_9_nine", "x y z", "MAX", "ａｂｃ"]) {
    for (const s of suggestUsernames(name, 1234567)) assert.match(s, /^[a-z][a-z0-9_]{2,19}$/, name);
  }
  assert.equal(suggestUsernames(long, 57)[1], "a_very_long_name_t57");
});
