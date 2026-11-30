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
};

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
  | { ok: true; circle: boolean; givers: { name: string; token: string }[]; pairs?: [string, string][]; pass?: { expiresAt: string; drawsLeft: number } }
  // error is a short code (DrawError); the page turns it into words (santa.apiErrors).
  | { ok: false; error: DrawError; reference?: string; upgradeFrom?: string; extraKobo?: number; tier?: { id: string; label: string } };

/** The draw and payment APIs' error codes. */
export type DrawError =
  | "invalid_request" | "no_name" | "too_few" | "too_many" | "rules_too_strict"
  | "payment_required" | "payments_unavailable" | "payment_not_verified" | "payment_already_used" | "tier_upgrade"
  | "pass_invalid" | "pass_too_big" | "server_error";
