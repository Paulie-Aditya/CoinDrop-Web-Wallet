import { setTheme, useTheme, type Theme } from "./theme";
import styles from "./ThemePicker.module.css";

const THEMES: { id: Theme; name: string }[] = [
  { id: "blue", name: "CoinDrop blue" },
  { id: "dark", name: "Dark" },
];

export function ThemePicker() {
  const theme = useTheme();
  return (
    <section className={`panel ${styles.card}`}>
      <h2 className={styles.heading}>Theme</h2>
      <div className={styles.options} role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button key={t.id} type="button" className={styles.option} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
            <span className={styles.swatch} data-swatch={t.id} aria-hidden="true" />
            {t.name}
          </button>
        ))}
      </div>
    </section>
  );
}
