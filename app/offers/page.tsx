import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
// import Offers from "@/components/Offers"; // the offer cards, hidden for now (see below)
import StartDraw from "@/components/StartDraw";
import WinterSnow from "@/components/WinterSnow";
import { landing } from "@/lib/copy/landing";

// "What we offer", where the hero's Start a draw button goes: Start a draw first (the first step
// of setup, in the wizards' format), then the offer cards, with the landing page's navbar and
// footer; the footer slides up over the cards. main.home gives
// it the landing page's spacing and, over Christmas, its night; WinterSnow adds the snow.
export const metadata: Metadata = { title: landing.offersMeta, description: landing.offers.subline };

export default function OffersPage() {
  return (
    <>
    <SiteHeader current="/offers" />
    <SmoothScroll>
    <main className="home offers-page">
      <StartDraw />
      {/* "What <brand> offers" (the four offer cards) is hidden for now so the page is just the
          onboarding step. Put it back by restoring this line and the import above, and give the
          footer under="#features" again. */}
      {/* <Offers page /> */}
      <SiteFooter under="#start" />
    </main>
    </SmoothScroll>
    <WinterSnow />
    </>
  );
}
