// The organiser dashboard's data, shared by the server (lib/tracking) and the page.

/** One reveal link's status, by its position in the organiser's list. */
export type LinkStatus = { i: number; openedAt: string | null; giftReadyAt: string | null };

/** What GET /api/dashboard/[drawId] returns besides `ok`: positions and times, never names. */
export type Board = { people: number; createdAt: string; statuses: LinkStatus[] };

export type PersonStatus = "sent" | "opened" | "ready";

/** A row of the people table: the server's status with this device's name for it. */
export type PersonRow = { i: number; name: string; status: PersonStatus; openedAt: string | null; readyAt: string | null };

/** The chart: how many had opened, and had their gift, by the end of each day. */
export type DayPoint = { date: string; opened: number; ready: number };
