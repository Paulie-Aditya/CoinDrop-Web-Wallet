import { useSearchParams } from "react-router-dom";
import { toApiError } from "../../api/http";
import { startLink } from "../../api/links";
import type { LinkOffer, LinkPlatform } from "../../api/types";
import { Button } from "../../components/Button";
import { CoinLoader } from "../../components/CoinLoader";
import { BrandIcon, Icon } from "../../components/Icon";
import { Sheet } from "../../components/Sheet";
import sheet from "../../components/Sheet.module.css";
import { SuccessCheck } from "../../components/SuccessCheck";
import { SupportLink } from "../../components/SupportLink";
import page from "../../pages/WalletActions.module.css";
import { useCurrency } from "../currency/CurrencyContext";
import styles from "./LinkedAccounts.module.css";
import { useLinking } from "./useLinks";

const PLATFORMS: { id: LinkPlatform; label: string }[] = [
  { id: "discord", label: "Discord" },
  { id: "telegram", label: "Telegram" },
  { id: "kick", label: "Kick" },
];
const labelOf = (id: LinkPlatform) => PLATFORMS.find((p) => p.id === id)!.label;

export function LinkedAccounts() {
  const linking = useLinking();
  const { links, offer, adding, status, problem } = linking;
  const [params, setParams] = useSearchParams();
  const loginError = params.get("error");

  return (
    <section className={`panel ${page.card}`}>
      <div>
        <h2 className={styles.heading}>Linked accounts</h2>
        <p className={page.hint}>One balance, whichever one you use.</p>
      </div>
      {links.isPending ? (
        <ul className={styles.list} role="status" aria-label="Loading your linked accounts">
          {PLATFORMS.map((p) => (
            <li key={p.id} className={styles.item}>
              <BrandIcon name={p.id} size={20} />
              <div className={styles.name}>
                <p>{p.label}</p>
                <div className="skeleton" style={{ width: 84, height: 11, marginTop: 6 }} />
              </div>
            </li>
          ))}
        </ul>
      ) : !links.data ? (
        <p className={page.error}>{toApiError(links.error).message}</p>
      ) : (
        <ul className={styles.list}>
          {PLATFORMS.map((p) => {
            const account = links.data.accounts.find((a) => a.platform === p.id);
            return (
              <li key={p.id} className={styles.item}>
                <BrandIcon name={p.id} size={20} />
                <div className={styles.name}>
                  <p>{p.label}</p>
                  <p className={page.hint}>{account ? (account.username ?? "Linked") : p.id === adding && status === "linking" ? "Linking…" : "Not linked"}</p>
                </div>
                {account ? (
                  <span className={styles.linked}>
                    <Icon name="check" size={16} />
                    Linked
                  </span>
                ) : p.id === adding && status === "linking" ? null : (
                  <Button size="sm" className={styles.link} aria-label={`Link ${p.label}`} onClick={() => startLink(p.id)}>
                    Link
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {loginError && (
        <p className={page.error} role="alert">
          {loginError.endsWith("_unavailable")
            ? "That login isn't available right now. Try again later."
            : "Nothing was linked. The login was cancelled or didn't go through."}{" "}
          <button type="button" className={page.inlineLink} onClick={() => setParams({}, { replace: true })}>
            Dismiss
          </button>
        </p>
      )}
      {!offer && problem && (
        <p className={page.error} role="alert">
          {problem}
        </p>
      )}
      {offer && <LinkSheet key={offer.id} offer={offer} linking={linking} />}
    </section>
  );
}

function LinkSheet({ offer, linking }: { offer: LinkOffer; linking: ReturnType<typeof useLinking> }) {
  const { money } = useCurrency();
  const { agree, status, problem, close } = linking;
  const label = labelOf(offer.platform);

  const title =
    offer.kind === "blocked" ? `Can't link this ${label} account`
    : !status ? `Link this ${label} account?`
    : status === "linked" ? `${label} linked`
    : status === "failed" ? "That didn't work"
    : `Linking ${label}`;

  return (
    <Sheet title={title} onClose={close}>
      <div className={sheet.head}>
        <BrandIcon name={offer.platform} size={26} />
        <div>
          <h2>{title}</h2>
          <p className={sheet.sub}>{offer.username}</p>
        </div>
      </div>

      {offer.kind === "blocked" ? (
        <>
          <p className={styles.text}>{offer.detail}</p>
          <SupportLink />
        </>
      ) : !status ? (
        <>
          <p className={styles.text}>
            {offer.kind === "merge"
              ? `It has its own CoinDrop wallet with ${money(offer.totalUsd ?? "0")}. That moves in with yours: one balance and one history. Both usernames and CoinDrop IDs keep working.`
              : `It will share this wallet, so you can tip ${offer.platform === "kick" ? "in Kick chat" : `and withdraw on ${label}`} with the same balance.`}
          </p>
          <p className={styles.text}>
            <strong>You can't undo this.</strong> Anyone who can log in to {offer.username} on {label} will be able to use your coins.
          </p>
          {agree.isError && (
            <p className={page.error} role="alert">
              {toApiError(agree.error).message}
            </p>
          )}
          <div className={sheet.actions}>
            <Button variant="ghost" disabled={agree.isPending} onClick={close}>
              Not now
            </Button>
            <Button variant="primary" disabled={agree.isPending} onClick={() => agree.mutate(offer)}>
              {agree.isPending ? "Linking…" : `Link ${label}`}
            </Button>
          </div>
        </>
      ) : status === "linked" ? (
        <>
          <div className={styles.done}>
            <SuccessCheck />
            <p className={styles.text}>{offer.kind === "merge" ? "Both accounts now share one balance." : `${label} now uses this wallet.`}</p>
          </div>
          <Button variant="primary" onClick={close}>
            Done
          </Button>
        </>
      ) : status === "failed" ? (
        <>
          <p className={styles.text}>{problem}</p>
          <SupportLink />
        </>
      ) : (
        <>
          <CoinLoader label="This takes a few seconds" />
          <p className={sheet.sub}>You can close this. It carries on without you.</p>
        </>
      )}
    </Sheet>
  );
}
