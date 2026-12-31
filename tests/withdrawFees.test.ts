import assert from "node:assert/strict";
import { test } from "node:test";
import { feesTakenOut } from "../src/features/wallet/withdrawFees.ts";

test("fees are on top unless the total is what was asked for", () => {
  assert.equal(feesTakenOut({ amount: "10100", sendAmount: "10000" }, "10000"), false);
  assert.equal(feesTakenOut({ amount: "10000", sendAmount: "9900" }, "10000"), true);
});

test("a free withdrawal takes nothing out", () => {
  assert.equal(feesTakenOut({ amount: "10000", sendAmount: "10000" }, "10000"), false);
});

test("nothing is claimed without the amount that was asked for", () => {
  assert.equal(feesTakenOut({ amount: "10000", sendAmount: "9900" }, undefined), false);
});
