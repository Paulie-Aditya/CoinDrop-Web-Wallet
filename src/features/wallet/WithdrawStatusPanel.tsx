import { useEffect } from "react";
import { Link } from "react-router-dom";
import { CoinLoader } from "../../components/CoinLoader";
import { StateBlock } from "../../components/StateBlock";
import { Icon } from "../../components/Icon";
import { CopyButton } from "../../components/CopyButton";
import { SupportLink } from "../../components/SupportLink";
import { SuccessCheck } from "../../components/SuccessCheck";
import { toApiError } from "../../api/http";
import { queryClient } from "../../lib/queryClient";
import { formatUnits } from "../../lib/format";
import { useCurrency } from "../currency/CurrencyContext";
import { SaveAddress } from "./SaveAddress";
import { isInvoice, shortAddress, wasRefunded } from "./lightning";
import { useWithdrawStatus } from "./useWithdraw";
import styles from "../../pages/WalletActions.module.css";

const IN_FLIGHT_COPY: Record<string, string> = {
  queued: "Your withdrawal is queued and will go out shortly.",
  processing: "Your withdrawal is broadcasting — this can take a few minutes.",
};

interface WithdrawStatusPanelProps {
  id: string;
}

export function WithdrawStatusPanel({ id }: WithdrawStatusPanelProps) {
  const { data, isPending, isError, error, refetch } = useWithdrawStatus(id);
  const { money } = useCurrency();

  useEffect(() => {
    if (data?.status === "done" || data?.status === "failed") {
      void queryClient.invalidateQueries({ queryKey: ["wallet", "balances"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet", "transactions"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet", "withdrawals"] });
    }
  }, [data?.status]);

  if (isPending) {
    return <CoinLoader label="Checking your withdrawal" />;
  }

  if (isError) {
    return (
      <StateBlock
        tone="error"
        title="Couldn't check withdrawal status"
        onRetry={() => void refetch()}
      >
        {toApiError(error).message}
      </StateBlock>
    );
  }

  if (data.status === "done") {
    return (
      <div>
        <div className={styles.doneWrap} style={{ paddingTop: 0 }}>
          <SuccessCheck />
          <p className="eyebrow" style={{ marginTop: "0.6rem" }}>
            Withdrawal complete
          </p>
        </div>

        <div className={styles.breakdown} style={{ marginTop: "0.9rem" }}>
          <div className={styles.breakdownRow} data-emphasis="true">
            <span className={styles.breakdownLabel}>Sent</span>
            <span className={styles.breakdownAmount}>
              <span className="mono">
                {formatUnits(data.sendAmount, data.decimals)} {data.currency}
              </span>
              {data.sendAmountUsd && (
                <span className={`${styles.breakdownUsd} mono`}>
                  {money(data.sendAmountUsd)}
                </span>
              )}
            </span>
          </div>
        </div>

        <div className={styles.addressBlock}>
          <p className={styles.label}>To</p>
          <div className={styles.addressRow}>
            <span className={`${styles.address} mono`}>{isInvoice(data.toAddress) ? shortAddress(data.toAddress) : data.toAddress}</span>
            <CopyButton value={data.toAddress} />
          </div>
          {data.memo && <p className={styles.hint}>Memo {data.memo}</p>}
          <div className={styles.actions}>
            <SaveAddress withdrawal={data} />
          </div>

          {data.txHash && (
            <>
              <p className={styles.label} style={{ marginTop: "0.75rem" }}>
                Transaction
              </p>
              <div className={styles.addressRow}>
                <span className={`${styles.address} mono`}>{data.txHash}</span>
                <CopyButton value={data.txHash} />
              </div>
            </>
          )}
        </div>

        <div className={styles.actions}>
          {data.explorerUrl && (
            <a
              className="btn btn--outline"
              href={data.explorerUrl}
              target="_blank"
              rel="noreferrer"
            >
              View on explorer
              <Icon name="external" size={15} />
            </a>
          )}
          <Link to="/wallet" className="btn btn--primary">
            Back to wallet
          </Link>
        </div>
      </div>
    );
  }

  if (data.status === "failed" && wasRefunded(data.error)) {
    return (
      <div className={styles.doneWrap}>
        <StateBlock tone="error" title="Withdrawal not sent">
          {data.error}
        </StateBlock>
        <Link to="/wallet" className="btn btn--primary">
          Back to wallet
        </Link>
      </div>
    );
  }

  if (data.status === "failed") {
    return (
      <div className={styles.doneWrap}>
        <StateBlock tone="error" title="Withdrawal failed">
          Something went wrong broadcasting this withdrawal. Your balance isn't
          automatically refunded, so send us withdrawal ID {data.id} and we'll look into it.
        </StateBlock>
        <div className={styles.actions} style={{ justifyContent: "center", marginBottom: "0.75rem" }}>
          <CopyButton value={String(data.id)} label="Copy withdrawal ID" />
          <SupportLink className="btn btn--outline btn--sm" />
        </div>
        <Link to="/wallet" className="btn btn--primary">
          Back to wallet
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.doneWrap}>
      <CoinLoader label={data.status === "processing" ? "Processing" : "Queued"} />
      <p className={styles.lede}>{IN_FLIGHT_COPY[data.status] ?? "Working on it…"}</p>
      <SaveAddress withdrawal={data} />
      <Link to="/wallet" className="btn btn--outline">
        Back to wallet
      </Link>
    </div>
  );
}
