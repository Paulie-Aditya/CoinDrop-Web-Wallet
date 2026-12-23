import { http } from "./http";
import type { UsernameAvailability, UsernameStatus } from "./types";

/** Same rule the backend enforces (app/handles.py): 3–20 characters, letters,
 *  numbers and _, starting with a letter. Checked here only to give feedback
 *  while typing; the backend decides. */
export const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;

/** "@Paulie0069 " → "paulie0069", the way the backend stores it */
export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@/, "").toLowerCase();
}

export async function fetchUsername(): Promise<UsernameStatus> {
  const { data } = await http.get<UsernameStatus>("/wallet/username");
  return data;
}

export async function checkUsername(name: string): Promise<UsernameAvailability> {
  const { data } = await http.get<UsernameAvailability>(
    `/wallet/username/${encodeURIComponent(name)}/available`,
  );
  return data;
}

export async function saveUsername(handle: string): Promise<UsernameStatus> {
  const { data } = await http.post<UsernameStatus>("/wallet/username", { handle });
  return data;
}
