import assert from "node:assert/strict";
import { test } from "node:test";
import { findSaved, onNetwork } from "../src/features/wallet/savedAddresses.ts";
import type { SavedAddress } from "../src/api/types.ts";

const s = (id: number, chainId: number, address: string, memo: string | null = null): SavedAddress => ({
  id, chainId, address, memo, label: `a${id}`, chainName: null, createdAt: "2026-12-27T10:00:00Z",
});
const list = [s(1, 1, "0xAbc"), s(2, 137, "0xAbc"), s(3, 9, "rX", "42")];

test("only addresses on the coin's own network are offered", () => {
  assert.deepEqual(onNetwork(list, 137).map((a) => a.id), [2]);
  assert.deepEqual(onNetwork(list, null), []);
  assert.deepEqual(onNetwork(list, undefined), []);
});

test("a name is only shown for exactly that address, memo and network", () => {
  assert.equal(findSaved(list, 1, " 0xAbc ", "")?.id, 1);
  assert.equal(findSaved(list, 9, "rX", "42")?.id, 3);
  assert.equal(findSaved(list, 9, "rX", null), undefined);
  assert.equal(findSaved(list, 9, "rX", "43"), undefined);
  assert.equal(findSaved(list, 1, "0xabc", null), undefined);
  assert.equal(findSaved(list, 56, "0xAbc", null), undefined);
});
