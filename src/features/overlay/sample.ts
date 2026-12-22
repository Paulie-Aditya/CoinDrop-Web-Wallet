import type { RunningDrop, TipEvent } from "../../api/overlay";

/** Shown by the preview and "Send a test alert". */
export const SAMPLE_TIP: TipEvent = {
  id: -1,
  name: "LuckyViewer",
  amount: "5 USDC",
  usd: "5.00",
  message: "Great stream, keep it up!",
};

export const SAMPLE_DROP: RunningDrop = {
  id: -1,
  host: "LuckyViewer",
  amount: "25 USDC",
  people: 18,
  secondsLeft: 42,
  subsOnly: false,
  command: "!join",
};
