import { useState, type FormEvent } from "react";
import { toApiError } from "../../api/http";
import type { WithdrawStatus } from "../../api/types";
import { Button } from "../../components/Button";
import { isInvoice } from "./lightning";
import { findSaved } from "./savedAddresses";
import { useSaveAddress, useSavedAddresses } from "./useSavedAddresses";
import styles from "./SavedAddresses.module.css";

/** On a withdrawal's page: name its address, to pick it next time. */
export function SaveAddress({ withdrawal: w }: { withdrawal: WithdrawStatus }) {
  const { data: saved } = useSavedAddresses();
  const save = useSaveAddress();
  const [naming, setNaming] = useState(false);
  const [label, setLabel] = useState("");

  if (!saved || w.chainId == null || w.status === "failed" || isInvoice(w.toAddress)) return null;
  const existing = findSaved(saved, w.chainId, w.toAddress, w.memo);
  if (existing) return <p className={styles.meta}>Saved as {existing.label}</p>;

  if (!naming) {
    return (
      <Button size="sm" onClick={() => setNaming(true)}>
        Save this address
      </Button>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (label.trim() && !save.isPending) save.mutate({ withdrawalId: String(w.id), label });
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.meta} htmlFor="address-label">
        Name for this address
      </label>
      <div className={styles.formRow}>
        <input
          id="address-label"
          className={styles.input}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="My exchange"
          maxLength={40}
          autoComplete="off"
          autoFocus
        />
        <Button type="submit" size="sm" variant="primary" disabled={!label.trim() || save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
      {save.isError && (
        <p className={styles.error} role="alert">
          {toApiError(save.error).message}
        </p>
      )}
    </form>
  );
}
