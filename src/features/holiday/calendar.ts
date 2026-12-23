// Which holiday the site is dressed for today, by the visitor's own calendar.
// This folder is the same in coindrop-site (components/holiday) and
// CoinDrop-Web-Wallet (src/features/holiday): change both together.

export type HolidayId =
  | "christmas"
  | "new-year"
  | "lunar-new-year"
  | "valentines"
  | "eid"
  | "holi"
  | "easter"
  | "halloween"
  | "diwali"
  | "thanksgiving";

export interface Holiday {
  id: HolidayId;
  greeting: string;
}

type MonthDay = [month: number, day: number];

interface Entry {
  id: HolidayId;
  greeting: string | ((year: number) => string);
  /** The day itself in a given year; undefined when we have no date for it. */
  on: (year: number) => MonthDay | undefined;
  /** Days shown before and after it. */
  before: number;
  after: number;
}

// These follow the moon, so they are looked up rather than calculated. Add the
// next years before 2031: a year with no date here shows nothing. Eid can move
// by a day with the moon sighting, which its window allows for.
const LUNAR_NEW_YEAR: Record<number, MonthDay> = { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3] };
const EID_AL_FITR: Record<number, MonthDay> = { 2027: [3, 9], 2028: [2, 27], 2029: [2, 15], 2030: [2, 5] };
const EID_AL_ADHA: Record<number, MonthDay> = { 2027: [5, 16], 2028: [5, 5], 2029: [4, 24], 2030: [4, 14] };
const HOLI: Record<number, MonthDay> = { 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20] };
const DIWALI: Record<number, MonthDay> = { 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };

/** Western Easter Sunday (the anonymous Gregorian algorithm). */
function easter(year: number): MonthDay {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return [Math.floor(n / 31), (n % 31) + 1];
}

/** Fourth Thursday of November. */
function thanksgiving(year: number): MonthDay {
  const firstWeekday = new Date(year, 10, 1).getDay();
  return [11, 1 + ((4 - firstWeekday + 7) % 7) + 21];
}

// When two overlap, the one whose day is nearer wins, then the earlier in this list.
const HOLIDAYS: Entry[] = [
  { id: "christmas", greeting: "Merry Christmas", on: () => [12, 25], before: 15, after: 5 },
  { id: "new-year", greeting: (year) => `Happy New Year ${year}`, on: () => [1, 1], before: 1, after: 2 },
  { id: "lunar-new-year", greeting: "Happy Lunar New Year", on: (y) => LUNAR_NEW_YEAR[y], before: 2, after: 3 },
  { id: "valentines", greeting: "Happy Valentine's Day", on: () => [2, 14], before: 2, after: 0 },
  { id: "eid", greeting: "Eid Mubarak", on: (y) => EID_AL_FITR[y], before: 1, after: 2 },
  { id: "eid", greeting: "Eid Mubarak", on: (y) => EID_AL_ADHA[y], before: 1, after: 3 },
  { id: "holi", greeting: "Happy Holi", on: (y) => HOLI[y], before: 1, after: 1 },
  { id: "easter", greeting: "Happy Easter", on: easter, before: 1, after: 1 },
  { id: "diwali", greeting: "Happy Diwali", on: (y) => DIWALI[y], before: 2, after: 1 },
  { id: "halloween", greeting: "Happy Halloween", on: () => [10, 31], before: 6, after: 0 },
  { id: "thanksgiving", greeting: "Happy Thanksgiving", on: thanksgiving, before: 2, after: 0 },
];

const dayNumber = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day) / 86_400_000;

const resolve = (entry: Entry, year: number): Holiday => ({
  id: entry.id,
  greeting: typeof entry.greeting === "string" ? entry.greeting : entry.greeting(year),
});

export function holidayOn(date: Date): Holiday | null {
  const thisYear = date.getFullYear();
  const today = dayNumber(thisYear, date.getMonth() + 1, date.getDate());
  let best: Holiday | null = null;
  let bestDistance = Infinity;
  for (const entry of HOLIDAYS) {
    // Next year too: New Year's Eve belongs to the coming January 1.
    for (const year of [thisYear, thisYear + 1]) {
      const on = entry.on(year);
      if (!on) continue;
      const offset = today - dayNumber(year, ...on);
      if (offset < -entry.before || offset > entry.after || Math.abs(offset) >= bestDistance) continue;
      best = resolve(entry, year);
      bestDistance = Math.abs(offset);
    }
  }
  return best;
}

/** Add ?holiday=diwali (any id above) to a URL to preview it, or ?holiday=none to switch it off. */
export function holidayFromUrl(search: string, date: Date): Holiday | null {
  const wanted = new URLSearchParams(search).get("holiday");
  if (wanted === null) return holidayOn(date);
  const entry = HOLIDAYS.find((h) => h.id === wanted);
  return entry ? resolve(entry, date.getFullYear() + 1) : null;
}
