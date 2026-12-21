import { readBoard } from "@/lib/tracking";

// The organiser dashboard's data: { people, createdAt, statuses: [{ i, openedAt, giftReadyAt }] }.
// Positions and times only: no names, matches, tokens or links (the names are on the
// organiser's device). The key comes in a header, never in the URL. A wrong id or key
// gets the same 404.
const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request, ctx: RouteContext<"/api/dashboard/[drawId]">) {
  const { drawId } = await ctx.params;
  try {
    const board = await readBoard(drawId, req.headers.get("x-organiser-key") ?? "");
    return board ? json({ ok: true, ...board }) : json({ ok: false, error: "not_found" }, 404);
  } catch {
    console.error("[dashboard] read_failed");
    return json({ ok: false, error: "server_error" }, 500);
  }
}
