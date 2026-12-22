import { http } from "./http";
import { API_URL } from "./config";

export interface OverlaySettings {
  style: "card" | "banner" | "text";
  accent: string;
  background: string;
  textColor: string;
  size: "small" | "medium" | "large";
  position: "top" | "center" | "bottom";
  /** {name} and {amount} are filled in */
  template: string;
  sound: "coin" | "chime" | "pop" | "none";
  volume: number;
  seconds: number;
  minUsd: number;
  showUsd: boolean;
  showMessages: boolean;
  showServerTips: boolean;
  showDrops: boolean;
  blockedWords: string[];
  goalOn: boolean;
  goalTitle: string;
  goalUsd: number;
}

export interface Overlay {
  token: string;
  settings: OverlaySettings;
  defaults: OverlaySettings;
  /** tipCommand: how viewers type it in this channel, e.g. "!tip" or "!cd tip" */
  kick: { username: string | null; linked: boolean; installed: boolean; tipCommand: string };
  publicId: string;
  username: string;
}

export interface TipEvent {
  id: number;
  name: string;
  /** "2.5 USDC" */
  amount: string;
  usd: string | null;
  message: string | null;
}

/** An airdrop taking joins in the streamer's Kick chat right now. */
export interface RunningDrop {
  id: number;
  host: string;
  amount: string;
  people: number;
  secondsLeft: number;
  subsOnly: boolean;
  command: string;
}

export interface OverlayFeed {
  cursor: number;
  events: TipEvent[];
  testSeq: number;
  goalRaisedUsd: string | null;
  drop: RunningDrop | null;
  settings: Omit<OverlaySettings, "blockedWords">;
}

export interface TipPageOwner {
  publicId: string;
  username: string;
  messages: boolean;
}

export const fetchOverlay = async () => (await http.get<Overlay>("/wallet/overlay")).data;
export const saveOverlay = async (changes: Partial<OverlaySettings>) =>
  (await http.put<Overlay>("/wallet/overlay", changes)).data;
export const resetOverlayLink = async () => (await http.post<Overlay>("/wallet/overlay/reset")).data;
export const sendTestAlert = async () => void (await http.post("/wallet/overlay/test"));
export const restartGoal = async () => void (await http.post("/wallet/overlay/goal/restart"));
export const fetchTipPage = async (publicId: string) =>
  (await http.get<TipPageOwner>(`/overlay/page/${encodeURIComponent(publicId)}`)).data;

/** Polled from inside OBS: plain fetch, no cookies. null = the link was replaced. */
export async function fetchFeed(token: string, after: number | null, goal: boolean): Promise<OverlayFeed | null> {
  const query = new URLSearchParams();
  if (after !== null) query.set("after", String(after));
  if (goal) query.set("goal", "1");
  const res = await fetch(`${API_URL}/overlay/feed/${encodeURIComponent(token)}?${query}`, { credentials: "omit" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`feed ${res.status}`);
  return res.json();
}

/** The secret sits after the #, so it never reaches a web server's logs or analytics.
 *  `show` leaves out the other part, for streamers who want them in different places. */
export type OverlayPart = "alerts" | "bars";
export const overlayLink = (token: string, show?: OverlayPart) =>
  `${window.location.origin}/overlay/live${show ? `?show=${show}` : ""}#${token}`;
export const tipPageLink = (publicId: string) => `${window.location.origin}/tip/${publicId}`;
