import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getGiveaway } from "@/lib/giveaway/server";
import { giveaway as G } from "@/lib/copy/giveaway";
import { BRAND } from "@/lib/config";
import { COLORS } from "@/lib/brand";

// The share image for a giveaway result: 1080 × 1350 (4:5, for an Instagram post or story and
// WhatsApp). The prize, the winner handle(s), the date, the brand mark and the page's address.
// No emoji: they would be fetched from a CDN at render time.
const W = 1080, H = 1350;
const YELLOW = "#FFD60A";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await getGiveaway(id).catch(() => null);
  if (!g || !g.winners) return new Response("Not found", { status: 404 });

  // Read from disk and inlined (as the Next.js docs do): Satori won't fetch from private addresses.
  const mark = `data:image/png;base64,${await readFile(join(process.cwd(), "public/kadara-mark.png"), "base64")}`;
  const date = new Date(g.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
  const shown = g.winners.slice(0, 6);
  const size = shown.length === 1 ? 96 : shown.length <= 3 ? 72 : 52;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: COLORS.ink, color: COLORS.cloud, padding: 88, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain img */}
          <img src={mark} width={72} height={72} alt="" />
          <div style={{ fontSize: 40, fontWeight: 700 }}>{BRAND.name}</div>
        </div>
        <div style={{ display: "flex", marginTop: 110, alignSelf: "flex-start", background: YELLOW, color: COLORS.ink, fontSize: 40, fontWeight: 700, padding: "14px 30px", borderRadius: 999 }}>
          {g.winners.length === 1 ? G.image.headline : G.image.headlineMany}
        </div>
        {g.prize && <div style={{ display: "flex", marginTop: 48, fontSize: 64, fontWeight: 700, lineHeight: 1.1, color: COLORS.cloud }}>{g.prize}</div>}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56, gap: 18 }}>
          {shown.map((w) => <div key={w} style={{ display: "flex", fontSize: size, fontWeight: 700, color: YELLOW, lineHeight: 1.1 }}>{w}</div>)}
          {g.winners.length > shown.length && <div style={{ display: "flex", fontSize: 40, color: COLORS.mist }}>+{g.winners.length - shown.length}</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 14, fontSize: 34, color: COLORS.mist }}>
          <div style={{ display: "flex" }}>{date} · {G.image.entries(g.entryCount)}</div>
          <div style={{ display: "flex", fontSize: 30 }}>{G.image.check(`${BRAND.domain}/g/${g.id}`)}</div>
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "Cache-Control": "public, max-age=300" } },
  );
}
