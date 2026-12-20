import Link from "next/link";
import Logo from "@/components/Logo";
import HeroBand from "@/components/HeroBand";
import SectionNav from "@/components/SectionNav";
import ThemeToggle from "@/components/ThemeToggle";
import SmoothScroll from "@/components/SmoothScroll";
import FooterStack from "@/components/FooterStack";
import SocialIcons from "@/components/SocialIcons";
import FloatingMenu from "@/components/ui/liquid-morph-floating-menu";
import PricingTable, { type Plan } from "@/components/PricingTable";
import Offers from "@/components/Offers";
import UseCases from "@/components/UseCases";
import HowItWorks from "@/components/HowItWorks";
// Old features section, replaced by "What <brand> offers" (Offers) in its place.
// import Features from "@/components/Features";
import SpecularButton from "@/components/SpecularButton";
import { Year } from "@/components/Countdown";
import { BRAND, CONTACT, PRICING, mailto } from "@/lib/config";
import { common } from "@/lib/copy/common";
import { landing } from "@/lib/copy/landing";
import { Headline } from "@/components/GradientText";
import ScrollReveal from "@/components/motion/ScrollReveal";
import FooterWordmark from "@/components/FooterWordmark";


// Prices from PRICING (lib/config.ts); the copy is from the deck's Pricing table.
const P = landing.pricing;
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

const M = common.menuItems;
const MENU = [
  { heading: M.how, href: "#how" },
  { heading: M.offers, href: "#features" },
  { heading: M.who, href: "#who-its-for" },
  { heading: M.pricing, href: "#pricing" },
  { heading: M.ajo, href: "/ajo" },
  { heading: M.gifts, href: "/gifts" },
];
const F = common.footer;

export default function Home() {
  return (
    <>
    {/* Outside the smooth-scroll wrapper so it stays fixed on screen while the page scrolls */}
    <header className="site-head">
      <div className="wrap">
        <nav className="top">
          <Logo />
          <SectionNav />
          <span className="nav-end">
            <ThemeToggle />
            <SpecularButton href="/draw" className="btn btn-primary btn-sm nav-cta">{common.startDraw}</SpecularButton>
            <FloatingMenu items={MENU} cta={{ label: common.startDraw, href: "/draw" }} />
          </span>
        </nav>
      </div>
    </header>
    <SmoothScroll>
    <main className="home">
      <HeroBand>
          <div className="hero-copy">
            <p className="ws-eyebrow">{landing.winter.eyebrow}</p>
            <h1>{landing.hero.headline[0]} <em><Headline>{landing.hero.headline[1]}</Headline></em></h1>
            <p className="lede">{landing.hero.subline}</p>
            <div className="hero-cta">
              <SpecularButton href="/draw" className="btn btn-primary">{landing.hero.santa.button} →</SpecularButton>
              <SpecularButton className="btn btn-ghost" href="/ajo">{landing.hero.ajo.button}</SpecularButton>
            </div>
          </div>
      </HeroBand>

      <HowItWorks />

      {/* "What <brand> offers" now sits where the features section was (it carries id="features"). */}
      <Offers />

      {/* "Who it's for": photo panels, between what we offer and pricing */}
      <UseCases />

      {/* Old features section, kept for reference:
      <Features />
      */}

      <section className="band stack-under" id="pricing"><div className="wrap">
        <ScrollReveal kind="head" className="pr-head">
        <div className="eyebrow">{P.eyebrow}</div>
        {/* one sentence per line, each balanced on its own (so no word is left alone on a line) */}
        <h2>{P.heading.split(/(?<=\.) /).map((line, i) => <span key={line} className="h-line">{i > 0 && " "}<Headline>{line}</Headline></span>)}</h2>
        <p className="sub">{P.subline}</p>
        </ScrollReveal>
        <ScrollReveal kind="block"><PricingTable plans={PLANS} /></ScrollReveal>
      </div></section>

      {/* One sheet that slides up over the pricing section on the last scroll (FooterStack) */}
      <FooterStack under="#pricing">
        <div className="wrap">
          <div className="sf-top">
            <div className="sf-intro">
              <p className="sf-tag">{F.tag}</p>
              <SocialIcons name={BRAND.name} />
            </div>
            <nav className="sf-col" aria-label={F.products}>
              <h3>{F.products}</h3>
              <Link href="/draw">{F.links.santa}</Link>
              <Link href="/ajo">{F.links.ajo}</Link>
              <Link href="/gifts">{F.links.gifts}</Link>
              <Link href="/vendors">{F.links.vendors}</Link>
            </nav>
            <nav className="sf-col" aria-label={BRAND.name}>
              <h3>{BRAND.name}</h3>
              <a href="#how">{M.how}</a>
              <a href="#features">{M.offers}</a>
              <a href="#pricing">{M.pricing}</a>
              <Link href="/gifts/policy">{F.links.policy}</Link>
            </nav>
            <nav className="sf-col" aria-label={F.company}>
              <h3>{F.company}</h3>
              <a href={BRAND.byUrl}>{BRAND.by}</a>
              <a href={mailto(CONTACT.info, common.mail.enquiry)}>{F.contact}</a>
              <a href={mailto(CONTACT.support, common.mail.support)}>{F.help}</a>
              <Link href="/privacy">{F.links.privacy}</Link>
              <Link href="/terms">{F.links.terms}</Link>
            </nav>
          </div>
          {/* the wordmark with Yoruba tone marks (kádàrá, destiny), faded into the rule below it:
              the striped images, or the adire-filled text until they load */}
          <FooterWordmark />
          <div className="sf-bottom">
            <span>© <Year /> {F.line}</span>
            <span>{F.credit}</span>
            <span>{F.weather} <a href="https://www.met.no/en">MET Norway</a> (CC BY 4.0)</span>
            <span>{F.icons} <a href="https://icons8.com">Icons8</a></span>
          </div>
        </div>
      </FooterStack>
    </main>
    </SmoothScroll>
    </>
  );
}
