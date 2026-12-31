import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { Avatar } from "../components/Avatar";
import { Button } from "../components/Button";
import { CopyButton } from "../components/CopyButton";
import { CoinLoader } from "../components/CoinLoader";
import { SupportLink } from "../components/SupportLink";
import { toApiError } from "../api/http";
import { normalizeUsername, USERNAME_PATTERN } from "../api/username";
import { useSession } from "../features/auth/useSession";
import { LinkedAccounts } from "../features/profile/LinkedAccounts";
import { SmallBalancesSwitch } from "../features/wallet/SmallBalancesSwitch";
import { ThemePicker } from "../features/theme/ThemePicker";
import {
  useSaveUsername,
  useSuggestedUsername,
  useUsername,
  useUsernameAvailability,
} from "../features/profile/useUsername";
import { useDebounced } from "../lib/useDebounced";
import styles from "./WalletActions.module.css";

const PLATFORM_LABEL: Record<string, string> = {
  discord: "Discord",
  kick: "Kick",
  telegram: "Telegram",
  google: "Google",
};

const RULES = "3–20 characters: letters, numbers and _, starting with a letter.";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function UsernameForm({ isChange, onDone }: { isChange: boolean; onDone: () => void }) {
  // null until they type, so a suggestion arriving late never replaces what they wrote
  const [typed, setTyped] = useState<string | null>(null);
  const suggestion = useSuggestedUsername(!isChange);
  const input = typed ?? suggestion;
  const name = normalizeUsername(input);
  const settled = useDebounced(name, 350);
  const wellFormed = USERNAME_PATTERN.test(name);
  const availability = useUsernameAvailability(settled);
  const save = useSaveUsername();

  const checking = wellFormed && (settled !== name || availability.isFetching);
  const result = !checking && settled === name ? availability.data : undefined;
  const canSave = wellFormed && result?.available === true && !save.isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    save.mutate(name, { onSuccess: onDone });
  }

  let feedback: { text: string; tone: "hint" | "error" | "ok" } = { text: RULES, tone: "hint" };
  if (name && !wellFormed) feedback = { text: RULES, tone: "error" };
  else if (checking) feedback = { text: "Checking…", tone: "hint" };
  else if (availability.isError) feedback = { text: toApiError(availability.error).message, tone: "error" };
  else if (result?.detail) feedback = { text: result.detail, tone: "error" };
  else if (result?.available === false) feedback = { text: `${name} is taken.`, tone: "error" };
  else if (result?.available) {
    feedback = {
      text: typed === null ? `${name} is available. Keep it or type your own.` : `${name} is available.`,
      tone: "ok",
    };
  }

  return (
    <form className={styles.field} onSubmit={handleSubmit}>
      <label className={styles.label} htmlFor="profile-username">
        {isChange ? "New username" : "Pick a username"}
      </label>
      <div className={styles.row}>
        <input
          id="profile-username"
          className={`${styles.input} mono`}
          value={input}
          onChange={(e) => {
            setTyped(e.target.value);
            save.reset();
          }}
          placeholder="e.g. yourname"
          maxLength={21}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          autoFocus={isChange}
        />
        <Button type="submit" variant="primary" disabled={!canSave}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        {isChange && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
      <span
        className={feedback.tone === "error" ? styles.error : styles.hint}
        style={feedback.tone === "ok" ? { color: "var(--pos)" } : undefined}
        aria-live="polite"
      >
        {feedback.text}
      </span>
      {save.isError && <span className={styles.error}>{toApiError(save.error).message}</span>}
      <span className={styles.hint}>
        You can change it once every 30 days. Old usernames stay yours and still reach you.
      </span>
    </form>
  );
}

function UsernameBlock() {
  const status = useUsername();
  const [editing, setEditing] = useState(false);

  if (status.isPending) {
    return (
      <div className={styles.addressBlock} role="status" aria-label="Loading your username">
        <p className={styles.label}>Your username</p>
        <div className={styles.addressRow} style={{ minHeight: 58 }}>
          <div className="skeleton" style={{ width: "40%", height: 18 }} />
        </div>
        <div className="skeleton" style={{ width: 190, height: 12, marginTop: 8 }} />
      </div>
    );
  }
  if (status.isError) {
    return <p className={styles.error}>{toApiError(status.error).message}</p>;
  }

  const { handle, changeableAt } = status.data;
  if (!handle || editing) {
    return <UsernameForm isChange={!!handle} onDone={() => setEditing(false)} />;
  }

  return (
    <div className={styles.addressBlock}>
      <p className={styles.label}>Your username</p>
      <div className={styles.addressRow}>
        <span className={`${styles.address} mono`} style={{ fontSize: "1.1rem" }}>
          {handle}
        </span>
        <CopyButton value={handle} />
      </div>
      {changeableAt ? (
        <span className={styles.hint}>You can change it again on {formatDate(changeableAt)}.</span>
      ) : (
        <button type="button" className={styles.inlineLink} onClick={() => setEditing(true)}>
          Change username
        </button>
      )}
    </div>
  );
}

export function Profile() {
  const { user, isPending } = useSession();

  return (
    <PageShell>
      <Link to="/wallet" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        Back to wallet
      </Link>

      <h1 className={styles.title}>Profile</h1>
      <p className={styles.lede}>
        Other users can send you coins directly with your username or your CoinDrop ID. Share
        either one.
      </p>

      <section className={`panel ${styles.card}`}>
        {isPending || !user ? (
          <CoinLoader label="Loading" />
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Avatar username={user.username} src={user.avatarUrl} size={48} />
              <div>
                <p style={{ fontWeight: 600 }}>{user.username}</p>
                <p className={styles.hint}>{PLATFORM_LABEL[user.platform] ?? user.platform}</p>
              </div>
            </div>

            <UsernameBlock />

            <div className={styles.addressBlock}>
              <p className={styles.label}>Your CoinDrop ID</p>
              <div className={styles.addressRow}>
                <span className={`${styles.address} mono`} style={{ fontSize: "1.1rem" }}>
                  {user.publicId}
                </span>
                <CopyButton value={String(user.publicId)} />
              </div>
              <span className={styles.hint}>
                Works the same as your username, and never changes.
              </span>
            </div>
          </>
        )}
      </section>

      {user && <LinkedAccounts />}

      <section className={`panel ${styles.card}`} style={{ marginTop: "1.25rem" }}>
        <SmallBalancesSwitch detail="They leave your coin list, but still count towards your total." />
      </section>

      <ThemePicker />

      <section className={styles.actions} style={{ marginTop: "1.25rem" }}>
        <Link to="/overlay" className="btn btn--outline">
          <Icon name="bell" size={16} />
          Stream overlay
        </Link>
        <SupportLink />
      </section>
    </PageShell>
  );
}
