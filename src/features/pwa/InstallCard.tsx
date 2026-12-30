import { Button } from "../../components/Button";
import { Icon } from "../../components/Icon";
import { LogoMark } from "../../components/LogoMark";
import { dismissInstall, install, useInstallOffer } from "./install";
import styles from "./InstallCard.module.css";

/** On phones, until it's installed or dismissed. */
export function InstallCard() {
  const offer = useInstallOffer();
  if (!offer) return null;

  return (
    <section className={`panel ${styles.card}`} aria-label="Install the app">
      <LogoMark size={36} />
      <div className={styles.text}>
        <p className={styles.title}>Put CoinDrop on your home screen</p>
        {offer === "ios" ? (
          <p className={styles.body}>
            Tap <Icon name="upload" size={15} className={styles.share} /> <strong>Share</strong>, then{" "}
            <strong>Add to Home Screen</strong>. You can turn on alerts there too.
          </p>
        ) : (
          <p className={styles.body}>Opens full screen, and can alert you when a deposit or a tip lands.</p>
        )}
      </div>
      {offer === "prompt" && (
        <Button size="sm" variant="primary" className={styles.install} onClick={() => void install()}>
          Install
        </Button>
      )}
      <button type="button" className={styles.close} onClick={dismissInstall} aria-label="Dismiss">
        <Icon name="x" size={16} />
      </button>
    </section>
  );
}
