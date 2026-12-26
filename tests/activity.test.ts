import assert from "node:assert/strict";
import { test } from "node:test";
import { latestActivity } from "../src/features/wallet/activity.ts";
import type { Transaction, WithdrawHistoryItem } from "../src/api/types.ts";

const tip = (id: string, timestamp: string) => ({ id, timestamp }) as Transaction;
const out = (id: string, createdAt?: string) => ({ id, createdAt }) as WithdrawHistoryItem;

test("tips and withdrawals in one list, newest first", () => {
  const rows = latestActivity(
    [tip("tx_3", "2026-12-27T10:00:00Z"), tip("tx_1", "2026-12-25T10:00:00Z")],
    [out("9", "2026-12-26T10:00:00Z"), out("8", "2026-12-24T10:00:00Z")],
    3,
  );
  assert.deepEqual(rows.map((r) => r.id), ["tx_3", "withdrawal_9", "tx_1"]);
});

test("either list can be empty, and a withdrawal without a date is left out", () => {
  assert.deepEqual(latestActivity([], [], 5), []);
  assert.deepEqual(latestActivity([], [out("1", "2026-12-24T10:00:00Z"), out("2")], 5).map((r) => r.id), ["withdrawal_1"]);
  assert.equal(latestActivity([tip("tx_1", "2026-12-25T10:00:00Z")], [], 5).length, 1);
});
