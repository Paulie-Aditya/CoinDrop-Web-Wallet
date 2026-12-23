import { Link } from "react-router-dom";
import { CoinChip } from "../../components/CoinChip";
import { Icon } from "../../components/Icon";
import { Sheet } from "../../components/Sheet";
import sheet from "../../components/Sheet.module.css";
import { formatUnits } from "../../lib/format";
import type { Balance } from "../../api/types";
import { useCurrency } from "../currency/CurrencyContext";
import { useCurrencies } from "./useBalances";
import { useSwapAssets } from "./useSwap";

/** One coin you hold, and what you can do with it. */
export function CoinSheet({ coin, onClose }: { coin: Balance; onClose: () => void }) {
  const { money } = useCurrency();
  const currencies = useCurrencies();
  const swaps = useSwapAssets();
  // Left out only when it's known not to work: the Swap page would quietly pick another coin.
  const canSwap = swaps.data?.assets.some((a) => a.symbol === coin.symbol) ?? false;
  const canDeposit = currencies.data?.find((c) => c.symbol === coin.symbol)?.depositable ?? true;

  const actions = [
    { to: "send", label: "Send", icon: "arrowUpRight", show: true },
    { to: "deposit", label: "Deposit", icon: "arrowDownLeft", show: canDeposit },
    { to: "swap", label: "Swap", icon: "swap", show: canSwap },
    { to: "withdraw", label: "Withdraw", icon: "external", show: true },
  ].filter((a) => a.show);

  return (
    <Sheet title={coin.symbol} onClose={onClose}>
      <div className={sheet.head}>
        <CoinChip symbol={coin.symbol} size={42} />
        <div>
          <h2>{coin.name}</h2>
          {coin.chainName && (
            <p className={sheet.sub}>{coin.isToken ? `Token on ${coin.chainName}` : `${coin.chainName} network`}</p>
          )}
        </div>
      </div>
      <div>
        <p className={`${sheet.amount} mono`}>
          {formatUnits(coin.amount, coin.decimals)} {coin.symbol}
        </p>
        <p className={`${sheet.sub} mono`}>{money(coin.usdValue)}</p>
      </div>
      <div className={sheet.actions}>
        {actions.map((a) => (
          <Link key={a.to} to={`/wallet/${a.to}?coin=${encodeURIComponent(coin.symbol)}`} className="btn btn--outline">
            <Icon name={a.icon} size={16} />
            {a.label}
          </Link>
        ))}
      </div>
    </Sheet>
  );
}
