import { API_URL, USE_MOCK } from "./config";
import { http } from "./http";
import { mockOfferLink } from "./mock/adapter";
import type { LinkOutcome, LinkPlatform, LinksResponse } from "./types";

export async function fetchLinks(): Promise<LinksResponse> {
  const { data } = await http.get<LinksResponse>("/wallet/links");
  return data;
}

export async function confirmLink(id: number): Promise<LinkOutcome> {
  const { data } = await http.post<LinkOutcome>(`/wallet/links/${id}/confirm`);
  return data;
}

export async function cancelLink(id: number): Promise<void> {
  await http.delete(`/wallet/links/${id}`);
}

export async function fetchLinkOutcome(id: number): Promise<LinkOutcome> {
  const { data } = await http.get<LinkOutcome>(`/wallet/links/${id}`);
  return data;
}

/** Opens that platform's own login. It comes back here, still signed in as before, and
 *  `GET /wallet/links` then has the account they logged in to as `offer`. */
export function startLink(platform: LinkPlatform): void {
  if (USE_MOCK) {
    mockOfferLink(platform);
    window.location.reload();
    return;
  }
  const url = new URL(`${API_URL}/auth/${platform}`, window.location.origin);
  url.searchParams.set("link", "1");
  url.searchParams.set("redirect", window.location.origin + window.location.pathname);
  window.location.assign(url.toString());
}
