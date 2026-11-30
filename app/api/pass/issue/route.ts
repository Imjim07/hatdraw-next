import { issuePass } from "@/lib/paywall";

// After paying for a Year pass: { reference } → the code, shown once. Only its hash is kept.
// Errors: invalid_request, payment_not_verified (402), already_issued (409), payments_unavailable, server_error.
const json = (b: object, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  let reference = "";
  try { reference = String((await req.json())?.reference ?? "").slice(0, 40); } catch { return json({ ok: false, error: "invalid_request" }, 400); }
  try {
    const r = await issuePass(reference);
    if (!r.ok) return json({ ok: false, error: r.code === "already_issued" ? "already_issued" : r.code === "payments_off" ? "payments_unavailable" : "payment_not_verified" }, r.code === "payments_off" ? 503 : r.status);
    return json({ ok: true, code: r.code, expiresAt: r.expiresAt, drawsLeft: r.drawsLeft });
  } catch {
    console.error("[pass] issue_failed");
    return json({ ok: false, error: "server_error" }, 500);
  }
}
