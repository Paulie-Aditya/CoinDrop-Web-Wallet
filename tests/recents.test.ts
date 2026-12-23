import assert from "node:assert/strict";
import { test } from "node:test";
import { withRecent } from "../src/features/wallet/recents.ts";

const p = (n: number, username = `u${n}`) => ({ publicId: String(n), username });

test("newest first, one entry per person, five at most", () => {
  let list = [1, 2, 3, 4, 5, 6].reduce((acc, n) => withRecent(acc, p(n)), [] as ReturnType<typeof p>[]);
  assert.deepEqual(list.map((r) => r.publicId), ["6", "5", "4", "3", "2"]);
  list = withRecent(list, p(3, "renamed"));
  assert.deepEqual(list.map((r) => r.publicId), ["3", "6", "5", "4", "2"]);
  assert.equal(list[0].username, "renamed");
});
