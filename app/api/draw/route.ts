import { randomInt } from "node:crypto";
import { draw } from "@/lib/draw";
import { seal } from "@/lib/seal";
import { MAX_PEOPLE } from "@/lib/config";
import { tierFor } from "@/lib/pricing";
import { paymentsReady } from "@/lib/paystack";
import { REFERENCE } from "@/lib/payments";
import { unlockWithPayment, spendPassDraw, type Fail, type PassInfo, type Unlock } from "@/lib/paywall";
import { startTracking } from "@/lib/tracking";
import type { DrawError, DrawRequest, DrawResponse, EventInfo, RevealPayload } from "@/lib/types";

// Draws a Secret Santa. Up to PRICING.FREE_MAX people: free, and nothing to do with
// payments (no Paystack call, no payments table). Bigger circles need a verified, unused,
// correctly priced Paystack reference or a working Year pass, checked here on the server.
// Errors are short codes ({ error: "payment_required" }); never names, tokens or keys.
const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);
const fail = (error: DrawError, status = 400, extra: object = {}) =>
  Response.json({ ok: false, error, ...extra } satisfies DrawResponse, { status, headers: { "Cache-Control": "no-store" } });

/** lib/paywall's reasons → this API's codes and statuses. */
function payFail(f: Fail, reference?: string) {
  const ref = reference ? { reference } : {};
  switch (f.code) {
    case "payment_used": return fail("payment_already_used", 409, ref);
    case "payments_off": return fail("payments_unavailable", 503);
    case "too_many": return fail("too_many", 400);
    case "tier_upgrade": return fail("tier_upgrade", 402, { ...ref, upgradeFrom: f.upgradeFrom, extraKobo: f.extraKobo, tier: f.tier ? { id: (f.tier as { id: string }).id, label: (f.tier as { label: string }).label } : undefined });
    case "pass_invalid": return fail("pass_invalid", 403);
    case "pass_too_big": return fail("pass_too_big", 403);
    default: return fail("payment_not_verified", 402, ref); // not found, not paid yet, wrong amount
  }
}

export async function POST(req: Request) {
  let body: DrawRequest;
  try { body = await req.json(); } catch { return fail("invalid_request"); }

  const event: EventInfo = {
    name: clip(body.event?.name, 60),
    kind: ["friends", "family", "company"].includes(body.event?.kind) ? body.event.kind : "friends",
    budget: clip(body.event?.budget, 9).replace(/\D/g, ""),
    date: /^\d{4}-\d{2}-\d{2}$/.test(body.event?.date ?? "") ? body.event.date : "",
    where: clip(body.event?.where, 90),
    note: clip(body.event?.note, 200),
  };
  if (!event.name) return fail("no_name");

  const people = [...new Map(
    (Array.isArray(body.people) ? body.people : [])
      .map((p) => clip(p, 40)).filter(Boolean)
      .map((p) => [p.toLowerCase(), p] as const),
  ).values()];
  if (people.length < 3) return fail("too_few");
  if (people.length > MAX_PEOPLE) return fail("too_many");

  const names = new Set(people);
  const ex = (Array.isArray(body.ex) ? body.ex : [])
    .filter((p): p is [string, string] => Array.isArray(p) && names.has(p[0]) && names.has(p[1]) && p[0] !== p[1]);

  // The paywall. The price comes from PRICING (lib/pricing.ts); the browser only passes a
  // Paystack reference or a Year pass code. With no working keys, paid draws are refused.
  let unlock: Unlock | null = null, passCode = "", pass: PassInfo | undefined;
  const reference = clip(body.reference, 40);
  if (tierFor(people.length)) {
    if (!paymentsReady()) return fail("payments_unavailable", 503);
    if (body.passCode) passCode = clip(body.passCode, 40);
    else if (!reference) return fail("payment_required", 402);
    else if (!REFERENCE.test(reference)) return fail("payment_not_verified", 402, { reference });
    else {
      try {
        const u = await unlockWithPayment(reference, people.length);
        if (!u.ok) return payFail(u, reference);
        unlock = u;
      } catch {
        console.error("[draw] payment_check_failed");
        return fail("server_error", 500, { reference });
      }
    }
  }

  // Work the draw out first: it changes nothing, so a failure here leaves the payment unused.
  const result = draw(people, ex, body.circle !== false, (n) => randomInt(n));
  if (!result) return fail("rules_too_strict", 422);

  // Then use up the payment (one reference, one draw; atomic, so two requests can't both
  // use it) or one draw of the pass.
  if (unlock && !(await unlock.claim())) return fail("payment_already_used", 409, { reference });
  if (passCode) {
    const r = await spendPassDraw(passCode, people.length);
    if (!r.ok) return payFail(r);
    pass = { expiresAt: r.expiresAt, drawsLeft: r.drawsLeft };
  }

  // The organiser dashboard: an id for this draw and a key only the organiser gets. Each link
  // then also carries the draw's id and its position in the list (never a name), so its
  // opening and "I've got my gift" can be counted. Without tracking storage the draw goes
  // ahead untracked.
  const track = await startTracking(people.length, event.date);

  try {
    const map = new Map(result.pairs);
    const givers = people.map((g, i) => ({
      name: g,
      token: seal({ v: 1, e: event, g, r: map.get(g)!, ...(track ? { d: track.drawId, i } : {}) } satisfies RevealPayload),
    }));
    const res: DrawResponse = {
      ok: true,
      circle: result.circle,
      ...(pass ? { pass } : {}),
      givers,
      ...(track ? { track } : {}),
      ...(body.blind === false ? { pairs: result.pairs } : {}),
    };
    return Response.json(res, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // Paid, but the links couldn't be made: give the payment back so the same reference works again.
    if (unlock) await unlock.release().catch(() => {});
    console.error("[draw] seal_failed");
    return fail("server_error", 500, reference ? { reference } : {});
  }
}
