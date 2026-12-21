import { unseal } from "@/lib/seal";
import { recordReady } from "@/lib/tracking";
import type { RevealPayload } from "@/lib/types";

// "I've got my gift", from the reveal page. The token proves which link it is; what's
// recorded is only that link's position in the organiser's list and the time, so the
// organiser sees that this person is ready, never who they're gifting.
// POST, so the token never lands in access logs. Errors are short codes.
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  let token = "";
  try { token = String((await req.json())?.token ?? ""); } catch {}
  const sealed = token ? unseal<RevealPayload>(token) : null;
  if (!sealed || sealed.v !== 1 || typeof sealed.d !== "string" || typeof sealed.i !== "number") {
    return json({ ok: false, error: "not_tracked" }, 400);
  }
  return (await recordReady(sealed.d, sealed.i)) ? json({ ok: true }) : json({ ok: false, error: "not_saved" }, 503);
}
