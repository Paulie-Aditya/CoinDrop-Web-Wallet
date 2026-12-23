import { Navigate, useLocation } from "react-router-dom";
import { Wordmark } from "../components/Wordmark";
import { CoinLoader } from "../components/CoinLoader";
import { BrandIcon } from "../components/Icon";
import { AUTH_PROVIDERS, startLogin } from "../api/auth";
import { useSession } from "../features/auth/useSession";
import styles from "./Login.module.css";

export function Login() {
  const location = useLocation();
  const { isPending, isAuthenticated } = useSession();
  const from = (location.state as { from?: string } | null)?.from;

  if (isPending) return <CoinLoader label="Checking your session" />;
  if (isAuthenticated) return <Navigate to={from ?? "/wallet"} replace />;

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Wordmark size={26} />
        <h1 className={styles.title}>Log in to your wallet</h1>
        <p className={styles.lede}>
          Use the same account you use with the CoinDrop bot. Your balances carry
          straight over.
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

        <p className={styles.fine}>
          On Telegram? Send <code>/link</code> to the CoinDrop bot to connect your
          Discord account, then log in with Discord here.
        </p>
      </div>
    </div>
  );
}
