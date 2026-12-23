export interface Recent {
  publicId: string;
  username: string;
}

const MAX = 5;
// per account, so a shared browser doesn't show one person's contacts to another
const key = (userId: string) => `coindrop.recents.${userId}`;

export function withRecent(list: Recent[], person: Recent): Recent[] {
  return [person, ...list.filter((r) => r.publicId !== person.publicId)].slice(0, MAX);
}

export function readRecents(userId: string): Recent[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(userId)) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((r): r is Recent => typeof r?.publicId === "string" && typeof r?.username === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveRecent(userId: string, person: Recent): void {
  try {
    localStorage.setItem(key(userId), JSON.stringify(withRecent(readRecents(userId), person)));
  } catch {
    /* storage blocked: there are just no recents */
  }
}
