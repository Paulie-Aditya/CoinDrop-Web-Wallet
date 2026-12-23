import { CopyButton } from "../../components/CopyButton";
import { Sheet } from "../../components/Sheet";
import sheet from "../../components/Sheet.module.css";
import { absoluteTime } from "../../lib/format";

export interface TransactionDetails {
  title: string;
  /** signed, with its coin: "+0.5 SOL" */
  amount: string;
  incoming: boolean;
  value: string;
  timestamp: string;
  facts: { label: string; value: string; copy?: boolean }[];
}

export function TransactionSheet({ tx, onClose }: { tx: TransactionDetails; onClose: () => void }) {
  return (
    <Sheet title={tx.title} onClose={onClose}>
      <div className={sheet.head}>
        <h2>{tx.title}</h2>
      </div>
      <p className={`${sheet.amount} mono`} style={{ color: tx.incoming ? "var(--pos)" : undefined }}>
        {tx.amount}
      </p>
      <dl className={sheet.facts}>
        {[{ label: "Value at the time", value: tx.value }, { label: "Date", value: absoluteTime(tx.timestamp) }, ...tx.facts].map(
          (f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>
                <span>{f.value}</span>
                {"copy" in f && f.copy && <CopyButton value={f.value} />}
              </dd>
            </div>
          ),
        )}
      </dl>
    </Sheet>
  );
}
