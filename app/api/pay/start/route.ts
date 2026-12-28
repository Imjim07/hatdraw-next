import { paymentsReady } from "@/lib/paystack";
import { startGiveawayPayment, startPayment } from "@/lib/paywall";

// Starts a payment. The server picks the tier and the amount from PRICING and makes the
// reference; the browser only passes how many people are in the circle (or that it wants a
// Year pass). Stored: reference, kind, tier, max people, amount, status. No email, no name.
// { kind: "draw", peopleCount, upgradeFrom? } | { kind: "pass" } | { kind: "giveaway", entryCount }
//   → { reference, amountKobo, publicKey, tier }
// Errors are short codes: payments_unavailable (503), invalid_request, too_many, free (400),
// payment_not_verified (402), server_error (500).
const json = (b: object, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!paymentsReady()) return json({ ok: false, error: "payments_unavailable" }, 503);
  let body: { kind?: unknown; peopleCount?: unknown; upgradeFrom?: unknown; entryCount?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "invalid_request" }, 400); }
  if (body.kind === "giveaway") {
    try {
      const r = await startGiveawayPayment(Number(body.entryCount));
      if (!r.ok) return json({ ok: false, error: r.code === "payments_off" ? "payments_unavailable" : r.code }, r.code === "payments_off" ? 503 : r.status);
      return json({ ok: true, reference: r.reference, amountKobo: r.amountKobo, publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY, kind: "giveaway", tier: { id: r.tier.id, maxEntries: r.tier.maxEntries } });
    } catch {
      console.error("[pay] start_failed");
      return json({ ok: false, error: "server_error" }, 500);
    }
  }
  const kind = body.kind === "pass" ? "pass" : "draw";
  try {
    const r = await startPayment({ kind, peopleCount: Number(body.peopleCount), upgradeFrom: typeof body.upgradeFrom === "string" ? body.upgradeFrom.slice(0, 40) : undefined });
    if (!r.ok) {
      const error = r.code === "payments_off" ? "payments_unavailable" : r.code === "too_many" || r.code === "free" ? r.code : "payment_not_verified";
      return json({ ok: false, error }, r.code === "payments_off" ? 503 : r.status);
    }
    return json({ ok: true, reference: r.reference, amountKobo: r.amountKobo, publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY, kind: r.kind, tier: r.tier ? { id: r.tier.id, label: r.tier.label } : null });
  } catch {
    console.error("[pay] start_failed");
    return json({ ok: false, error: "server_error" }, 500);
  }
}
