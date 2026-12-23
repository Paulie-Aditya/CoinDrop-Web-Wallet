import { useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageShell } from "../components/PageShell";
import { Button } from "../components/Button";
import { CoinLoader } from "../components/CoinLoader";
import { StateBlock } from "../components/StateBlock";
import { SuccessCheck } from "../components/SuccessCheck";
import { toApiError } from "../api/http";
import { fetchTipPage, type TipPageOwner } from "../api/overlay";
import type { SendEstimate } from "../api/types";
import { useSession } from "../features/auth/useSession";
import { useCurrency } from "../features/currency/CurrencyContext";
import { useBalances } from "../features/wallet/useBalances";
import { useSendConfirm, useSendEstimate } from "../features/wallet/useSend";
import { cleanAmount, formatUnits, formatUnitsPlain, parseUnits } from "../lib/format";
import { useCountdown } from "../lib/useCountdown";
import styles from "./WalletActions.module.css";
import own from "./Overlay.module.css";

// OBS adds this to every page it loads as a Browser source
const inObs = "obsstudio" in window;

const QUICK_USD = [1, 5, 10, 25];

/** wallet.coindrop.cc/tip/<CoinDrop ID>: a viewer tips a streamer from their balance, with a message. */
export function TipPage() {
  // The shell stays mounted whatever the page shows. It also reads the session, and
  // a signed-out session is fetched again each time a reader mounts, so swapping the
  // shell for a loader while that runs would repeat forever.
  return (
    <PageShell>
      {inObs ? (
        <StateBlock tone="error" title="This is the wrong link for OBS">
          This page is for your viewers. Go to wallet.coindrop.cc/overlay, press “Copy my overlay link”, and use that
          link here instead.
        </StateBlock>
      ) : (
        <TipPageBody />
      )}
    </PageShell>
  );
}

function TipPageBody() {
  const { publicId = "" } = useParams();
  const { pathname } = useLocation();
  const session = useSession();
  const owner = useQuery({ queryKey: ["tip-page", publicId], queryFn: () => fetchTipPage(publicId), retry: false });

  if (owner.isPending || session.isPending) return <CoinLoader label="Loading" />;
  if (owner.isError) {
    const missing = toApiError(owner.error).status === 404;
    return (
      <StateBlock tone="error" title={missing ? "This tip page doesn't exist" : "Couldn't reach CoinDrop"}
        onRetry={missing ? undefined : () => void owner.refetch()}>
        {missing ? "Check the link with the streamer." : "Check your connection and try again."}
      </StateBlock>
    );
  }

  return (
    <>
      <h1 className={styles.title}>Tip {owner.data.username}</h1>
      <p className={styles.lede}>It shows on their stream. CoinDrop takes nothing: they get the full amount.</p>
      {!session.user ? (
        <section className={`panel ${styles.card}`}>
          <p>Tips come from your CoinDrop balance, so sign in first.</p>
          <div className={styles.actions}>
            <Link to="/login" state={{ from: pathname }} className="btn btn--primary">Sign in to tip</Link>
          </div>
        </section>
      ) : String(session.user.publicId) === owner.data.publicId ? (
        <section className={`panel ${styles.card}`}>
          <StateBlock title="This is your tip page">Share this link with your viewers.</StateBlock>
        </section>
      ) : (
        <TipForm owner={owner.data} />
      )}
    </>
  );
}

function TipForm({ owner }: { owner: TipPageOwner }) {
  const { money } = useCurrency();
  const balances = useBalances();
  const holdings = (balances.data?.balances ?? []).filter((b) => /[1-9]/.test(b.amount));
  const [symbol, setSymbol] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [review, setReview] = useState<SendEstimate | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const expired = useCountdown(expiresAt) <= 0;
  const estimate = useSendEstimate();
  const confirm = useSendConfirm();

  const coin = holdings.find((b) => b.symbol === symbol) ?? holdings[0];
  if (balances.isPending) return <CoinLoader label="Loading your balance" />;
  if (balances.isError) {
    return <StateBlock tone="error" title="Couldn't load your balance" onRetry={() => void balances.refetch()}>Try again.</StateBlock>;
  }
  if (!coin) {
    return (
      <section className={`panel ${styles.card}`}>
        <StateBlock title="Your balance is empty">Deposit any supported coin, then come back to this page.</StateBlock>
        <div className={styles.actions}><Link to="/wallet/deposit" className="btn btn--primary">Deposit</Link></div>
      </section>
    );
  }

  const held = Number(formatUnitsPlain(coin.amount, coin.decimals));
  const price = coin.usdValue && held > 0 ? Number(coin.usdValue) / held : 0;
  const usd = Number(amount) * price;
  const valid = /^\d*\.?\d+$/.test(amount.trim()) && Number(amount) > 0;

  function ask() {
    estimate.mutate(
      { toPublicId: Number(owner.publicId), symbol: coin.symbol, amount: parseUnits(amount.trim(), coin.decimals), tip: true, message: message.trim() || undefined },
      { onSuccess: (data) => { confirm.reset(); setReview(data); setExpiresAt(Date.now() + data.expiresInSeconds * 1000); } },
    );
  }

  if (sent && review) {
    return (
      <section className={`panel ${styles.card}`}>
        <div className={styles.doneWrap} role="status">
          <SuccessCheck />
          <p className={styles.title}>{formatUnits(review.amount, review.decimals)} {review.symbol}</p>
          <p className={styles.lede}>sent to {owner.username}. Watch the stream.</p>
          <Button onClick={() => { setSent(false); setReview(null); setAmount(""); setMessage(""); }}>Tip again</Button>
        </div>
      </section>
    );
  }

  if (review) {
    return (
      <section className={`panel ${styles.card}`}>
        <div className={styles.breakdownRow} data-emphasis="true">
          <span className={styles.breakdownLabel}>{owner.username} gets</span>
          <span className={styles.breakdownAmount}>
            <span className="mono">{formatUnits(review.amount, review.decimals)} {review.symbol}</span>
            <span className={`${styles.breakdownUsd} mono`}>{money(review.usdValue)}</span>
          </span>
        </div>
        {message.trim() && (
          <p className={styles.hint}>{review.message ? `Message: ${review.message}` : "Your message was only a link, and links aren't shown on stream."}</p>
        )}
        <p className={styles.hint}>Tips can't be undone.</p>
        {(confirm.isError || estimate.isError) && <p className={styles.error}>{toApiError(confirm.error ?? estimate.error).message}</p>}
        <div className={styles.actions}>
          {expired ? (
            <Button variant="primary" onClick={ask} disabled={estimate.isPending}>Check again</Button>
          ) : (
            <Button variant="primary" disabled={confirm.isPending} onClick={() => confirm.mutate(review.token, { onSuccess: () => setSent(true) })}>
              {confirm.isPending ? "Sending…" : "Send tip"}
            </Button>
          )}
          <Button onClick={() => setReview(null)} disabled={confirm.isPending}>Change it</Button>
        </div>
      </section>
    );
  }

  return (
    <form className={`panel ${styles.card}`} onSubmit={(e: FormEvent) => { e.preventDefault(); if (valid) ask(); }}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="tip-coin">Coin</label>
        <select id="tip-coin" className={styles.select} value={coin.symbol} onChange={(e) => { setSymbol(e.target.value); setAmount(""); }}>
          {holdings.map((b) => <option key={b.symbol} value={b.symbol}>{b.symbol}</option>)}
        </select>
        <span className={styles.hint}>You have {formatUnits(coin.amount, coin.decimals)} {coin.symbol}</span>
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="tip-amount">Amount</label>
        <input id="tip-amount" className={styles.input} value={amount} onChange={(e) => setAmount((now) => cleanAmount(e.target.value, coin.decimals) ?? now)} placeholder="0.00" inputMode="decimal" autoComplete="off" required />
        {price > 0 && (
          <div className={own.chips}>
            {QUICK_USD.filter((v) => v / price <= held).map((v) => (
              <button key={v} type="button" className="btn btn--outline btn--sm" onClick={() => setAmount((v / price).toFixed(Math.min(coin.decimals, 8)).replace(/\.?0+$/, ""))}>
                ${v}
              </button>
            ))}
          </div>
        )}
        {valid && usd > 0 && <span className={styles.hint}>About {money(usd)}</span>}
      </div>
      {owner.messages && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="tip-message">Message on stream (optional)</label>
          <input id="tip-message" className={styles.input} value={message} maxLength={140} onChange={(e) => setMessage(e.target.value)} autoComplete="off" />
        </div>
      )}
      {estimate.isError && <p className={styles.error}>{toApiError(estimate.error).message}</p>}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" disabled={!valid || estimate.isPending}>{estimate.isPending ? "Checking…" : "Review tip"}</Button>
      </div>
    </form>
  );
}
