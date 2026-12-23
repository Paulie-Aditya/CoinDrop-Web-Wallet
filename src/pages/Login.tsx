import { Navigate, useLocation } from "react-router-dom";
import { Wordmark } from "../components/Wordmark";
import { CoinLoader } from "../components/CoinLoader";
import { BrandIcon } from "../components/Icon";
import { AUTH_PROVIDERS, startLogin } from "../api/auth";
import { useSession } from "../features/auth/useSession";
import { HolidayGarland, HolidayGreeting, HolidayScene } from "../features/holiday/Holiday";
import styles from "./Login.module.css";

export function Login() {
  const location = useLocation();
  const { isPending, isAuthenticated } = useSession();
  const { from, expired } = (location.state ?? {}) as { from?: string; expired?: boolean };

  if (isPending) return <CoinLoader label="Checking your session" />;
  if (isAuthenticated) return <Navigate to={from ?? "/wallet"} replace />;

  return (
    <>
      <HolidayScene />
      <HolidayGarland />
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.brand}>
            <Wordmark size={26} />
            <HolidayGreeting className={styles.greeting} />
          </div>
          <h1 className={styles.title}>Log in to your wallet</h1>
          <p className={styles.lede}>
            {expired
              ? "You've been signed out. Log in again and you'll go back to where you were."
              : "Use the same account you use with the CoinDrop bot. Your balances carry straight over."}
          </p>

          <div className={styles.providers}>
            {AUTH_PROVIDERS.map((provider) => (
              <button
                key={provider.id}
                className="btn btn--primary btn--block"
                onClick={() => startLogin(provider.id, from ? `/auth/callback?from=${encodeURIComponent(from)}` : "/auth/callback")}
              >
                <BrandIcon name={provider.id} size={17} />
                Continue with {provider.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
