import type { HolidayId } from "./calendar";

// Every ornament hangs from (0,0) and is about 16 units tall.
const HEART = "M0 15C-7 10.5-7.4 7-6.8 5.2-5.8 2.4-1.8 2.2 0 5.4 1.8 2.2 5.8 2.4 6.8 5.2 7.4 7 7 10.5 0 15Z";
const STAR = "M0 1.6 1.9 6.1 6.7 6.5 3 9.6 4.2 14.3 0 11.8-4.2 14.3-3 9.6-6.7 6.5-1.9 6.1Z";
const LEAF = "M0 3L-4.6 2L-3.8 4.4L-7.6 7.8L-6 8.4L-6.6 11.2L-3.8 10.4L-3 11.6L-1.8 9L-2.2 13.4L-1 12.6L0 15.4L1 12.6L2.2 13.4L1.8 9L3 11.6L3.8 10.4L6.6 11.2L6 8.4L7.6 7.8L3.8 4.4L4.6 2Z";
const BAT = "M0 5.4 1.2 3.4 2 5.6C4.4 3.6 7.4 3 10.4 3.8 8.6 5.2 8 7 8.2 9 6.8 8 5.2 8.2 4 9.6 2.8 8.8 1.2 9.4 0 11.8-1.2 9.4-2.8 8.8-4 9.6-5.2 8.2-6.8 8-8.2 9-8 7-8.6 5.2-10.4 3.8-7.4 3-4.4 3.6-2 5.6L-1.2 3.4Z";
const PETAL = "M0 2C4 4 5 9 0 14-5 9-4 4 0 2Z";
const CONFETTI = "M-3 6H3V10H-3Z";

const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const string = `<path d="M0-1V4" stroke="#93b4f5" stroke-width=".8"/>`;

const bulb = (c: string) =>
  path("M0 2C4 4 5 7.6 3.6 10.8 2.6 13 1 14 0 15.8-1 14-2.6 13-3.6 10.8-5 7.6-4 4 0 2Z", c) +
  `<ellipse cx="-1.5" cy="7" rx=".9" ry="2" fill="#fff" opacity=".55"/><rect x="-2.2" y="-1" width="4.4" height="4" rx="1" fill="#0b1a4a"/>`;
const star = (c: string) => string + path(STAR, c);
const ball = (c: string) =>
  string + `<circle cy="9" r="5.4" fill="${c}"/><ellipse cx="-1.8" cy="7" rx="1.2" ry="1.7" fill="#fff" opacity=".5"/><rect x="-1.5" y="2.4" width="3" height="2" rx=".5" fill="#ffe9a3"/>`;
const lantern =
  string +
  `<ellipse cy="7.6" rx="6.8" ry="4.8" fill="#e5252a"/><path d="M-3 3.4Q-5 7.6-3 11.8M0 3V12M3 3.4Q5 7.6 3 11.8" fill="none" stroke="#ffb54a" stroke-width=".7"/><rect x="-3" y="2" width="6" height="1.7" rx=".5" fill="#ffc93c"/><rect x="-3" y="11.5" width="6" height="1.7" rx=".5" fill="#ffc93c"/><path d="M-1.2 13V17M0 13V18M1.2 13V17" stroke="#ffc93c" stroke-width=".7"/>`;
const heart = (c: string) => string + path(HEART, c);
const crescent = string + path("M2.6 2.4A6.4 6.4 0 1 0 6 11.6 5.3 5.3 0 1 1 2.6 2.4Z", "#ffd84d");
const fanous =
  string +
  `<path d="M0 2C1 4 4.4 4.4 4.4 6.6H-4.4C-4.4 4.4-1 4 0 2Z" fill="#ffc93c"/><path d="M-4.4 6.6H4.4L3.2 13.4H-3.2Z" fill="#fff0b8"/><path d="M-4.4 6.6H4.4L3.2 13.4H-3.2ZM-1.5 6.6-1 13.4M1.5 6.6 1 13.4" fill="none" stroke="#d98b12" stroke-width=".9"/><rect x="-4" y="13.2" width="8" height="2" rx=".6" fill="#ffc93c"/>`;
const pennant = (c: string) => path("M-7.5-.5H7.5L0 14Z", c);
const egg = (c: string, band: string) =>
  string +
  path("M0 2.6C3.4 2.6 5.4 7 5.4 10.2A5.4 5.2 0 0 1-5.4 10.2C-5.4 7-3.4 2.6 0 2.6Z", c) +
  `<path d="M-4.7 7.4-3 9-1.2 7.4.6 9 2.4 7.4 4.7 9M-5 11.6H5" fill="none" stroke="${band}" stroke-width="1.2"/>`;
const marigold = (c: string, heartColor: string) =>
  [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => `<circle cy="3.6" r="2.4" fill="${c}" transform="translate(0 6) rotate(${a})"/>`)
    .join("") + `<circle cy="6" r="3.2" fill="${heartColor}"/>`;
const mangoLeaf =
  path("M0 0C4 4 4 10 0 17-4 10-4 4 0 0Z", "#2fa35a") + `<path d="M0 2V14" stroke="#bdf0c4" stroke-width=".6"/>`;
const diya =
  `<path d="M0-1 6 9M0-1-6 9" stroke="#ffc93c" stroke-width=".6"/><path d="M0 2.4C2 5 2 7.4 0 8.8-2 7.4-2 5 0 2.4Z" fill="#fff0b8"/>` +
  path("M-7 8.6H7C6.4 13 3.4 14.6 0 14.6S-6.4 13-7 8.6Z", "#d9582b") + `<path d="M-6.8 9.4H6.8" stroke="#ffc93c" stroke-width="1.2"/>`;
const pumpkin =
  `<path d="M0-1C.6 1 .4 2.4 1.4 4H-1.2C-.6 2.4-.6 1 0-1Z" fill="#3f8f3a"/><ellipse cx="-3.4" cy="9" rx="4" ry="5.2" fill="#e8660e"/><ellipse cx="3.4" cy="9" rx="4" ry="5.2" fill="#e8660e"/><ellipse cy="9" rx="3.8" ry="5.6" fill="#ff8a1f"/>` +
  path("M-4 7.4-1.6 7.4-2.8 5.4ZM1.6 7.4 4 7.4 2.8 5.4ZM-4 9.8H4C3 12.4-3 12.4-4 9.8Z", "#38125e");
const ghost =
  path("M-5 15.4V8A5 5.6 0 0 1 5 8V15.4L3.2 13.8 1.6 15.4 0 13.8-1.6 15.4-3.2 13.8Z", "#f3f6ff") +
  `<ellipse cx="-1.8" cy="8" rx=".9" ry="1.3" fill="#162456"/><ellipse cx="1.8" cy="8" rx=".9" ry="1.3" fill="#162456"/>`;
const bat = string + path(BAT, "#0a1233");
const leaf = (c: string) => path(LEAF, c) + `<path d="M0-1V11" stroke="#7a3510" stroke-width=".8"/>`;

interface Scene {
  /** Four ornaments, repeated along the string. */
  garland: [string, string, string, string];
  /** Light each ornament gives off. Leave out for things that don't glow. */
  glow?: [string, string, string, string];
  motion: "fall" | "rise" | "twinkle" | "fly" | "puff";
  /** Path of each piece, or a soft dot when missing. */
  shape?: string;
  colors: string[];
  /** Smallest and largest size, in CSS pixels. */
  size: [number, number];
  /** Pixels a second. */
  speed: number;
  /** 1 is a normal amount. */
  amount: number;
}

export const SCENES: Record<HolidayId, Scene> = {
  christmas: {
    garland: [bulb("#ff4b4b"), bulb("#ffd23f"), bulb("#3ddc7a"), bulb("#f4f8ff")],
    glow: ["#ff4b4b", "#ffd23f", "#3ddc7a", "#dbe9ff"],
    motion: "fall", colors: ["#ffffff", "#dbeafe"], size: [2, 7], speed: 34, amount: 1.3,
  },
  "new-year": {
    garland: [star("#ffd23f"), ball("#f4f8ff"), star("#ffd23f"), ball("#7fb2ff")],
    glow: ["#ffd23f", "#dbe9ff", "#ffd23f", "#7fb2ff"],
    motion: "fall", shape: CONFETTI, colors: ["#ffd23f", "#ffffff", "#7fb2ff", "#ff6b8b"], size: [9, 18], speed: 46, amount: 0.8,
  },
  "lunar-new-year": {
    garland: [lantern, star("#ffc93c"), lantern, star("#ffc93c")],
    glow: ["#ff5a3c", "#ffc93c", "#ff5a3c", "#ffc93c"],
    motion: "fall", shape: PETAL, colors: ["#ff9db5", "#ffc2d0", "#ff6f7d"], size: [8, 15], speed: 28, amount: 0.6,
  },
  valentines: {
    garland: [heart("#ff4d6d"), heart("#ffc2d4"), heart("#ff4d6d"), heart("#ffffff")],
    motion: "rise", shape: HEART, colors: ["#ff4d6d", "#ff8fa8", "#ffc2d4"], size: [9, 21], speed: 24, amount: 0.5,
  },
  eid: {
    garland: [fanous, star("#fff0b8"), crescent, star("#fff0b8")],
    glow: ["#ffc93c", "#fff0b8", "#ffd84d", "#fff0b8"],
    motion: "twinkle", shape: STAR, colors: ["#ffe49a", "#ffffff"], size: [5, 14], speed: 0, amount: 0.7,
  },
  holi: {
    garland: [pennant("#ff3d9a"), pennant("#ffd23f"), pennant("#2ed3a0"), pennant("#9b6bff")],
    motion: "puff", colors: ["#ff3d9a", "#ffb11f", "#2ed3a0", "#a45cff", "#28c4ff"], size: [160, 380], speed: 6, amount: 0.24,
  },
  easter: {
    garland: [egg("#ffd6e4", "#ff7fa8"), egg("#fff2b3", "#f0a92b"), egg("#c9f5dc", "#35b87a"), egg("#e2d6ff", "#8f6bea")],
    motion: "fall", shape: PETAL, colors: ["#ffd6e4", "#fff2b3", "#e2d6ff", "#ffffff"], size: [8, 14], speed: 24, amount: 0.55,
  },
  diwali: {
    garland: [marigold("#ff8a1f", "#ffb347"), mangoLeaf, diya, mangoLeaf],
    glow: ["", "", "#ffc93c", ""],
    motion: "rise", colors: ["#ffd23f", "#ffab3d", "#fff0b8"], size: [2, 5], speed: 30, amount: 1,
  },
  halloween: {
    garland: [pumpkin, bat, ghost, bat],
    glow: ["#ff8a1f", "", "", ""],
    motion: "fly", shape: BAT, colors: ["#0a1233", "#0f1b4d"], size: [20, 46], speed: 52, amount: 0.22,
  },
  thanksgiving: {
    garland: [leaf("#f2711c"), leaf("#ffc93c"), leaf("#d6402b"), leaf("#e8a33d")],
    motion: "fall", shape: LEAF, colors: ["#f2711c", "#ffc93c", "#d6402b"], size: [14, 26], speed: 32, amount: 0.4,
  },
};

const TILE = 144;
const HEIGHT = 32;
const SLOTS = [0.125, 0.375, 0.625, 0.875].map((t) => ({ x: TILE * t, y: 1 + 26 * t * (1 - t), turn: (0.5 - t) * -14 }));

const toUrl = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${HEIGHT}" viewBox="0 0 ${TILE} ${HEIGHT}">${body}</svg>`,
  )}")`;

/** CSS backgrounds that repeat along the header: the string itself, then two sets of lights that take turns. */
export function garlandLayers(id: HolidayId): { ornaments: string; lights: string[] } {
  const { garland, glow } = SCENES[id];
  const ornaments = SLOTS.map((s, i) => `<g transform="translate(${s.x} ${s.y}) rotate(${s.turn})">${garland[i]}</g>`);
  const wire = `<path d="M0 1Q${TILE / 2} 14 ${TILE} 1" fill="none" stroke="#93b4f5" stroke-width="1.2"/>`;
  const light = (i: number) =>
    glow?.[i]
      ? `<radialGradient id="g${i}"><stop stop-color="${glow[i]}" stop-opacity=".75"/><stop offset="1" stop-color="${glow[i]}" stop-opacity="0"/></radialGradient><circle cx="${SLOTS[i].x}" cy="${SLOTS[i].y + 9}" r="16" fill="url(#g${i})"/>`
      : "";
  const lights = [light(0) + light(2), light(1) + light(3)].filter(Boolean).map(toUrl);
  return { ornaments: toUrl(wire + ornaments.join("")), lights };
}
