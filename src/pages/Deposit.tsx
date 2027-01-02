import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { PageShell } from "../components/PageShell";
import { Icon } from "../components/Icon";
import { CopyButton } from "../components/CopyButton";
import { StateBlock } from "../components/StateBlock";
import { toApiError } from "../api/http";
import { useBalances, useCurrencies } from "../features/wallet/useBalances";
import { CoinField } from "../features/wallet/CoinField";
import type { PickerCoin } from "../features/wallet/CoinPicker";
import { chainIconsFor } from "../features/wallet/swapLabels";
import { useDepositAddress } from "../features/wallet/useDeposit";
import { LightningInvoice } from "../features/wallet/LightningInvoice";
import { LIGHTNING } from "../features/wallet/lightning";
import styles from "./WalletActions.module.css";

/** The same boxes as the real thing: the network warning, the QR code and the address. */
function AddressSkeleton() {
  return (
    <div role="status" aria-label="Getting your address">
      <div className="skeleton" style={{ height: 88, marginBottom: "1.1rem", borderRadius: "var(--r)" }} />
      <div className="skeleton" style={{ width: 150, height: 12 }} />
      <div className={styles.qr}>
        <div className="skeleton" style={{ width: 176, height: 176, borderRadius: "var(--r)" }} />
      </div>
      <div className={styles.addressRow} style={{ minHeight: 58 }}>
        <div className="skeleton" style={{ flex: 1, height: 14 }} />
        <div className="skeleton" style={{ width: 72, height: 30 }} />
      </div>
    </div>
  );
}

export function Deposit() {
  const balances = useBalances();
  const currencies = useCurrencies();
  const held = new Map((balances.data?.balances ?? []).map((b) => [b.symbol, b]));

  // Every coin that can be deposited; before the backend lists them, the coins you hold.
  const coins: PickerCoin[] = currencies.data
    ? currencies.data
        .filter((c) => c.depositable)
        .map((c) => ({
          symbol: c.symbol,
          chainName: c.chainName ?? "",
          chainId: c.chainId ?? undefined,
          isToken: c.isToken,
          decimals: c.decimals,
          balance: held.get(c.symbol)?.amount,
          usdValue: held.get(c.symbol)?.usdValue,
        }))
    : [...held.values()]
        .sort((a, b) => a.symbol.localeCompare(b.symbol))
        .map((b) => ({
          symbol: b.symbol,
          chainName: b.chainName ?? "",
          chainId: b.chainId ?? undefined,
          isToken: b.isToken,
          decimals: b.decimals,
          balance: b.amount,
          usdValue: b.usdValue,
        }));
  const chainIcons = chainIconsFor(currencies.data ?? [...held.values()]);
  // Only without the full list can a coin be missing from the picker.
  const canTypeSymbol = !currencies.data && !currencies.isPending;

  const [params] = useSearchParams();
  const [symbol, setSymbol] = useState<string | null>(params.get("coin"));
  const [useCustom, setUseCustom] = useState(false);
  const [customSymbol, setCustomSymbol] = useState("");

  const typing = canTypeSymbol && (useCustom || coins.length === 0);
  const activeSymbol = typing ? customSymbol.trim().toUpperCase() || null : symbol;
  const deposit = useDepositAddress(activeSymbol);

  return (
    <PageShell>
      <Link to="/wallet" className={styles.back}>
        <Icon name="arrowLeft" size={15} />
        Back to wallet
      </Link>

      <h1 className={styles.title}>Deposit</h1>
      <p className={styles.lede}>
        Send crypto to your CoinDrop address and it'll show up in your balance once it
        confirms on-chain.
      </p>

      <section className={`panel ${styles.card}`}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="deposit-symbol">
            Coin
          </label>

          {!typing ? (
            <>
              <CoinField
                id="deposit-symbol"
                title="Deposit"
                coins={coins}
                value={activeSymbol}
                onChange={setSymbol}
                chainIcons={chainIcons}
              />
              {canTypeSymbol && (
                <button
                  type="button"
                  className={`btn btn--ghost btn--sm ${styles.inlineLink}`}
                  onClick={() => setUseCustom(true)}
                >
                  Coin not listed?
                </button>
              )}
            </>
          ) : (
            <div className={styles.row}>
              <input
                id="deposit-symbol"
                className={styles.input}
                placeholder="e.g. XLM"
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                maxLength={10}
                autoFocus
              />
              {coins.length > 0 && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setUseCustom(false)}>
                  Choose from list
                </button>
              )}
            </div>
          )}
        </div>

        {activeSymbol ? (
          <div>
            {deposit.isPending ? (
              <AddressSkeleton />
            ) : deposit.isError ? (
              <StateBlock
                tone="error"
                title={`Can't deposit ${activeSymbol}`}
                onRetry={() => void deposit.refetch()}
              >
                {toApiError(deposit.error).message}
              </StateBlock>
            ) : deposit.data ? (
              <>
                <div className={styles.warning} style={{ marginTop: 0, marginBottom: "1.1rem" }}>
                  <Icon name="alertTriangle" size={16} />
                  <div>
                    <p className={styles.warningTitle}>Use the {deposit.data.chainName} network only</p>
                    <p className={styles.warningBody}>
                      {deposit.data.symbol === LIGHTNING
                        ? "Send only Bitcoin over Lightning to this address. Another coin, or Bitcoin sent on-chain, won't be credited and may be lost."
                        : `Send only ${deposit.data.symbol} to this address. Another coin, or ${deposit.data.symbol} on a different network, won't be credited and may be lost.`}
                    </p>
                  </div>
                </div>
                {deposit.data.note && (
                  <div className={styles.warning} style={{ marginTop: 0, marginBottom: "1.1rem" }}>
                    <Icon name="alertTriangle" size={16} />
                    <div>
                      <p className={styles.warningTitle}>Before you send {deposit.data.symbol}</p>
                      <p className={styles.warningBody}>{deposit.data.note}</p>
                    </div>
                  </div>
                )}
                <p className="eyebrow">Your {deposit.data.chainName} address</p>
                <div className={styles.qr}>
                  <QRCodeSVG
                    value={deposit.data.lnurl ?? deposit.data.qr ?? deposit.data.address}
                    title={`QR code of your ${deposit.data.symbol} deposit address`}
                    size={176}
                    level="M"
                    marginSize={3}
                  />
                </div>
                <div className={styles.addressRow}>
                  <span className={`${styles.address} mono`}>{deposit.data.address}</span>
                  <CopyButton value={deposit.data.address} />
                </div>
                {deposit.data.legacyAddress && (
                  <>
                    <p className="eyebrow" style={{ marginTop: "1.1rem" }}>
                      Older format of the same address
                    </p>
                    <div className={styles.addressRow}>
                      <span className={`${styles.address} mono`}>{deposit.data.legacyAddress}</span>
                      <CopyButton value={deposit.data.legacyAddress} />
                    </div>
                    <p className={styles.hint} style={{ marginTop: "0.6rem" }}>
                      For sites that don't take the one above. Send only {deposit.data.symbol} to it. It looks like a
                      Bitcoin address, but Bitcoin (BTC) sent there isn't credited.
                    </p>
                  </>
                )}
                {deposit.data.lnurl && (
                  <>
                    <p className="eyebrow" style={{ marginTop: "1.1rem" }}>
                      If your wallet asks for an LNURL
                    </p>
                    <div className={styles.addressRow}>
                      <span className={`${styles.address} mono`}>{deposit.data.lnurl}</span>
                      <CopyButton value={deposit.data.lnurl} />
                    </div>
                    <LightningInvoice />
                  </>
                )}

                {(deposit.data.memo || deposit.data.destinationTag) && (
                  <div className={styles.warning}>
                    <Icon name="alertTriangle" size={16} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className={styles.warningTitle}>
                        {deposit.data.memo ? "Memo required" : "Destination tag required"}
                      </p>
                      <p className={styles.warningBody}>
                        This address is shared with other users. Without the{" "}
                        {deposit.data.memo ? "memo" : "tag"} below, your deposit can't be
                        credited to your account. The QR code has only the address.
                      </p>
                      <div className={styles.addressRow}>
                        <span className={`${styles.address} mono`}>
                          {deposit.data.memo ?? deposit.data.destinationTag}
                        </span>
                        <CopyButton
                          value={(deposit.data.memo ?? deposit.data.destinationTag) as string}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>
        ) : typing ? null : (
          <p className={styles.hint}>Choose the coin you're sending to see its address.</p>
        )}
      </section>
    </PageShell>
  );
}
