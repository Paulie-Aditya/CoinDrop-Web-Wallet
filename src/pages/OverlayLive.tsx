import { useEffect, useRef, useState } from "react";
import { fetchFeed, type OverlayFeed, type OverlayPart, type RunningDrop, type TipEvent } from "../api/overlay";
import { OverlayStage } from "../features/overlay/OverlayStage";
import { SAMPLE_TIP } from "../features/overlay/sample";
import { playSound } from "../features/overlay/sounds";

const POLL_MS = 3000;
const RETRY_MS = 10_000;
const GOAL_EVERY = 10; // polls; it also refreshes with each tip
const MAX_WAITING = 30;
const LEAVE_MS = 350;
// null shows everything
const PART = new URLSearchParams(window.location.search).get("show") as OverlayPart | null;

/** The page inside OBS. Runs for hours unattended: any failure just means "try again". */
export function OverlayLive() {
  const [settings, setSettings] = useState<OverlayFeed["settings"] | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const [tip, setTip] = useState<TipEvent | null>(null);
  const [drop, setDrop] = useState<RunningDrop | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [dead, setDead] = useState(false);
  const live = useRef<OverlayFeed["settings"] | null>(null);

  useEffect(() => {
    const token = window.location.hash.slice(1);
    const waiting: TipEvent[] = [];
    const seen = new Set<number>();
    let start: number | null = null; // tips from before OBS opened aren't replayed
    let cursor: number | null = null;
    let testSeq: number | null = null;
    let sample = -1;
    let polls = 0;
    let wantGoal = true;
    let showing = false;
    let stopped = false;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    };

    function showNext() {
      const next = waiting.shift();
      const s = live.current;
      if (!next || !s) { showing = false; return; }
      showing = true;
      setLeaving(false);
      setTip(next);
      playSound(s.sound, s.volume);
      later(() => {
        setLeaving(true);
        later(() => { setTip(null); showNext(); }, LEAVE_MS);
      }, s.seconds * 1000);
    }

    async function poll() {
      let wait = POLL_MS;
      try {
        const feed = await fetchFeed(token, cursor, wantGoal || polls % GOAL_EVERY === 0);
        if (stopped) return;
        if (!feed) { setDead(true); return; }
        polls++;
        const goalJustOn = feed.settings.goalOn && !live.current?.goalOn;
        live.current = feed.settings;
        setSettings(feed.settings);
        setDrop(feed.drop);
        if (feed.goalRaisedUsd !== null) setGoal(Number(feed.goalRaisedUsd));

        start ??= feed.cursor;
        const fresh = feed.events.filter((e) => e.id > start! && !seen.has(e.id));
        fresh.forEach((e) => seen.add(e.id));
        if (PART !== "bars") waiting.push(...fresh);
        cursor = feed.cursor;
        wantGoal = fresh.length > 0 || goalJustOn;
        if (PART !== "bars" && testSeq !== null && feed.testSeq > testSeq) waiting.push({ ...SAMPLE_TIP, id: sample-- });
        testSeq = feed.testSeq;
        waiting.splice(MAX_WAITING);
        if (!showing) showNext();
      } catch {
        wait = RETRY_MS;
      }
      if (!stopped) later(() => void poll(), wait);
    }

    void poll();
    return () => {
      stopped = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Counts down between polls. A drop that has ended goes away by itself, even if polling fails.
  useEffect(() => {
    if (!drop) return;
    const id = window.setTimeout(
      () => setDrop(drop.secondsLeft > 1 ? { ...drop, secondsLeft: drop.secondsLeft - 1 } : null),
      1000,
    );
    return () => window.clearTimeout(id);
  }, [drop]);

  if (dead) {
    return (
      <p style={{ padding: "1rem", font: "600 16px var(--font)", color: "#fff", textShadow: "0 0 4px #000" }}>
        This CoinDrop link was replaced. Copy the new one from wallet.coindrop.cc/overlay.
      </p>
    );
  }
  const bars = PART !== "alerts";
  return settings && (
    <OverlayStage settings={settings} tip={tip} leaving={leaving} goalRaisedUsd={bars ? goal : null} drop={bars ? drop : null} />
  );
}
