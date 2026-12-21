// Pure helpers for the organiser dashboard: statuses, counts, dates and the chart's days.
// Dates are Lagos dates (Nigeria is UTC+1 all year, like the rest of the site).
import type { Board, DayPoint, LinkStatus, PersonRow, PersonStatus } from "./types";

const HOUR = 36e5;
const DAY = 864e5;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "YYYY-MM-DD" in Lagos for a moment. */
export const lagosDay = (t: string | number | Date) => new Date(new Date(t).getTime() + HOUR).toISOString().slice(0, 10);
const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Whole days from today (in Lagos) to `date`: 0 today, 1 tomorrow, negative once it's past. */
export const daysUntil = (date: string, now = new Date()) => Math.round((dayMs(date) - dayMs(lagosDay(now))) / DAY);

/** "Sat, 27 Dec" for a YYYY-MM-DD date; "" if there isn't one. */
export function giftDayLabel(date: string): string {
  if (!ISO_DAY.test(date)) return "";
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  const dayMonth = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return `${weekday}, ${dayMonth}`;
}

/** "21 Dec, 14:05" in Lagos time. */
export function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
  return `${day}, ${time}`;
}

export const statusOf = (s: Pick<LinkStatus, "openedAt" | "giftReadyAt">): PersonStatus =>
  s.giftReadyAt ? "ready" : s.openedAt ? "opened" : "sent";

/** Sent, then opened, then ready: the order "sort by status" uses. */
export const STATUS_RANK: Record<PersonStatus, number> = { sent: 0, opened: 1, ready: 2 };

/** The people table: the server's numbered statuses with this device's names (names[i] is link i).
 *  With no name on this device (another device, or a short list), "Person 3". */
export function peopleRows(board: Board, names: string[], fallback: (n: number) => string): PersonRow[] {
  return board.statuses.map((s) => ({
    i: s.i,
    name: names[s.i]?.trim() || fallback(s.i + 1),
    status: statusOf(s),
    openedAt: s.openedAt ?? s.giftReadyAt,
    readyAt: s.giftReadyAt,
  }));
}

export function counts(rows: Pick<PersonRow, "status">[]) {
  return {
    people: rows.length,
    opened: rows.filter((r) => r.status !== "sent").length,
    ready: rows.filter((r) => r.status === "ready").length,
  };
}

/** Running totals of opened and gift-ready links at the end of each day, from the draw's day
 *  to today (both in Lagos). Empty when the draw's day isn't known. */
export function progressByDay(board: Board, now = new Date()): DayPoint[] {
  if (!board.createdAt || Number.isNaN(Date.parse(board.createdAt))) return [];
  const from = dayMs(lagosDay(board.createdAt)), to = dayMs(lagosDay(now));
  const opened = board.statuses.map((s) => s.openedAt ?? s.giftReadyAt).filter((t): t is string => !!t).map(lagosDay);
  const ready = board.statuses.map((s) => s.giftReadyAt).filter((t): t is string => !!t).map(lagosDay);
  const out: DayPoint[] = [];
  for (let t = from; t <= to && out.length < 400; t += DAY) {
    const date = new Date(t).toISOString().slice(0, 10);
    out.push({ date, opened: opened.filter((d) => d <= date).length, ready: ready.filter((d) => d <= date).length });
  }
  return out;
}

/** How far it is from the draw's day to gift day, as a percentage (null without both dates). */
export function towardsGiftDay(createdAt: string, giftDate: string, now = new Date()): number | null {
  if (!createdAt || Number.isNaN(Date.parse(createdAt)) || !ISO_DAY.test(giftDate)) return null;
  const start = dayMs(lagosDay(createdAt)), end = dayMs(giftDate), today = dayMs(lagosDay(now));
  if (end <= start) return today >= end ? 100 : 0;
  return Math.round(Math.min(1, Math.max(0, (today - start) / (end - start))) * 100);
}
