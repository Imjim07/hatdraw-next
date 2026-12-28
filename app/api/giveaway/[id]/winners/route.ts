import { setGiveawayWinners } from "@/lib/giveaway/server";

// Records a giveaway's winners and backups, once. { winners: string[], backups: string[] }.
// A second call for the same draw is refused (409 already_set), so a result can't be
// swapped after it's published. The server can't check the picks (it never has the list);
// anyone with the list can, on the result page.
const json = (b: object, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: { winners?: unknown; backups?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, error: "invalid_request" }, 400); }
  try {
    const r = await setGiveawayWinners(id, body?.winners, body?.backups);
    if (r === "ok") return json({ ok: true });
    return json({ ok: false, error: r }, r === "not_found" ? 404 : r === "already_set" ? 409 : 400);
  } catch {
    console.error("[giveaway] winners_failed");
    return json({ ok: false, error: "server_error" }, 500);
  }
}
