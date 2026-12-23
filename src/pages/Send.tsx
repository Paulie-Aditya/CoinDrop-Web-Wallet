import { useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { Button } from "../components/Button";
import { StateBlock } from "../components/StateBlock";
import { SuccessCheck } from "../components/SuccessCheck";
import { toApiError } from "../api/http";
import { formatUnits, toUnits } from "../lib/format";
import { useCurrency } from "../features/currency/CurrencyContext";
import { useSession } from "../features/auth/useSession";
import { useBalances, useCurrencies } from "../features/wallet/useBalances";
import { CoinField } from "../features/wallet/CoinField";
import { chainIconsFor } from "../features/wallet/swapLabels";
import { readRecents, saveRecent } from "../features/wallet/recents";
import { afterFailedConfirm, quoteIsStale, sameSend } from "../features/wallet/sendSafety";
import { useSendConfirm, useSendEstimate } from "../features/wallet/useSend";
import { AmountField } from "../features/wallet/AmountField";
import { exceedsBalance } from "../features/wallet/exceedsBalance";
import { BalancesError } from "../features/wallet/BalancesError";
import type { SendEstimate, SendEstimateInput, SendRecipient } from "../api/types";
import { normalizeUsername, USERNAME_PATTERN } from "../api/username";
import cardStyles from "../features/wallet/cards.module.css";
import styles from "./WalletActions.module.css";

type RecipientKind = "coindrop" | "discordId" | "discordUsername";

const RECIPIENT_KINDS: {
  id: RecipientKind;
  label: string;
  field: string;
  placeholder: string;
  hint: string;
}[] = [
  {
    id: "coindrop",
    label: "CoinDrop",
    field: "Recipient's CoinDrop username or ID",
    placeholder: "e.g. paulie0069 or 5716",
    hint: "The username or number shown on the recipient's CoinDrop profile.",
  },
  {
    id: "discordId",
    label: "Discord ID",
    field: "Recipient's Discord user ID",
    placeholder: "e.g. 123456789012345678",
    hint: "In Discord: Settings → Advanced → Developer Mode, then right-click them → Copy User ID.",
  },
  {
    id: "discordUsername",
    label: "Discord name",
    field: "Recipient's Discord username",
    placeholder: "e.g. @coinfan",
    hint: "Their username, not their display name. They need to have used CoinDrop before.",
  },
];

/** the API's recipient field for what was typed, or null if it can't be valid */
function toRecipient(kind: RecipientKind, raw: string): SendRecipient | null {
  const value = raw.trim();
  if (kind === "coindrop") {
    if (/^\d+$/.test(value)) {
      const id = Number(value);
      return Number.isSafeInteger(id) && id > 0 ? { toPublicId: id } : null;
    }
    const handle = normalizeUsername(value);
    return USERNAME_PATTERN.test(handle) ? { toHandle: handle } : null;
  }
  if (kind === "discordId") return /^\d{17,20}$/.test(value) ? { toDiscordId: value } : null;
  const username = value.replace(/^@/, "");
  return username ? { toDiscordUsername: username } : null;
}

export function Send() {
  const { money } = useCurrency();
  const balances = useBalances();
  const holdings = (balances.data?.balances ?? []).filter((b) => /[1-9]/.test(b.amount));

  const { user } = useSession();
  const currencies = useCurrencies();
  const [params] = useSearchParams();

  const [symbol, setSymbol] = useState(params.get("coin") ?? "");
  const [recipientKind, setRecipientKind] = useState<RecipientKind>("coindrop");
  const [recipientInput, setRecipientInput] = useState("");
  const kind = RECIPIENT_KINDS.find((k) => k.id === recipientKind)!;
  const recipient = toRecipient(recipientKind, recipientInput);
  const [amount, setAmount] = useState("");

  const [estimate, setEstimate] = useState<(SendEstimate & { quotedAt: number }) | null>(null);
  // The refreshed quote wasn't the send they had approved, so they're asked again.
  const [changed, setChanged] = useState(false);
  const [sent, setSent] = useState(false);
  const sending = useRef(false);

  const estimateMutation = useSendEstimate();
  const confirmMutation = useSendConfirm();

  // If the chosen coin is gone, choose again: never a different coin for the same amount.
  const selected = symbol ? holdings.find((b) => b.symbol === symbol) : holdings[0];
  const recents = user ? readRecents(user.id) : [];

  const units = selected ? toUnits(amount, selected.decimals) : null;
  const canReview = units !== null && !exceedsBalance(amount, selected);
  const busy = estimateMutation.isPending || confirmMutation.isPending;
  const failure = confirmMutation.isError ? afterFailedConfirm(toApiError(confirmMutation.error).status) : null;

  async function getEstimate(input: SendEstimateInput) {
    try {
      const fresh = await estimateMutation.mutateAsync(input);
      setEstimate(fresh);
      return fresh;
    } catch {
      return null; // shown from estimateMutation.error
    }
  }

  function handleReview(e: FormEvent) {
    e.preventDefault();
    if (!canReview || !recipient || !selected) return;
    void getEstimate({ ...recipient, symbol: selected.symbol, amount: units });
  }

  /** The server only accepts a quote for a short while. There's no price to lock in here,
   *  so an old one is replaced without asking, as long as it's still the same send. Only
   *  ever before the first confirm: afterwards the coins may already have moved. */
  async function handleConfirm() {
    const input = estimateMutation.variables; // exactly what was asked for the first time
    // The button only disables a moment later, and a second click could get its own quote.
    if (!estimate || !input || sending.current) return;
    sending.current = true;
    try {
      let approved = estimate;
      if (quoteIsStale(estimate)) {
        const fresh = await getEstimate(input);
        if (!fresh) return;
        if (!sameSend(estimate, fresh)) {
          setChanged(true);
          return;
        }
        approved = fresh;
      }
      setChanged(false);
      await confirmMutation.mutateAsync(approved.token);
      if (user) saveRecent(user.id, { publicId: approved.toPublicId, username: approved.toUsername });
      setSent(true);
    } catch {
      /* shown from confirmMutation.error */
    } finally {
      sending.current = false;
    }
  }

  function startOver() {
    setEstimate(null);
    setChanged(false);
    setSent(false);
    estimateMutation.reset();
    confirmMutation.reset();
  }

  if (sent && estimate) {
    return (
      <PageShell>
        <Link to="/wallet" className={styles.back}>
          <Icon name="arrowLeft" size={15} />
          Back to wallet
        </Link>
        <section className={`panel ${styles.card}`}>
          <div className={styles.doneWrap}>
            <SuccessCheck />
            <p className="eyebrow">Sent</p>
            <p className={styles.title}>
              {formatUnits(estimate.amount, estimate.decimals)} {estimate.symbol}
            </p>
            <p className={styles.lede}>
              to {estimate.toUsername}
              {estimate.toHandle ? ` (${estimate.toHandle})` : ""}
            </p>
            <Link to="/wallet" className="btn btn--primary" style={{ marginTop: "0.5rem" }}>
              Back to wallet
            </Link>
          </div>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Link to="/wallet" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        Back to wallet
      </Link>

      <h1 className={styles.title}>Send</h1>
      <p className={styles.lede}>
        Send coins directly to another CoinDrop user by their CoinDrop username or ID,
        Discord ID, or Discord username — instant, no network fees. Sending to several people?{" "}
        <Link to="/wallet/send/bulk" style={{ textDecoration: "underline" }}>
          Upload a CSV instead
        </Link>
        .
      </p>

      {balances.isPending ? null : balances.isError && !balances.data ? (
        <BalancesError balances={balances} />
      ) : holdings.length === 0 ? (
        <section className={`panel ${styles.card}`}>
          <StateBlock title="Nothing to send">
            Get tipped in Discord, Telegram, or Kick, then come back here.
          </StateBlock>
        </section>
      ) : !estimate ? (
        <form className={`panel ${styles.card}`} onSubmit={handleReview}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="snd-symbol">
              Coin
            </label>
            <CoinField
              id="snd-symbol"
              title="Send"
              coins={holdings.map((b) => ({
                symbol: b.symbol,
                chainName: b.chainName ?? "",
                chainId: b.chainId ?? undefined,
                isToken: b.isToken,
                decimals: b.decimals,
                balance: b.amount,
              }))}
              value={selected?.symbol ?? null}
              onChange={(next) => {
                setSymbol(next);
                setAmount("");
              }}
              chainIcons={chainIconsFor(currencies.data ?? holdings)}
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label} id="snd-to-kind">
              Send to
            </span>
            <div
              className={cardStyles.segmented}
              role="radiogroup"
              aria-labelledby="snd-to-kind"
              style={{ display: "flex", width: "100%", maxWidth: 420 }}
            >
              {RECIPIENT_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  role="radio"
                  aria-checked={recipientKind === k.id}
                  className={cardStyles.segment}
                  style={{ flex: 1, whiteSpace: "nowrap" }}
                  data-active={recipientKind === k.id}
                  onClick={() => {
                    setRecipientKind(k.id);
                    setRecipientInput("");
                    estimateMutation.reset();
                  }}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="snd-to">
              {kind.field}
            </label>
            <input
              id="snd-to"
              className={styles.input}
              value={recipientInput}
              onChange={(e) => setRecipientInput(e.target.value)}
              placeholder={kind.placeholder}
              inputMode={recipientKind === "discordId" ? "numeric" : "text"}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              required
            />
            <span className={styles.hint}>{kind.hint}</span>
            {recipientInput.trim() !== "" && !recipient && (
              <span className={styles.error}>
                {recipientKind === "discordId"
                  ? "A Discord user ID is a 17–20 digit number."
                  : recipientKind === "discordUsername"
                    ? "Enter a username."
                    : "Enter a CoinDrop ID (a number) or username (3–20 letters, numbers or _, starting with a letter)."}
              </span>
            )}
          </div>

          {recents.length > 0 && (
            <div className={styles.field}>
              <span className={styles.label}>Recent</span>
              <div className={styles.recents}>
                {recents.map((r) => (
                  <button
                    key={r.publicId}
                    type="button"
                    className={styles.recent}
                    aria-pressed={recipientKind === "coindrop" && recipientInput === r.publicId}
                    onClick={() => {
                      setRecipientKind("coindrop");
                      setRecipientInput(r.publicId);
                      estimateMutation.reset();
                    }}
                  >
                    {r.username} <small className="mono">{r.publicId}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          <AmountField id="snd-amount" coin={selected} value={amount} onChange={setAmount} />

          {estimateMutation.isError && (
            <p className={styles.error} role="alert">
              {toApiError(estimateMutation.error).message}
            </p>
          )}

          <div className={styles.actions}>
            <Button
              type="submit"
              variant="primary"
              disabled={estimateMutation.isPending || !recipient || !canReview}
            >
              {estimateMutation.isPending ? "Looking up…" : "Review"}
            </Button>
          </div>
        </form>
      ) : (
        <section className={`panel ${styles.card}`}>
          <p className="eyebrow">Confirm send</p>

          <div className={styles.addressBlock} style={{ marginTop: "0.5rem" }}>
            <p className={styles.label}>To</p>
            <div className={styles.addressRow} style={{ alignItems: "flex-start" }}>
              <Icon name="user" size={16} style={{ marginTop: 2 }} />
              <div className={styles.recipient}>
                <span className={styles.recipientName}>
                  {estimate.toUsername}
                  {estimate.toHandle ? ` (${estimate.toHandle})` : ""}
                </span>
                <dl className={styles.recipientIds}>
                  <div>
                    <dt>CoinDrop ID</dt>
                    <dd className="mono">{estimate.toPublicId}</dd>
                  </div>
                  {estimate.toDiscordId && (
                    <div>
                      <dt>Discord ID</dt>
                      <dd className="mono">{estimate.toDiscordId}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
            <p className={styles.hint} style={{ marginTop: "0.6rem" }}>
              Double-check this is who you meant to send to — sends can't be undone.
            </p>
          </div>

          <div className={styles.breakdown} style={{ marginTop: "0.5rem" }}>
            <div className={styles.breakdownRow} data-emphasis="true">
              <span className={styles.breakdownLabel}>Amount</span>
              <span className={styles.breakdownAmount}>
                <span className="mono">
                  {formatUnits(estimate.amount, estimate.decimals)} {estimate.symbol}
                </span>
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(estimate.usdValue)}
                </span>
              </span>
            </div>
          </div>

          {changed && (
            <p className={styles.error} role="alert">
              These details changed since you last looked. Check them, then confirm again.
            </p>
          )}
          {estimateMutation.isError && (
            <p className={styles.error} role="alert">
              {toApiError(estimateMutation.error).message}
            </p>
          )}
          {failure && (
            <p className={styles.error} role="alert">
              {failure === "unknown"
                ? "We didn't get an answer, so this may already have been sent. Check your activity before sending again."
                : toApiError(confirmMutation.error).message}
            </p>
          )}

          <div className={styles.actions}>
            {failure === "unknown" ? (
              <Link to="/wallet/history" className="btn btn--primary">
                Check activity
              </Link>
            ) : failure !== "refused" ? (
              <Button type="button" variant="primary" onClick={() => void handleConfirm()} disabled={busy}>
                {busy ? "Sending…" : "Confirm send"}
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={startOver} disabled={busy}>
              {failure ? "Start again" : "Cancel"}
            </Button>
          </div>
        </section>
      )}
    </PageShell>
  );
}
