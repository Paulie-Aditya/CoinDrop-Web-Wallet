/** Formatting helpers. Ledger amounts are smallest-unit integers that can
 *  exceed Number.MAX_SAFE_INTEGER, so unit conversion goes through BigInt. */

/** "12345678", 8 -> "0.12345678" (trailing zeros trimmed, min 2 dp kept). */
export function formatUnits(amount: string, decimals: number): string {
  let negative = false;
  let digits = amount.trim();
  if (digits.startsWith("-")) {
    negative = true;
    digits = digits.slice(1);
  }
  if (!/^\d+$/.test(digits)) return "0";

  const padded = digits.padStart(decimals + 1, "0");
  const whole = padded.slice(0, padded.length - decimals);
  let frac = decimals > 0 ? padded.slice(padded.length - decimals) : "";

  // keep at most 8 significant fractional digits, trim trailing zeros
  frac = frac.slice(0, 8).replace(/0+$/, "");

  const wholeGrouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = frac ? `${wholeGrouped}.${frac}` : wholeGrouped;
  return negative && body !== "0" ? `-${body}` : body;
}

/** Full-precision decimal string, no grouping/truncation — for form inputs
 *  (e.g. a "Max" fill button), never for display. */
export function formatUnitsPlain(amount: string, decimals: number): string {
  let negative = false;
  let digits = amount.trim();
  if (digits.startsWith("-")) {
    negative = true;
    digits = digits.slice(1);
  }
  if (!/^\d+$/.test(digits)) return "0";

  const padded = digits.padStart(decimals + 1, "0");
  const whole = padded.slice(0, padded.length - decimals);
  const frac = decimals > 0 ? padded.slice(padded.length - decimals).replace(/0+$/, "") : "";
  const body = frac ? `${whole}.${frac}` : whole;
  return negative && body !== "0" ? `-${body}` : body;
}

/** What an amount field should hold after an edit, or null to refuse the edit.
 *  A comma counts as a decimal point: many phone keyboards only have a comma, and
 *  dropping it would turn 0,001 into 1. */
export function cleanAmount(raw: string, decimals: number): string | null {
  let text = raw.replace(/\s/g, "");
  // Pasted with thousands separators ("1,234.56"). One comma alone ("1,234") could mean
  // either, so it stays a decimal point: the smaller amount, and visible in the field.
  const grouped = /^\d{1,3}(,\d{3})+\.\d*$/.test(text) || /^\d{1,3}(,\d{3}){2,}$/.test(text);
  text = grouped ? text.replaceAll(",", "") : text.replace(",", ".");
  if (!/^\d*\.?\d*$/.test(text)) return null;
  const [whole, frac] = text.split(".");
  if (frac === undefined || decimals === 0) return whole;
  return `${whole}.${frac.slice(0, decimals)}`;
}

/** A typed amount in smallest units, or null when it isn't a positive amount. */
export function toUnits(amount: string, decimals: number): string | null {
  if (!/^(\d+\.?\d*|\.\d+)$/.test(amount.trim())) return null;
  const units = parseUnits(amount, decimals);
  return units === "0" ? null : units;
}

/** Inverse of formatUnits(Plain): "0.5", 8 -> "50000000" (smallest-unit integer string).
 *  Throws on anything but a plain decimal: a wrong guess here moves the wrong amount. */
export function parseUnits(display: string, decimals: number): string {
  const trimmed = display.trim();
  if (!/^\d*\.?\d*$/.test(trimmed)) throw new RangeError(`Not a plain amount: "${display}"`);
  const [whole = "", frac = ""] = trimmed.split(".");
  return (whole + frac.slice(0, decimals).padEnd(decimals, "0")).replace(/^0+(?=\d)/, "") || "0";
}

const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Sub-dollar amounts get up to 4 decimal places instead of flattening to the
// nearest cent, so a $0.0037 fee (or a $0.187 one) doesn't read as "$0.00"
// (or lose the .007 that actually distinguishes it from a same-cent amount).
const usdSmallFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export function formatUsd(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "—";
  if (n !== 0 && Math.abs(n) < 1) return usdSmallFmt.format(n);
  return usdFmt.format(n);
}

// One Intl.NumberFormat per (currency, precision) pair — constructing these
// is non-trivial, and the set of currencies in play is small and fixed.
const moneyFmtCache = new Map<string, Intl.NumberFormat>();

function getMoneyFmt(code: string, small: boolean): Intl.NumberFormat {
  const key = `${code}:${small}`;
  let fmt = moneyFmtCache.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      ...(small ? { maximumFractionDigits: 6 } : {}),
    });
    moneyFmtCache.set(key, fmt);
  }
  return fmt;
}

/** Same small-value precision bump as formatUsd, for any ISO currency code —
 *  used once a non-USD display currency is selected (see useCurrency()). */
export function formatMoney(value: string | number | null | undefined, code: string): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "—";
  try {
    return getMoneyFmt(code, n !== 0 && Math.abs(n) < 1).format(n);
  } catch {
    // an ISO code Intl doesn't recognize — fall back rather than throw
    return `${n.toFixed(2)} ${code}`;
  }
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
];

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.round((then - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 45) return "just now";
  for (const [unit, secs] of UNITS) {
    if (abs >= secs) return rtf.format(Math.round(diffSec / secs), unit);
  }
  return "just now";
}

const absFmt = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function absoluteTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : absFmt.format(d);
}
