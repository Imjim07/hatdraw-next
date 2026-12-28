import { paymentsReady } from "@/lib/paystack";
import { REFERENCE } from "@/lib/payments";
import { spendPassGiveaway, unlockGiveaway, type Unlock } from "@/lib/paywall";
import { GIVEAWAY_MAX, giveawayTierFor } from "@/lib/pricing";
import { createGiveaway, parseNewDraw } from "@/lib/giveaway/server";
import { giveawayStore } from "@/lib/giveaway/store";

// Starts a giveaway draw. The browser sends only the list's fingerprint (SHA-256) and size,
// never the entries: { listHash, entryCount, winners, backups, prize, platform,
// reference? | passCode? } → { id, seed, createdAt, drawNumberForList }. The browser then
// picks the winners from (its sorted list, this seed) and posts them once to
// /api/giveaway/[id]/winners. Lists above the free tier need a paid Paystack reference for
// their tier or a Year pass. Errors are short codes.
const json = (b: object, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400, extra: object = {}) => json({ ok: false, error, ...extra }, status);

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail("invalid_request"); }
  if (!body || typeof body !== "object") return fail("invalid_request");
  if (typeof body.entryCount === "number" && body.entryCount > GIVEAWAY_MAX) return fail("too_many");
  const d = parseNewDraw(body, GIVEAWAY_MAX);
  if (!d) return fail("invalid_request");
  if (!(await giveawayStore())) return fail("giveaways_unavailable", 503);

  const tier = giveawayTierFor(d.entryCount)!;
  let unlock: Unlock | null = null;
  const passCode = typeof body.passCode === "string" ? body.passCode.slice(0, 40) : "";
  const reference = typeof body.reference === "string" ? body.reference.trim().slice(0, 40) : "";
  if (tier.price > 0) {
    if (!paymentsReady()) return fail("payments_unavailable", 503);
    if (passCode) {
      // Checked and spent below, after the draw is recorded.
    } else if (!reference) return fail("payment_required", 402, { price: tier.price, maxEntries: tier.maxEntries });
    else if (!REFERENCE.test(reference)) return fail("payment_not_verified", 402, { reference });
    else {
      try {
        const u = await unlockGiveaway(reference, d.entryCount);
        if (!u.ok) return fail(u.code === "payment_used" ? "payment_already_used" : u.code === "payment_too_small" ? "payment_too_small" : "payment_not_verified", u.code === "payment_used" ? 409 : 402, { reference });
        unlock = u;
      } catch {
        console.error("[giveaway] payment_check_failed");
        return fail("server_error", 500, { reference });
      }
    }
  }

  // Use up the payment (atomic: one reference, one draw) or one draw of the pass, then record.
  if (unlock && !(await unlock.claim())) return fail("payment_already_used", 409, { reference });
  if (passCode) {
    const r = await spendPassGiveaway(passCode);
    if (!r.ok) return fail("pass_invalid", 403);
  }
  try {
    const made = await createGiveaway(d);
    if (!made) throw new Error("no store");
    return json({ ok: true, ...made });
  } catch {
    if (unlock) await unlock.release().catch(() => {});
    console.error("[giveaway] create_failed");
    return fail("server_error", 500, reference ? { reference } : {});
  }
}
