import { PageShell } from "../components/PageShell";
import { BalancesCard } from "../features/wallet/BalancesCard";
import { RecentActivityCard } from "../features/wallet/RecentActivityCard";
import { InstallCard } from "../features/pwa/InstallCard";
import { Coachmarks, type CoachmarkStep } from "../features/onboarding/Coachmarks";
import styles from "./Wallet.module.css";

const TOUR_STEPS: CoachmarkStep[] = [
  {
    target: "balances",
    title: "Your balances",
    body: "Every coin you hold, with its live USD value and a running total. Tap a coin to send, swap, deposit or withdraw it.",
  },
  {
    target: "send",
    title: "Send",
    body: "Send coins straight to another CoinDrop user by CoinDrop ID, Discord ID, or Discord username — instant, no network fees.",
  },
  {
    target: "deposit",
    title: "Deposit",
    body: "Get an address — plus a memo or destination tag, when the coin needs one — for any supported coin.",
  },
  {
    target: "swap",
    title: "Swap",
    body: "Turn one coin in your balance into another — see the rate and fee before anything moves.",
  },
  {
    target: "withdraw",
    title: "Withdraw",
    body: "Send coins out in two steps: review the fee breakdown and a 30-second quote before anything actually moves.",
  },
  {
    target: "history",
    title: "Activity",
    body: "Every tip, drop, deposit, withdrawal and swap.",
  },
  {
    target: "notifications",
    title: "Notifications",
    body: "This bell lights up the moment a deposit lands on your account.",
  },
];

export function Wallet() {
  return (
    <PageShell>
      <div className={styles.stack}>
        <BalancesCard />
        <InstallCard />
        <RecentActivityCard />
      </div>

      <Coachmarks steps={TOUR_STEPS} storageKey="coindrop.tour.wallet.v1" label="Wallet tour" />
    </PageShell>
  );
}
