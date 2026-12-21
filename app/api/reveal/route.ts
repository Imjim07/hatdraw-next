import { after } from "next/server";
import { unseal } from "@/lib/seal";
import { recordOpened } from "@/lib/tracking";
import type { RevealMatch, RevealPayload } from "@/lib/types";
import { reveal } from "@/lib/copy/reveal";

// POST (not GET) so the token never lands in server/CDN access logs.
// A link from a tracked draw also carries its draw's id and its position in the organiser's
// list. Its first real opening is recorded for the organiser's dashboard (after the response,
// so the reveal never waits for it), and the two are never sent back. The organiser's own
// preview ({ preview: true }) records nothing.
export async function POST(req: Request) {
  let token = "", preview = false;
  try {
    const b = await req.json();
    token = String(b?.token ?? "");
    preview = b?.preview === true;
  } catch {}
  const sealed = token ? unseal<RevealPayload>(token) : null;
  if (!sealed || sealed.v !== 1) {
    return Response.json({ ok: false, error: reveal.broken }, { status: 400 });
  }
  const { d, i, ...match } = sealed;
  const tracked = typeof d === "string" && typeof i === "number";
  if (tracked && !preview) after(() => recordOpened(d, i));
  return Response.json(
    { ok: true, data: match satisfies RevealMatch, ...(tracked ? { track: true } : {}) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
