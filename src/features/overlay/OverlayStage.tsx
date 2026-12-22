import type { CSSProperties } from "react";
import type { OverlayFeed, RunningDrop, TipEvent } from "../../api/overlay";
import { formatUsd } from "../../lib/format";
import styles from "./OverlayStage.module.css";

interface Props {
  settings: OverlayFeed["settings"];
  tip: TipEvent | null;
  leaving?: boolean;
  goalRaisedUsd: number | null;
  drop: RunningDrop | null;
}

/** Everything drawn on stream. Used by OBS and by the settings preview, so they can't differ. */
export function OverlayStage({ settings: s, tip, leaving = false, goalRaisedUsd, drop }: Props) {
  const vars = { "--accent": s.accent, "--back": s.background, "--text": s.textColor } as CSSProperties;
  const percent = goalRaisedUsd === null ? 0 : Math.min(100, (goalRaisedUsd / s.goalUsd) * 100);

  return (
    <div className={styles.stage} style={vars} data-position={s.position} data-size={s.size}>
      {tip && (
        <div key={tip.id} className={styles.alert} data-style={s.style} data-leaving={leaving}>
          <p className={styles.line}>
            {s.template.split(/(\{name\}|\{amount\})/).map((part, i) =>
              part === "{name}" ? (
                <b key={i}>{tip.name}</b>
              ) : part === "{amount}" ? (
                <b key={i}>
                  {tip.amount}
                  {s.showUsd && tip.usd && <small> {formatUsd(tip.usd)}</small>}
                </b>
              ) : (
                part
              ),
            )}
          </p>
          {s.showMessages && tip.message && <p className={styles.message}>{tip.message}</p>}
        </div>
      )}
      <div className={styles.dock}>
        {drop && (
          <div className={styles.panel}>
            <p className={styles.row}>
              <span>
                {drop.host} is dropping <b>{drop.amount}</b>
              </span>
              <span>{clock(drop.secondsLeft)}</span>
            </p>
            <p className={styles.row}>
              <span>
                {drop.subsOnly ? "Subscribers: type" : "Type"} <b>{drop.command}</b> in chat to share it
              </span>
              <span>{drop.people} in</span>
            </p>
          </div>
        )}
        {s.goalOn && goalRaisedUsd !== null && (
          <div className={styles.panel}>
            <p className={styles.row}>
              <span>{s.goalTitle}</span>
              <span>
                {formatUsd(goalRaisedUsd)} / {formatUsd(s.goalUsd)}
              </span>
            </p>
            <div className={styles.track}>
              <div className={styles.fill} style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
