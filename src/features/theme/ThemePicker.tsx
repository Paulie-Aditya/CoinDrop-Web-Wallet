import { Icon } from "../../components/Icon";
import { setTheme, useTheme, type Theme } from "./theme";
import styles from "./ThemePicker.module.css";

const THEMES: { id: Theme; name: string }[] = [
  { id: "blue", name: "CoinDrop blue" },
  { id: "dark", name: "Midnight" },
];

/** A tiny wallet in the theme's own colours. */
function Preview({ theme }: { theme: Theme }) {
  return (
    <span className={styles.preview} data-preview={theme} aria-hidden="true">
      <span className={styles.window}>
        <span className={styles.top}>
          <i className={styles.balance} />
          <i className={styles.button} />
        </span>
        {[0, 1].map((row) => (
          <span key={row} className={styles.coinRow}>
            <i className={styles.coin} />
            <i className={styles.name} />
            <i className={styles.amount} />
          </span>
        ))}
      </span>
    </span>
  );
}

export function ThemePicker() {
  const theme = useTheme();
  return (
    <section className={`panel ${styles.card}`}>
      <h2 className={styles.heading}>Theme</h2>
      <div className={styles.options} role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={styles.option}
            aria-pressed={theme === t.id}
            onClick={(e) => setTheme(t.id, e.currentTarget)}
          >
            <Preview theme={t.id} />
            <span className={styles.label}>
              {t.name}
              <span className={styles.check}>
                <Icon name="check" size={12} />
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
