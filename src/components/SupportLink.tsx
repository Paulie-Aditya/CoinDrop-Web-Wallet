import { SUPPORT_URL } from "../lib/support";
import { Icon } from "./Icon";

export function SupportLink({ className = "btn btn--outline" }: { className?: string }) {
  return (
    <a className={className} href={SUPPORT_URL} target="_blank" rel="noreferrer">
      Get help on Discord
      <Icon name="external" size={15} />
    </a>
  );
}
