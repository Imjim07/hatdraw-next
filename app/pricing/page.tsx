import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
import PricingTable, { type Plan } from "@/components/PricingTable";
import ScrollReveal from "@/components/motion/ScrollReveal";
import WinterSnow from "@/components/WinterSnow";
import { Headline } from "@/components/GradientText";
import { CONTACT, PRICING, mailto } from "@/lib/config";
import { landing } from "@/lib/copy/landing";

// Pricing, on its own page (it used to be the landing page's last section), with the
// landing page's navbar and footer. The footer slides up over the pricing section, as it
// did on the landing page. main.home gives it the landing page's spacing and, over
// Christmas, its night background; WinterSnow adds the snowfall.
const P = landing.pricing;
export const metadata: Metadata = { title: P.meta, description: P.subline };

// Prices from PRICING (lib/config.ts); the copy is from the deck's Pricing table.
const [MID] = PRICING.TIERS;
const PLANS: Plan[] = [
  {
    id: "small", name: P.small.name, who: P.small.who,
    price: { draw: 0, yearly: 0 }, unit: { draw: "", yearly: "" }, note: { draw: P.small.note, yearly: P.small.note },
    features: P.small.features, cta: { label: P.small.cta, href: "/draw" },
  },
  {
    // Per draw: the Mid circle price (the Big circle price is in the note). Yearly: the Year pass.
    id: "big", name: P.big.name, who: P.big.who, popular: true,
    price: { draw: MID.price, yearly: PRICING.YEAR_PASS.price },
    unit: { draw: P.big.unitPerDraw, yearly: P.perYear },
    note: { draw: P.big.notePerDraw, yearly: P.big.noteYearly },
    features: P.big.features, cta: { label: P.big.cta, href: "/draw" },
    extra: { label: P.big.talkToUs, href: mailto(CONTACT.sales, P.big.talkSubject) },
  },
  {
    id: "ajo", name: P.ajo.name, who: P.ajo.who,
    price: { draw: 0, yearly: 0 }, unit: { draw: "", yearly: "" }, note: { draw: P.ajo.note, yearly: P.ajo.note },
    features: P.ajo.features, cta: { label: P.ajo.cta, href: "/ajo" },
  },
];

export default function PricingPage() {
  return (
    <>
    <SiteHeader current="/pricing" />
    <SmoothScroll>
    <main className="home pricing-page">
      <section className="band stack-under" id="pricing"><div className="wrap">
        <ScrollReveal kind="head" className="pr-head">
        <div className="eyebrow">{P.eyebrow}</div>
        {/* one sentence per line, each balanced on its own (so no word is left alone on a line) */}
        <h1>{P.heading.split(/(?<=\.) /).map((line, i) => <span key={line} className="h-line">{i > 0 && " "}<Headline>{line}</Headline></span>)}</h1>
        <p className="sub">{P.subline}</p>
        </ScrollReveal>
        <ScrollReveal kind="block"><PricingTable plans={PLANS} /></ScrollReveal>
      </div></section>
      <SiteFooter under="#pricing" />
    </main>
    </SmoothScroll>
    <WinterSnow />
    </>
  );
}
