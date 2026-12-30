import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { Button } from "../components/Button";
import { StateBlock } from "../components/StateBlock";
import { toApiError } from "../api/http";
import { formatUnits, relativeTime } from "../lib/format";
import { useCountdown } from "../lib/useCountdown";
import { useCurrency } from "../features/currency/CurrencyContext";
import { useBalances, useCurrencies } from "../features/wallet/useBalances";
import { CoinField } from "../features/wallet/CoinField";
import { chainIconsFor } from "../features/wallet/swapLabels";
import { useWithdrawConfirm, useWithdrawEstimate } from "../features/wallet/useWithdraw";
import { AmountField } from "../features/wallet/AmountField";
import { useAmount } from "../features/wallet/useAmount";
import { BalancesError } from "../features/wallet/BalancesError";
import { invoiceSats, isFreeTransfer, isInvoice, LIGHTNING, shortAddress } from "../features/wallet/lightning";
import { findSaved, onNetwork } from "../features/wallet/savedAddresses";
import { SavedAddressSheet } from "../features/wallet/SavedAddressSheet";
import { useSavedAddresses } from "../features/wallet/useSavedAddresses";
import type { WithdrawEstimate, WithdrawEstimateInput } from "../api/types";
import styles from "./WalletActions.module.css";

const MEMO_HINT_SYMBOLS = new Set(["WAX", "WAXP", "XRP", "XLM"]);

// A Solana destination with no token account yet (for SOL itself or any SPL
// token) needs one created on-chain, adding ~$0.40 worth of SOL to the usual
// ~$0.002 tx fee. gasFee's raw integer is in the withdrawn currency's own
// units — not lamports — so USD is the only scale comparable across every
// SPL token; the ~200x gap between the two cases holds at any realistic SOL
// price, so this threshold doesn't need tuning per coin.
const SOLANA_NEW_ACCOUNT_GAS_THRESHOLD_USD = 0.005;

export function Withdraw() {
  const { money } = useCurrency();
  const balances = useBalances();
  const holdings = (balances.data?.balances ?? []).filter((b) => /[1-9]/.test(b.amount));
  const currencies = useCurrencies();
  const chainIcons = chainIconsFor(currencies.data ?? holdings);

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [symbol, setSymbol] = useState(params.get("coin") ?? "");
  const [toAddress, setToAddress] = useState("");
  const [memo, setMemo] = useState("");
  const saved = useSavedAddresses().data ?? [];
  const [choosing, setChoosing] = useState(false);

  const [estimate, setEstimate] = useState<WithdrawEstimate | null>(null);
  const confirming = useRef(false);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  const remaining = useCountdown(expiresAt);
  const expired = estimate !== null && remaining <= 0;

  const estimateMutation = useWithdrawEstimate();
  const confirmMutation = useWithdrawConfirm();

  // If the chosen coin is gone, choose again: never a different coin for the same amount.
  const selected = symbol ? holdings.find((b) => b.symbol === symbol) : holdings[0];
  const amount = useAmount(selected);
  // A Lightning invoice sets its own amount.
  const asked = selected?.symbol === LIGHTNING ? invoiceSats(toAddress) : null;
  const units = asked ?? amount.units;
  const activeSymbol = selected?.symbol ?? "";
  const savedHere = onNetwork(saved, selected?.chainId);
  const savedAs = estimate && findSaved(saved, selected?.chainId, estimate.toAddress, estimate.memo);

  function pickCoin(next: string) {
    // A saved address belongs to its network, so it doesn't follow to a coin on another one.
    const nextChain = holdings.find((b) => b.symbol === next)?.chainId;
    if (nextChain !== selected?.chainId && findSaved(saved, selected?.chainId, toAddress, memo)) {
      setToAddress("");
      setMemo("");
    }
    setSymbol(next);
    amount.clear();
  }

  const canReview = units !== null && (asked === null ? !amount.tooMuch : !!selected && BigInt(asked) <= BigInt(selected.amount));

  function requestEstimate(input: WithdrawEstimateInput) {
    confirmMutation.reset();
    estimateMutation.mutate(input, {
      onSuccess: (data) => {
        setEstimate(data);
        setExpiresAt(Date.now() + data.expiresInSeconds * 1000);
      },
    });
  }

  function handleReview(e: FormEvent) {
    e.preventDefault();
    if (!canReview || !selected) return;
    requestEstimate({
      symbol: selected.symbol,
      toAddress: toAddress.trim(),
      amount: units,
      memo: memo.trim() || undefined,
    });
  }

  function handleConfirm() {
    // The button only disables a moment later: a double click would show the second,
    // refused confirm instead of the withdrawal that went through.
    if (!estimate || confirming.current) return;
    confirming.current = true;
    confirmMutation.mutate(estimate.token, {
      onSuccess: (data) => navigate(`/wallet/withdraw/${data.id}`, { replace: true }),
      onSettled: () => {
        confirming.current = false;
      },
    });
  }

  function startOver() {
    setEstimate(null);
    setExpiresAt(null);
    estimateMutation.reset();
    confirmMutation.reset();
  }

  return (
    <PageShell>
      <Link to="/wallet" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        Back to wallet
      </Link>

      <h1 className={styles.title}>Withdraw</h1>
      <p className={styles.lede}>
        Send coins from your CoinDrop balance to an external address. Review the fees
        before confirming — withdrawals can't be undone.
      </p>

      {balances.isPending ? null : balances.isError && !balances.data ? (
        <BalancesError balances={balances} />
      ) : holdings.length === 0 ? (
        <section className={`panel ${styles.card}`}>
          <StateBlock title="Nothing to withdraw">
            Get tipped in Discord, Telegram, or Kick, then come back here.
          </StateBlock>
        </section>
      ) : !estimate ? (
        <form className={`panel ${styles.card}`} onSubmit={handleReview}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="wd-symbol">
              Coin
            </label>
            <CoinField
              id="wd-symbol"
              title="Withdraw"
              coins={holdings.map((b) => ({
                symbol: b.symbol,
                chainName: b.chainName ?? "",
                chainId: b.chainId ?? undefined,
                isToken: b.isToken,
                decimals: b.decimals,
                balance: b.amount,
              }))}
              value={activeSymbol}
              onChange={pickCoin}
              chainIcons={chainIcons}
            />
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label} htmlFor="wd-address">
                Destination address
              </label>
              {savedHere.length > 0 && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setChoosing(true)}>
                  Saved ({savedHere.length})
                </Button>
              )}
            </div>
            <input
              id="wd-address"
              className={styles.input}
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              placeholder={activeSymbol === LIGHTNING ? "Paste an invoice (lnbc…) or name@domain" : "Paste the receiving address"}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </div>

          {asked === null || !selected ? (
            <AmountField id="wd-amount" coin={selected} amount={amount} />
          ) : (
            <div className={styles.field}>
              <span className={styles.label}>Amount</span>
              <span className="mono">
                {formatUnits(asked, selected.decimals)} {selected.symbol}
              </span>
              <span className={canReview ? styles.hint : styles.error} role={canReview ? undefined : "alert"}>
                {canReview
                  ? "The invoice sets the amount. Fees come on top."
                  : `That's more than you have. You hold ${formatUnits(selected.amount, selected.decimals)} ${selected.symbol}.`}
              </span>
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="wd-memo">
              Memo / destination tag <span className={styles.hint}>(optional)</span>
            </label>
            <input
              id="wd-memo"
              className={styles.input}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="Only if your exchange or wallet asks for one"
            />
            {MEMO_HINT_SYMBOLS.has(activeSymbol) && (
              <span className={styles.hint}>
                {activeSymbol} withdrawals to an exchange usually need this.
              </span>
            )}
          </div>

          {estimateMutation.isError && (
            <p className={styles.error} role="alert">
              {toApiError(estimateMutation.error).message}
            </p>
          )}

          <div className={styles.actions}>
            <Button type="submit" variant="primary" disabled={estimateMutation.isPending || !canReview}>
              {estimateMutation.isPending ? "Getting quote…" : "Review withdrawal"}
            </Button>
          </div>
        </form>
      ) : (
        <section className={`panel ${styles.card}`}>
          <p className="eyebrow">Confirm withdrawal</p>

          <div className={styles.breakdown}>
            <div className={styles.breakdownRow}>
              <span className={styles.breakdownLabel}>Amount</span>
              <span className={styles.breakdownAmount}>
                <span className="mono">
                  {formatUnits(estimate.amount, estimate.decimals)} {estimate.currency}
                </span>
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(estimate.amountUsd)}
                </span>
              </span>
            </div>
            <div className={styles.breakdownRow}>
              <span className={styles.breakdownLabel}>Platform fee</span>
              <span className={styles.breakdownAmount}>
                <span className="mono">
                  −{formatUnits(estimate.platformFee, estimate.decimals)} {estimate.currency}
                </span>
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(estimate.platformFeeUsd)}
                </span>
              </span>
            </div>
            <div className={styles.breakdownRow}>
              <span className={styles.breakdownLabel}>Network fee</span>
              <span className={styles.breakdownAmount}>
                <span className="mono">
                  −{formatUnits(estimate.gasFee, estimate.decimals)} {estimate.currency}
                </span>
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(estimate.gasFeeUsd)}
                </span>
              </span>
            </div>
            {estimate.chainName === "Solana" &&
              Number(estimate.gasFeeUsd) > SOLANA_NEW_ACCOUNT_GAS_THRESHOLD_USD && (
                <span className={styles.hint}>
                  This address needs a new token account — a one-time ~$0.40 network fee
                  applies.
                </span>
              )}
            <div className={styles.breakdownRow} data-emphasis="true">
              <span className={styles.breakdownLabel}>You'll receive</span>
              <span className={styles.breakdownAmount}>
                <span className="mono">
                  {formatUnits(estimate.sendAmount, estimate.decimals)} {estimate.currency}
                </span>
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(estimate.sendAmountUsd)}
                </span>
              </span>
            </div>
          </div>

          {isFreeTransfer(estimate) && (
            <p className={styles.hint}>This is a CoinDrop address, so it arrives at once and is free.</p>
          )}

          <div className={styles.addressBlock}>
            <p className={styles.label}>
              To
              {savedAs && ` ${savedAs.label}, saved ${relativeTime(savedAs.createdAt)}`}
            </p>
            <div className={styles.addressRow}>
              <span className={`${styles.address} mono`}>{isInvoice(estimate.toAddress) ? shortAddress(estimate.toAddress) : estimate.toAddress}</span>
            </div>
            {estimate.memo && (
              <>
                <p className={styles.label} style={{ marginTop: "0.75rem" }}>
                  Memo
                </p>
                <div className={styles.addressRow}>
                  <span className={`${styles.address} mono`}>{estimate.memo}</span>
                </div>
              </>
            )}
          </div>

          <div className={styles.countdown} data-expired={expired}>
            {expired ? (
              <span>This quote has expired.</span>
            ) : (
              <span>Quote expires in {remaining}s</span>
            )}
          </div>

          {(estimateMutation.isError || confirmMutation.isError) && (
            <p className={styles.error} role="alert">
              {toApiError(estimateMutation.error ?? confirmMutation.error).message}
            </p>
          )}

          <div className={styles.actions}>
            {expired ? (
              <Button
                type="button"
                variant="primary"
                onClick={() => estimateMutation.variables && requestEstimate(estimateMutation.variables)}
                disabled={estimateMutation.isPending}
              >
                {estimateMutation.isPending ? "Getting a new quote…" : "Get a new quote"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={handleConfirm}
                disabled={confirmMutation.isPending}
              >
                {confirmMutation.isPending ? "Confirming…" : "Confirm withdrawal"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={startOver}
              disabled={confirmMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </section>
      )}

      {choosing && (
        <SavedAddressSheet
          addresses={savedHere}
          chainName={selected?.chainName}
          onClose={() => setChoosing(false)}
          onPick={(a) => {
            setToAddress(a.address);
            setMemo(a.memo ?? "");
            setChoosing(false);
          }}
        />
      )}
    </PageShell>
  );
}
