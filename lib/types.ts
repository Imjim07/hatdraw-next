export type Kind = "friends" | "family" | "company";

export type EventInfo = {
  name: string;
  kind: Kind;
  budget: string; // digits only
  date: string; // YYYY-MM-DD
  where: string;
  note: string;
};

/** What a reveal link decrypts to. */
export type RevealPayload = {
  v: 1;
  e: EventInfo;
  g: string; // giver
  r: string; // receiver
  // Links from a tracked draw (the organiser dashboard) also carry, inside the sealed token:
  d?: string; // the draw's id
  i?: number; // this link's position in the organiser's list (0..n-1); never a name
};

/** What /api/reveal sends back: the match without the tracking fields. */
export type RevealMatch = Omit<RevealPayload, "d" | "i">;

/** The organiser dashboard's handle on a draw: its id and a key only the organiser gets (once). */
export type DrawTrack = { drawId: string; organiserKey: string };

export type DrawRequest = {
  event: EventInfo;
  people: string[];
  ex: [string, string][];
  circle: boolean;
  blind: boolean;
  reference?: string; // KDR- payment reference for paid draws (from /api/pay/start)
  passCode?: string; // or a Year pass code
};

export type DrawResponse =
  | { ok: true; circle: boolean; givers: { name: string; token: string }[]; pairs?: [string, string][]; pass?: { expiresAt: string; drawsLeft: number };
      /** Absent when tracking storage isn't available: the draw still works, without a dashboard. */
      track?: DrawTrack }
  // error is a short code (DrawError); the page turns it into words (santa.apiErrors).
  | { ok: false; error: DrawError; reference?: string; upgradeFrom?: string; extraKobo?: number; tier?: { id: string; label: string } };

/** The draw and payment APIs' error codes. */
export type DrawError =
  | "invalid_request" | "no_name" | "too_few" | "too_many" | "rules_too_strict"
  | "payment_required" | "payments_unavailable" | "payment_not_verified" | "payment_already_used" | "tier_upgrade"
  | "pass_invalid" | "pass_too_big" | "server_error";
