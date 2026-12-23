import { NavLink } from "react-router-dom";
import { Icon } from "./Icon";
import styles from "./NavLinks.module.css";

const ITEMS = [
  { to: "/wallet", label: "Wallet", icon: "wallet", end: true },
  { to: "/wallet/send", label: "Send", icon: "arrowUpRight" },
  { to: "/wallet/swap", label: "Swap", icon: "swap" },
  { to: "/wallet/history", label: "Activity", icon: "list" },
];
const PROFILE = { to: "/wallet/profile", label: "Profile", icon: "user", end: false };

/** The main pages: a bar along the bottom on phones, links in the header otherwise
 *  (where the avatar already leads to the profile). CSS shows one of the two. */
export function NavLinks({ place }: { place: "header" | "bottom" }) {
  const items = place === "bottom" ? [...ITEMS, PROFILE] : ITEMS;
  return (
    <nav className={styles[place]} aria-label="Main">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={styles.link}
          data-coachmark={item.label === "Activity" ? "history" : undefined}
        >
          {place === "bottom" && <Icon name={item.icon} size={20} />}
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
