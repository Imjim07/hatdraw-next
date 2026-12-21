// A made-up 24-person draw for building and checking the dashboard's design. Used only in
// development, with ?demo=1 in the URL (components/dashboard/use-demo.ts loads it
// behind a NODE_ENV check). Never shipped or shown as real data.
import type { SavedDraw } from "./saved";
import type { Board } from "./types";
import { lagosDay } from "./status";

export const DEMO_ID = "demo";

const NAMES = [
  "Adaeze", "Tolu", "Chinedu", "Funke", "Emeka", "Ngozi", "Kunle", "Aisha", "Ifeoma", "Segun", "Bisi", "Uche",
  "Zainab", "Femi", "Amaka", "Tunde", "Halima", "Obinna", "Yetunde", "Ikenna", "Morayo", "Musa", "Chiamaka", "Dayo",
];
// 18 of 24 have opened their link; 9 of those have their gift (the dashboard's example numbers).
const OPENED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 19, 22];
const READY = [0, 2, 3, 5, 7, 9, 11, 13, 17];

export function demoDraw(now = new Date()): { saved: SavedDraw; board: Board; at: number } {
  const day = 864e5, t = now.getTime();
  const drawnAt = t - 7 * day - 3 * 36e5; // a week ago
  const statuses = NAMES.map((_, i) => {
    const k = OPENED.indexOf(i), r = READY.indexOf(i);
    // openings spread over the first five days, gifts over the last four
    const openedAt = k < 0 ? null : new Date(drawnAt + 2 * 36e5 + k * ((5 * day) / OPENED.length)).toISOString();
    const giftReadyAt = r < 0 ? null : new Date(t - 4 * day + r * ((4 * day - 2 * 36e5) / READY.length)).toISOString();
    return { i, openedAt, giftReadyAt };
  });
  return {
    saved: {
      drawId: DEMO_ID,
      organiserKey: "",
      eventName: "Office Christmas party",
      budget: "10000",
      giftDate: lagosDay(t + 6 * day),
      place: "Lekki, Lagos",
      names: NAMES,
      createdAt: new Date(drawnAt).toISOString(),
      plan: { kind: "tier", label: "Mid circle" },
    },
    board: { people: NAMES.length, createdAt: new Date(drawnAt).toISOString(), statuses },
    at: t,
  };
}
