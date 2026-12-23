import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchAll } from "../src/lib/fetchAll.ts";

const all = Array.from({ length: 250 }, (_, i) => ({ id: `t${i}`, at: 250 - i })); // newest first
const pages = (calls: (string | null)[]) => async (cursor: string | null) => {
  calls.push(cursor);
  const start = Number(cursor ?? 0);
  return { rows: all.slice(start, start + 100), nextCursor: start + 100 < all.length ? String(start + 100) : null };
};

test("collects every page", async () => {
  const calls: (string | null)[] = [];
  const rows = await fetchAll(pages(calls));
  assert.equal(rows.length, 250);
  assert.deepEqual(calls, [null, "100", "200"]);
});

test("stops once a page reaches past the range", async () => {
  const calls: (string | null)[] = [];
  await fetchAll(pages(calls), { isPast: (r) => r.at < 200 });
  assert.deepEqual(calls, [null]);
});

test("a row pushed onto the next page by a new one isn't counted twice", async () => {
  const rows = await fetchAll(async (cursor) =>
    cursor === null
      ? { rows: [{ id: "b" }, { id: "a" }], nextCursor: "2" }
      : { rows: [{ id: "a" }, { id: "z" }], nextCursor: null },
  );
  assert.deepEqual(rows.map((r) => r.id), ["b", "a", "z"]);
});

test("a failed page fails the whole export rather than leaving a gap", async () => {
  await assert.rejects(
    fetchAll(async (cursor) => {
      if (cursor) throw new Error("down");
      return { rows: [{ id: "a" }], nextCursor: "1" };
    }),
    /down/,
  );
});
