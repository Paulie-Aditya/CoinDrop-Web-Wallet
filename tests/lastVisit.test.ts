import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { forgetLastVisit, keepLastVisit, restoreLastVisit } from "../src/lib/lastVisit.ts";

const KEY = "coindrop.lastVisit.v1";
const DAY = 24 * 60 * 60_000;
const user = (id: string) => ({ id, username: `u${id}`, handle: null, avatarUrl: null, platform: "discord", publicId: 1 });
const money = (totalUsd: string) => ({ totalUsd, balances: [] });

function setUp(saved?: unknown) {
  const kept = new Map<string, string>(saved === undefined ? [] : [[KEY, JSON.stringify(saved)]]);
  const store = {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const read = () => JSON.parse(kept.get(KEY) ?? "null");
  const answer = (key: string[], value: unknown) =>
    client.fetchQuery({ queryKey: key, queryFn: () => (value instanceof Error ? Promise.reject(value) : Promise.resolve(value)), staleTime: 0 }).catch(() => {});
  return { client, store, read, answer };
}
const signedOut = new Error("401");
const isSignedOut = (e: unknown) => e === signedOut;
const BAL = ["wallet", "balances"];

test("a visit is kept once both answers are in, and shown next time as old", async () => {
  const a = setUp();
  keepLastVisit(a.client, a.store, isSignedOut);
  await a.answer(BAL, money("5.00"));
  assert.equal(a.read(), null); // whose are they?
  await a.answer(["session"], user("1"));
  assert.equal(a.read().user.id, "1");
  assert.equal(a.read().balances.totalUsd, "5.00");

  const b = setUp(a.read());
  restoreLastVisit(b.client, b.store);
  assert.equal(b.client.getQueryState(BAL)?.dataUpdatedAt, 0);
  assert.deepEqual(b.client.getQueryData(BAL), money("5.00"));
  assert.equal(b.client.getQueryData<{ id: string }>(["session"])?.id, "1");
});

test("too old or unreadable is thrown away", () => {
  for (const saved of [
    { user: user("1"), balances: money("5"), savedAt: Date.now() - 8 * DAY },
    { user: user("1"), balances: null, savedAt: Date.now() },
    { user: user("1"), balances: money("5") },
    "nonsense",
  ]) {
    const { client, store, read } = setUp(saved);
    restoreLastVisit(client, store);
    assert.equal(client.getQueryData(["session"]), undefined);
    assert.equal(read(), null);
  }
});

test("a session that ended forgets the visit; a bad connection doesn't", async () => {
  const { client, store, read, answer } = setUp({ user: user("1"), balances: money("5"), savedAt: Date.now() });
  restoreLastVisit(client, store);
  keepLastVisit(client, store, isSignedOut);
  await answer(["session"], new Error("network"));
  assert.equal(read().user.id, "1");
  await answer(["session"], signedOut);
  assert.equal(read(), null);
});

test("someone else's sign-in never shows or keeps the first person's balances", async () => {
  const { client, store, read, answer } = setUp({ user: user("1"), balances: money("5"), savedAt: Date.now() });
  restoreLastVisit(client, store);
  keepLastVisit(client, store, isSignedOut);
  await answer(BAL, money("9.00")); // already the second person's, before we know that
  assert.equal(read().user.id, "1");
  assert.equal(read().balances.totalUsd, "5"); // not filed under the wrong name
  await answer(["session"], user("2"));
  assert.equal(client.getQueryData(BAL), undefined);
  assert.equal(read(), null);
  await answer(BAL, money("9.00"));
  assert.equal(read().user.id, "2");
  assert.equal(read().balances.totalUsd, "9.00");
});

test("nothing is written after logging out", async () => {
  const { client, store, read, answer } = setUp();
  keepLastVisit(client, store, isSignedOut);
  await answer(["session"], user("1"));
  const late = client.fetchQuery({ queryKey: BAL, queryFn: () => new Promise((r) => setTimeout(() => r(money("5")), 20)) }).catch(() => {});
  client.clear();
  forgetLastVisit(store);
  await late;
  assert.equal(read(), null);
});
