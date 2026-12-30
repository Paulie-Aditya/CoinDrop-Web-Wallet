import { useMutation, useQuery } from "@tanstack/react-query";
import { toApiError } from "../../api/http";
import { queryClient } from "../../lib/queryClient";
import { getPushStatus, setTipAlerts, turnPushOff, turnPushOn } from "./push";
import styles from "./NotificationBell.module.css";

const pushKey = ["push"] as const;

/** Alerts for this device, at the foot of the bell's panel. */
export function PushToggle() {
  const status = useQuery({ queryKey: pushKey, queryFn: getPushStatus, staleTime: 0, retry: false });
  const settle = { onSettled: () => queryClient.invalidateQueries({ queryKey: pushKey }) };
  const on = useMutation({ mutationFn: turnPushOn, ...settle });
  const off = useMutation({ mutationFn: turnPushOff, ...settle });
  const tips = useMutation({ mutationFn: setTipAlerts, ...settle });
  const busy = on.isPending || off.isPending || tips.isPending;
  const error = on.error ?? off.error ?? tips.error;

  if (!status.data || status.data.state === "unavailable") return null;
  if (status.data.state === "needs-install") {
    return (
      <p className={styles.push}>
        To get alerts for deposits and tips, add CoinDrop to your home screen and turn them on there.
      </p>
    );
  }
  if (status.data.state === "blocked") {
    return (
      <p className={styles.push}>
        Alerts are blocked. Allow notifications for CoinDrop in your device's settings.
      </p>
    );
  }

  const isOn = status.data.state === "on";
  return (
    <>
      <div className={styles.push}>
        <span>
          {error
            ? describe(error)
            : isOn
              ? "Deposit alerts are on for this device."
              : "Get an alert on this device when a deposit or a tip lands."}
        </span>
        <button
          type="button"
          className={`btn btn--sm ${isOn ? "btn--outline" : "btn--primary"}`}
          disabled={busy}
          onClick={() => (isOn ? off.mutate() : on.mutate(Notification.requestPermission()))}
        >
          {on.isPending || off.isPending ? "One moment…" : isOn ? "Turn off" : "Turn on"}
        </button>
      </div>
      {isOn && status.data.tips !== undefined && (
        <label className={styles.tips}>
          <input
            type="checkbox"
            checked={tips.isPending ? tips.variables : status.data.tips}
            disabled={busy}
            onChange={(e) => tips.mutate(e.target.checked)}
          />
          Alert me about tips too
        </label>
      )}
    </>
  );
}

/** The backend's own words when it answered; the browser's errors are too technical to show. */
function describe(error: Error): string {
  return toApiError(error).status ? toApiError(error).message : "That didn't work. Try again.";
}
