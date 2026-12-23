import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./Sheet.module.css";

/** A small dialog: slides up from the bottom on phones, centred otherwise. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-label={title}
      onClose={onClose}
      // A click on the dialog element itself is a click on the backdrop.
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={styles.body}>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <Icon name="x" size={18} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
