import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LoaderOne from "@/components/ui/loader-one";
import { getGiveaway } from "@/lib/giveaway/server";
import { giveaway as G } from "@/lib/copy/giveaway";
import { BRAND } from "@/lib/config";
import GiveawayResult from "./GiveawayResult";

// A giveaway's public result: prize, winners and backups, how many times the same list has
// been drawn, the proof (fingerprint and seed) and "Check this draw". Never indexed. Params and
// the record are runtime data (Cache Components), so they're read under Suspense.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const g = await getGiveaway(id).catch(() => null);
  const title = `${G.result.title(g?.prize ?? null)} · ${BRAND.name}`;
  return {
    title,
    robots: { index: false, follow: false },
    openGraph: g ? { title, description: G.result.drawnTimes(g.drawsForList), images: [{ url: `/g/${id}/share.png`, width: 1080, height: 1350 }] } : undefined,
  };
}

/** "28 Dec 2026, 1:36pm" in Lagos. */
const lagosTime = (iso: string) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).replace(/\s/g, "").toLowerCase();
  return `${day}, ${time}`;
};

async function Result({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await getGiveaway(id);
  if (!g) notFound();
  return <GiveawayResult g={g} when={lagosTime(g.createdAt)} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="wrap ob" data-mode="give"><main className="app"><div className="loading-screen" style={{ minHeight: "50vh" }}><LoaderOne label={G.result.loading} /></div></main></div>}>
      <Result params={params} />
    </Suspense>
  );
}
