import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { Button } from "../components/Button";
import { CopyButton } from "../components/CopyButton";
import { CoinLoader } from "../components/CoinLoader";
import { StateBlock } from "../components/StateBlock";
import { API_URL } from "../api/config";
import { toApiError } from "../api/http";
import {
  fetchOverlay, overlayLink, resetOverlayLink, restartGoal, saveOverlay, sendTestAlert, tipPageLink,
  type Overlay as OverlayData, type OverlaySettings,
} from "../api/overlay";
import { OverlayStage } from "../features/overlay/OverlayStage";
import { SAMPLE_DROP, SAMPLE_TIP } from "../features/overlay/sample";
import { playSound } from "../features/overlay/sounds";
import { Coachmarks, type CoachmarkStep } from "../features/onboarding/Coachmarks";
import styles from "./WalletActions.module.css";
import own from "./Overlay.module.css";

const KEY = ["wallet", "overlay"] as const;
const SAVE_AFTER_MS = 500;

const TOUR_STEPS: CoachmarkStep[] = [
  {
    target: "overlay-link",
    title: "Start with your link",
    body: "Copy it, then paste it into a Browser source in OBS or Streamlabs. Dragging it in doesn't work. Keep it private.",
  },
  {
    target: "overlay-test",
    title: "Check that it works",
    body: "Once the link is in OBS, send a test alert. It shows up within a few seconds.",
  },
  {
    target: "overlay-tip-page",
    title: "Give viewers a way to tip",
    body: "This link is for your viewers, not for OBS. Put it in your channel description.",
  },
  {
    target: "overlay-kick",
    title: "Tips from Kick chat",
    body: "If you stream on Kick, link your account and add the bot here. Viewers can then tip from your chat.",
  },
  {
    target: "overlay-preview",
    title: "Make it yours",
    body: "Try other looks and sounds, or add a tip goal. OBS updates by itself.",
  },
];

export function Overlay() {
  const query = useQuery({ queryKey: KEY, queryFn: fetchOverlay, refetchOnWindowFocus: "always" });
  return (
    <PageShell>
      <Link to="/wallet" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        Back to wallet
      </Link>
      <h1 className={styles.title}>Stream overlay</h1>
      <p className={styles.lede}>
        Show your CoinDrop tips on stream. Tips are free: you get the full amount, in your CoinDrop balance.
      </p>
      {query.data ? (
        <Editor data={query.data} />
      ) : query.isError ? (
        <StateBlock tone="error" title="Couldn't load your overlay" onRetry={() => void query.refetch()}>
          {toApiError(query.error).message}
        </StateBlock>
      ) : (
        <CoinLoader label="Loading your overlay" />
      )}
    </PageShell>
  );
}

/** Settings save themselves shortly after the last change. Unsaved edits sit on top of the server's copy. */
function useSettings(data: OverlayData) {
  const client = useQueryClient();
  const [edits, setEdits] = useState<Partial<OverlaySettings>>({});
  const [status, setStatus] = useState<{ error: string | null; saved: boolean }>({ error: null, saved: false });

  useEffect(() => {
    if (Object.keys(edits).length === 0) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const saved = await saveOverlay(edits);
        client.setQueryData(KEY, saved);
        if (current) {
          setEdits({});
          setStatus({ error: null, saved: true });
        }
      } catch (err) {
        if (current) setStatus({ error: toApiError(err).message, saved: false });
      }
    }, SAVE_AFTER_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [edits, client]);

  // Leaving the page before the timer fires still saves
  const unsaved = useRef(edits);
  useEffect(() => { unsaved.current = edits; }, [edits]);
  useEffect(() => () => {
    if (Object.keys(unsaved.current).length > 0) {
      void saveOverlay(unsaved.current).then((next) => client.setQueryData(KEY, next)).catch(() => undefined);
    }
  }, [client]);

  const set = useCallback((change: Partial<OverlaySettings>) => {
    setStatus({ error: null, saved: false });
    setEdits((prev) => ({ ...prev, ...change }));
  }, []);
  return { settings: { ...data.settings, ...edits }, set, ...status };
}

function Editor({ data }: { data: OverlayData }) {
  const client = useQueryClient();
  const { settings: s, set, error, saved } = useSettings(data);
  const test = useMutation({ mutationFn: sendTestAlert });
  const goalRestart = useMutation({ mutationFn: restartGoal });
  const reset = useMutation({ mutationFn: resetOverlayLink, onSuccess: (next) => client.setQueryData(KEY, next) });
  const [confirmReset, setConfirmReset] = useState(false);
  const link = overlayLink(data.token);
  const tipLink = tipPageLink(data.publicId);
  const drops = data.kick.linked && s.showDrops;
  const hasBars = s.goalOn || drops;
  const barsLabel = s.goalOn && drops ? "Copy goal and airdrops" : s.goalOn ? "Copy goal" : "Copy airdrops";

  return (
    <>
      <section className={`panel ${styles.card}`}>
        <h2 className={own.heading}>Add it to OBS</h2>
        <ol className={own.steps}>
          <li>Copy your link.</li>
          <li>In OBS, under Sources, press <b>+</b> and choose <b>Browser</b>.</li>
          <li>Paste the link into <b>URL</b> and press OK.</li>
        </ol>
        <div className={styles.actions}>
          <CopyLink value={link} />
          <Button onClick={() => test.mutate()} disabled={test.isPending} data-coachmark="overlay-test">Send a test alert</Button>
        </div>
        <p className={styles.hint} role="status">
          {test.isError
            ? toApiError(test.error).message
            : test.isSuccess
              ? "Sent. It shows in OBS within a few seconds."
              : "Works in Streamlabs too. Keep the link private: anyone who has it can see your alerts."}
        </p>
        {hasBars && (
          <div className={own.source}>
            <div>
              <p className={own.sourceName}>Want each part in its own place?</p>
              <p className={styles.hint}>
                Instead of the link above, add these two as separate Browser sources. Then move each one where you like.
              </p>
            </div>
            <div className={styles.actions}>
              <CopyButton value={overlayLink(data.token, "alerts")} label="Copy tip alerts" />
              <CopyButton value={overlayLink(data.token, "bars")} label={barsLabel} />
            </div>
          </div>
        )}
      </section>

      <section className={`panel ${styles.card}`}>
        <h2 className={own.heading}>Where tips come from</h2>
        <div className={own.source} data-coachmark="overlay-tip-page">
          <div>
            <p className={own.sourceName}>Your tip page</p>
            <p className={styles.hint}>For viewers on any platform, not for OBS. Put it in your channel description: {tipLink}</p>
          </div>
          <CopyButton value={tipLink} label="Copy tip page" />
        </div>
        <div className={own.source} data-coachmark="overlay-kick">
          <div>
            <p className={own.sourceName}>Kick chat</p>
            <p className={styles.hint}>
              {!data.kick.linked
                ? "Link your Kick account so !tip in your chat reaches this balance."
                : data.kick.installed
                  ? `Ready. Viewers type ${data.kick.tipCommand} 5 usdc in your chat, with a message if they like. ${prefixNote(data.kick.tipCommand)}`
                  : `Linked as ${data.kick.username ?? "your Kick account"}. Now add the bot to your chat.`}
            </p>
          </div>
          {!data.kick.linked ? (
            <a className="btn btn--outline btn--sm" href={`${API_URL}/auth/kick/link`} target="_blank" rel="noreferrer">Link Kick</a>
          ) : !data.kick.installed ? (
            <a className="btn btn--outline btn--sm" href={`${API_URL}/kick/install`} target="_blank" rel="noreferrer">Add to Kick chat</a>
          ) : (
            <Icon name="check" size={18} />
          )}
        </div>
        <div className={own.source}>
          <Check checked={s.showServerTips} onChange={(v) => set({ showServerTips: v })}>
            Also show tips I get in Discord servers and Telegram groups
          </Check>
        </div>
        {data.kick.linked && (
          <div className={own.source}>
            <Check checked={s.showDrops} onChange={(v) => set({ showDrops: v })}>
              Show airdrops while they run in my Kick chat
            </Check>
          </div>
        )}
      </section>

      <section className={`panel ${styles.card}`}>
        <h2 className={own.heading}>Make it yours</h2>
        <div className={own.editor}>
          <div className={own.previewWrap}>
            <Preview settings={s} joinCommand={data.kick.installed && s.showDrops ? data.kick.tipCommand.replace(/tip$/, "join") : null} />
            <div className={styles.actions} style={{ marginTop: "0.8rem", alignItems: "center" }}>
              <Button size="sm" onClick={() => playSound(s.sound, s.volume)} disabled={s.sound === "none"}>Play sound</Button>
              <span className={error ? styles.error : styles.hint} role="status">
                {error ?? (saved ? "Saved. OBS updates by itself." : "Changes save by themselves.")}
              </span>
            </div>
          </div>

          <div className={own.controls}>
            <div className={own.pair}>
              <Choice label="Style" value={s.style} onChange={(v) => set({ style: v })} options={{ card: "Card", banner: "Banner", text: "Text only" }} />
              <Choice label="Size" value={s.size} onChange={(v) => set({ size: v })} options={{ small: "Small", medium: "Medium", large: "Large" }} />
              <Choice label="Position" value={s.position} onChange={(v) => set({ position: v })} options={{ top: "Top", center: "Middle", bottom: "Bottom" }} />
              <Choice label="Sound" value={s.sound} onChange={(v) => { set({ sound: v }); playSound(v, s.volume); }} options={{ coin: "Coin", chime: "Chime", pop: "Pop", none: "None" }} />
            </div>
            <div className={own.colours}>
              {([["accent", "Highlight"], ["background", "Background"], ["textColor", "Text"]] as const).map(([key, label]) => (
                <Field key={key} label={label}>
                  {(id) => <input id={id} type="color" className={own.colour} value={s[key]} onChange={(e) => set({ [key]: e.target.value })} />}
                </Field>
              ))}
            </div>
            <Field label="Alert text" hint="{name} and {amount} are filled in for you.">
              {(id) => <TextInput id={id} value={s.template} maxLength={80} onCommit={(v) => set({ template: v })} />}
            </Field>
            <div className={own.pair}>
              <Field label={`Volume: ${s.volume}%`}>
                {(id) => <input id={id} type="range" className={own.range} min={0} max={100} step={5} value={s.volume} onChange={(e) => set({ volume: Number(e.target.value) })} />}
              </Field>
              <Field label={`On screen: ${s.seconds} seconds`}>
                {(id) => <input id={id} type="range" className={own.range} min={3} max={20} value={s.seconds} onChange={(e) => set({ seconds: Number(e.target.value) })} />}
              </Field>
            </div>
            <Field label="Smallest tip to show (USD)" hint="0 shows every tip, including coins without a price.">
              {(id) => <NumberInput id={id} value={s.minUsd} min={0} max={10_000} onCommit={(v) => set({ minUsd: v })} />}
            </Field>
            <Check checked={s.showUsd} onChange={(v) => set({ showUsd: v })}>Show the value in dollars</Check>
            <Check checked={s.showMessages} onChange={(v) => set({ showMessages: v })}>Show messages from viewers</Check>
            <Field label="Blocked words" hint="Separate with commas. A message with one of these is hidden; the tip still shows. Links are always removed.">
              {(id) => (
                <TextInput id={id} value={s.blockedWords.join(", ")} maxLength={4000}
                  onCommit={(v) => set({ blockedWords: v.split(",").map((w) => w.trim()).filter(Boolean) })} />
              )}
            </Field>
            <Check checked={s.goalOn} onChange={(v) => set({ goalOn: v })}>Show a tip goal</Check>
            {s.goalOn && (
              <>
                <div className={own.pair}>
                  <Field label="Goal name">
                    {(id) => <TextInput id={id} value={s.goalTitle} maxLength={40} onCommit={(v) => set({ goalTitle: v })} />}
                  </Field>
                  <Field label="Goal (USD)">
                    {(id) => <NumberInput id={id} value={s.goalUsd} min={1} max={1_000_000} onCommit={(v) => set({ goalUsd: v })} />}
                  </Field>
                </div>
                <div className={styles.actions}>
                  <Button size="sm" onClick={() => goalRestart.mutate()} disabled={goalRestart.isPending}>
                    {goalRestart.isSuccess ? "Restarted from $0" : "Restart from $0"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className={`panel ${styles.card}`}>
        <h2 className={own.heading}>Link got out?</h2>
        <p className={styles.hint}>A new link stops the old one straight away. You'll need to paste the new one into OBS.</p>
        <div className={styles.actions}>
          {confirmReset ? (
            <>
              <Button size="sm" variant="primary" disabled={reset.isPending}
                onClick={() => reset.mutate(undefined, { onSuccess: () => setConfirmReset(false) })}>
                Replace my link
              </Button>
              <Button size="sm" onClick={() => setConfirmReset(false)}>Keep it</Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setConfirmReset(true)}>Make a new link</Button>
          )}
        </div>
        {reset.isError && <p className={styles.error}>{toApiError(reset.error).message}</p>}
      </section>

      <Coachmarks steps={TOUR_STEPS} storageKey="coindrop.tour.overlay.v1" label="Stream overlay tour" />
    </>
  );
}

/** The prefix is per channel. When it isn't the usual "!", say it was changed and how to undo it. */
function prefixNote(tipCommand: string): string {
  const setPrefix = tipCommand.replace(/tip$/, "setprefix");
  return tipCommand === "!tip"
    ? `You or a mod can change the prefix there with ${setPrefix}.`
    : `Your channel's prefix was changed to ${tipCommand.replace(/ ?tip$/, "")}. To go back to !tip, type ${setPrefix} ! there.`;
}

function CopyLink({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <>
      <Button
        variant="primary"
        data-coachmark="overlay-link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setState("copied");
            window.setTimeout(() => setState("idle"), 2000);
          } catch {
            setState("failed");
          }
        }}
      >
        <Icon name={state === "copied" ? "check" : "copy"} size={16} />
        {state === "copied" ? "Copied" : "Copy my overlay link"}
      </Button>
      {state === "failed" && <input className={styles.input} readOnly value={value} aria-label="Overlay link" onFocus={(e) => e.target.select()} />}
    </>
  );
}

/** The real overlay at its real 800x600, shrunk to fit. */
function Preview({ settings, joinCommand }: { settings: OverlaySettings; joinCommand: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 800));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={own.preview} data-coachmark="overlay-preview" role="img" aria-label="Preview of your alert">
      <div className={own.canvas} style={{ transform: `scale(${scale})` }}>
        <OverlayStage settings={settings} tip={SAMPLE_TIP} goalRaisedUsd={settings.goalUsd * 0.4} drop={joinCommand ? { ...SAMPLE_DROP, command: joinCommand } : null} />
      </div>
    </div>
  );
}

let fieldId = 0;
function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const [id] = useState(() => `ov-${++fieldId}`);
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <Field label={label}>
      {(id) => (
        <select id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {(Object.keys(options) as T[]).map((k) => <option key={k} value={k}>{options[k]}</option>)}
        </select>
      )}
    </Field>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={own.check}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

/** Keeps what's being typed locally, so a save finishing mid-word can't change it. */
function TextInput({ id, value, maxLength, onCommit }: { id: string; value: string; maxLength: number; onCommit: (v: string) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input id={id} className={styles.input} maxLength={maxLength} value={text ?? value}
      onChange={(e) => { setText(e.target.value); onCommit(e.target.value); }} onBlur={() => setText(null)} />
  );
}

function NumberInput({ id, value, min, max, onCommit }: { id: string; value: number; min: number; max: number; onCommit: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const n = Number(text);
  const bad = text !== null && (text.trim() === "" || !Number.isFinite(n) || n < min || n > max);
  return (
    <>
      <input id={id} className={styles.input} inputMode="decimal" value={text ?? String(value)} aria-invalid={bad}
        onChange={(e) => {
          setText(e.target.value);
          const next = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isFinite(next) && next >= min && next <= max) onCommit(next);
        }}
        onBlur={() => setText(null)} />
      {bad && <span className={styles.error}>Enter a number from {min} to {max.toLocaleString("en-US")}.</span>}
    </>
  );
}
