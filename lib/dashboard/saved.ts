// The organiser's draws, saved on their own device (localStorage "kdr-my-draws") so the
// dashboard can put names to the server's numbered statuses. Never tokens, links or
// matches: nothing here can open a reveal or show who got who. Every read and write is in
// try/catch (private browsing, full storage), and a broken entry is dropped, not trusted.
import { useSyncExternalStore } from "react";

export const MY_DRAWS_KEY = "kdr-my-draws";
const CHANGED = "kdr-my-draws-changed";
const MAX_SAVED = 50;

export type Plan =
  | { kind: "free" }
  | { kind: "tier"; label: string } // paid once for this draw (Mid circle, Big circle)
  | { kind: "pass"; used: number; total: number }; // a Year pass draw: used of total after this one

export type SavedDraw = {
  drawId: string;
  organiserKey: string;
  eventName: string;
  budget: string; // digits only
  giftDate: string; // YYYY-MM-DD or ""
  place: string;
  names: string[]; // in link order: names[i] is the person whose link is position i
  createdAt: string; // ISO; "" when this device only has the key (opened from a link)
  plan: Plan | null; // null when unknown on this device
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function cleanPlan(p: unknown): Plan | null {
  if (!p || typeof p !== "object") return null;
  const x = p as Record<string, unknown>;
  if (x.kind === "free") return { kind: "free" };
  if (x.kind === "tier" && typeof x.label === "string") return { kind: "tier", label: x.label.slice(0, 40) };
  if (x.kind === "pass" && Number.isInteger(x.used) && Number.isInteger(x.total)) return { kind: "pass", used: x.used as number, total: x.total as number };
  return null;
}

/** One saved draw, checked field by field; anything else on the object is left behind. */
export function cleanDraw(v: unknown): SavedDraw | null {
  if (!v || typeof v !== "object") return null;
  const x = v as Record<string, unknown>;
  if (typeof x.drawId !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(x.drawId)) return null;
  if (typeof x.organiserKey !== "string" || !/^[A-Za-z0-9_-]{0,64}$/.test(x.organiserKey)) return null;
  return {
    drawId: x.drawId,
    organiserKey: x.organiserKey,
    eventName: str(x.eventName, 60),
    budget: str(x.budget, 9).replace(/\D/g, ""),
    giftDate: /^\d{4}-\d{2}-\d{2}$/.test(str(x.giftDate, 10)) ? str(x.giftDate, 10) : "",
    place: str(x.place, 90),
    names: Array.isArray(x.names) ? x.names.slice(0, 500).map((n) => str(n, 40)) : [],
    createdAt: str(x.createdAt, 40),
    plan: cleanPlan(x.plan),
  };
}

/** What a finished draw saves: the event, the names in link order and the dashboard's id and
 *  key. Takes only those fields, so a draw response (tokens, pairs) can't leak in by accident. */
export function savedFromDraw(a: {
  track: { drawId: string; organiserKey: string };
  event: { name: string; budget: string; date: string; where: string };
  names: string[];
  plan: Plan | null;
  now?: Date;
}): SavedDraw {
  return cleanDraw({
    drawId: a.track.drawId,
    organiserKey: a.track.organiserKey,
    eventName: a.event.name,
    budget: a.event.budget,
    giftDate: a.event.date,
    place: a.event.where,
    names: a.names,
    createdAt: (a.now ?? new Date()).toISOString(),
    plan: a.plan,
  })!;
}

export function readDraws(): SavedDraw[] {
  try {
    const raw = JSON.parse(localStorage.getItem(MY_DRAWS_KEY) || "[]");
    return Array.isArray(raw) ? raw.map(cleanDraw).filter((d): d is SavedDraw => !!d) : [];
  } catch {
    return [];
  }
}

function write(list: SavedDraw[]) {
  try {
    localStorage.setItem(MY_DRAWS_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

/** Saves a draw at the top of the list. `replaces`: a draw this one takes over (a redraw). */
export function saveDraw(d: SavedDraw, replaces?: string) {
  write([d, ...readDraws().filter((x) => x.drawId !== d.drawId && x.drawId !== replaces)]);
}

export function updateDraw(drawId: string, patch: Partial<Omit<SavedDraw, "drawId">>) {
  write(readDraws().map((x) => (x.drawId === drawId ? cleanDraw({ ...x, ...patch }) ?? x : x)));
}

export function removeDraw(drawId: string) {
  write(readDraws().filter((x) => x.drawId !== drawId));
}

// useSyncExternalStore needs the same array back until the storage changes.
let cache: { raw: string | null; list: SavedDraw[] } = { raw: null, list: [] };
function snapshot(): SavedDraw[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(MY_DRAWS_KEY); } catch {}
  if (raw !== cache.raw) cache = { raw, list: readDraws() };
  return cache.list;
}
function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === MY_DRAWS_KEY || e.key === null) onChange(); };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGED, onChange);
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(CHANGED, onChange); };
}

/** The saved draws; null on the server and during hydration (the list lives in the browser). */
export function useSavedDraws(): SavedDraw[] | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
