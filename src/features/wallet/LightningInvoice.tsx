import { useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toApiError } from "../../api/http";
import { CopyButton } from "../../components/CopyButton";
import { cleanAmount, formatUnitsPlain, toUnits } from "../../lib/format.ts";
import { LIGHTNING } from "./lightning";
import { useDepositInvoice } from "./useDeposit";
import styles from "../../pages/WalletActions.module.css";

const DECIMALS = 8;

/** Makes a payment request for an exact amount: many exchanges won't pay a Lightning address. */
export function LightningInvoice() {
  const [text, setText] = useState("");
  const make = useDepositInvoice(LIGHTNING);
  const units = toUnits(text, DECIMALS);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (units && !make.isPending) make.mutate(units);
  }

  if (make.data) {
    const amount = `${formatUnitsPlain(make.data.amount, DECIMALS)} BTC`;
    return (
      <section className={styles.invoice} aria-label="Lightning invoice">
        <p className={styles.label}>Invoice for {amount}</p>
        <div className={styles.qr}>
          <QRCodeSVG value={make.data.invoice.toUpperCase()} title={`QR code of your invoice for ${amount}`} size={220} level="L" marginSize={3} />
        </div>
        <div className={styles.addressRow}>
          <span className={`${styles.address} mono`}>{make.data.invoice}</span>
          <CopyButton value={make.data.invoice} />
        </div>
        <p className={styles.hint}>
          Paste it at the exchange, and enter exactly {amount} if it asks for an amount. It works once, for{" "}
          {Math.round(make.data.expiresInSeconds / 3600)} hours.
        </p>
        <button type="button" className={`btn btn--ghost btn--sm ${styles.inlineLink}`} onClick={() => { make.reset(); setText(""); }}>
          Make another invoice
        </button>
      </section>
    );
  }

  return (
    <form className={styles.invoice} onSubmit={submit}>
      <label className={styles.label} htmlFor="invoice-amount">
        Exchange asking for an invoice? Enter the BTC you'll send
      </label>
      <div className={styles.row}>
        <input
          id="invoice-amount"
          className={styles.input}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.001"
          value={text}
          onChange={(e) => {
            const next = cleanAmount(e.target.value, DECIMALS);
            if (next !== null) setText(next);
          }}
        />
        <button type="submit" className="btn btn--outline" disabled={!units || make.isPending}>
          {make.isPending ? "Making it…" : "Get invoice"}
        </button>
      </div>
      {make.isError && <p className={styles.error} role="alert">{toApiError(make.error).message}</p>}
    </form>
  );
}
