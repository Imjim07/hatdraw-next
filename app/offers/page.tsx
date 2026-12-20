import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
import Offers from "@/components/Offers";
import WinterSnow from "@/components/WinterSnow";
import { landing } from "@/lib/copy/landing";

// "What we offer", on its own page (it used to be a landing page section), with the
// landing page's navbar and footer; the footer slides up over the cards. main.home gives
// it the landing page's spacing and, over Christmas, its night; WinterSnow adds the snow.
export const metadata: Metadata = { title: landing.offersMeta, description: landing.offers.subline };

export default function OffersPage() {
  return (
    <>
    <SiteHeader current="/offers" />
    <SmoothScroll>
    <main className="home offers-page">
      <Offers page />
      <SiteFooter under="#features" />
    </main>
    </SmoothScroll>
    <WinterSnow />
    </>
  );
}
