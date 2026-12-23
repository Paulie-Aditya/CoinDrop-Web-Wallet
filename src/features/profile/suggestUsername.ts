const MAX_LENGTH = 20;

/** Usernames to offer someone, best first, made from the name they signed in with: that
 *  name cleaned up to fit the rules in api/username.ts, then the same with their CoinDrop
 *  ID on the end in case it's taken. Empty when the name has nothing usable in it. */
export function suggestUsernames(name: string, publicId: number): string[] {
  const plain = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const base = /^[a-z][a-z0-9_]*$/.test(plain)
    ? plain
    : plain.replace(/[^a-z0-9_]+/g, "_").replace(/^[^a-z]+/, "").replace(/_+$/, "");
  if (!base) return [];

  const id = String(publicId);
  return [base.slice(0, MAX_LENGTH), base.slice(0, MAX_LENGTH - id.length) + id].filter((s) => s.length >= 3);
}
