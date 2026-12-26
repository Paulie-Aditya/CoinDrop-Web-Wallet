import { useState } from "react";
import { toApiError } from "../../api/http";
import type { SavedAddress } from "../../api/types";
import { Button } from "../../components/Button";
import { CopyButton } from "../../components/CopyButton";
import { Sheet } from "../../components/Sheet";
import sheet from "../../components/Sheet.module.css";
import { relativeTime } from "../../lib/format";
import { useDeleteSavedAddress } from "./useSavedAddresses";
import styles from "./SavedAddresses.module.css";

interface Props {
  /** the ones on the chosen coin's network */
  addresses: SavedAddress[];
  chainName: string | null | undefined;
  onPick: (address: SavedAddress) => void;
  onClose: () => void;
}

export function SavedAddressSheet({ addresses, chainName, onPick, onClose }: Props) {
  const remove = useDeleteSavedAddress();
  const [removing, setRemoving] = useState<number | null>(null);

  return (
    <Sheet title="Saved addresses" onClose={onClose}>
      <div className={sheet.head}>
        <div>
          <h2>Saved addresses</h2>
          {chainName && <p className={sheet.sub}>On {chainName}</p>}
        </div>
      </div>
      {addresses.length === 0 && <p className={sheet.sub}>None left on this network.</p>}
      <ul className={styles.list}>
        {addresses.map((a) => (
          <li key={a.id} className={styles.item}>
            <button type="button" className={styles.pick} onClick={() => onPick(a)}>
              <span className={styles.label}>{a.label}</span>
              <span className={`${styles.address} mono`}>{a.address}</span>
              {a.memo && <span className={`${styles.meta} mono`}>Memo {a.memo}</span>}
              <span className={styles.meta}>Saved {relativeTime(a.createdAt)}</span>
            </button>
            {removing === a.id ? (
              <span className={styles.buttons}>
                <Button
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(a.id, { onSuccess: () => setRemoving(null) })}
                >
                  {remove.isPending ? "Removing…" : `Remove ${a.label}`}
                </Button>
                <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => setRemoving(null)}>
                  Keep
                </Button>
              </span>
            ) : (
              <span className={styles.buttons}>
                <CopyButton value={a.address} />
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove ${a.label}`}
                  onClick={() => {
                    remove.reset();
                    setRemoving(a.id);
                  }}
                >
                  Remove
                </Button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {remove.isError && (
        <p className={styles.error} role="alert">
          {toApiError(remove.error).message}
        </p>
      )}
    </Sheet>
  );
}
