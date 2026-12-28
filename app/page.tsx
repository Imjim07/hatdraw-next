import HeroBand from "@/components/HeroBand";
import SpecularButton from "@/components/SpecularButton";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
import UseCases from "@/components/UseCases";
import HowItWorks from "@/components/HowItWorks";
import HeroHandover from "@/components/motion/HeroHandover";
// Old features section, replaced by "What <brand> offers" (Offers) in its place.
// import Features from "@/components/Features";
import { landing, HERO_CTA } from "@/lib/copy/landing";
import { HERO_SUBLINE } from "@/lib/copy/features";
import { Headline } from "@/components/GradientText";


export default function Home() {
  return (
    <>
    {/* Outside the smooth-scroll wrapper so it stays fixed on screen while the page scrolls */}
    <SiteHeader />
    <SmoothScroll>
    <main className="home">
      {/* The hero holds still while the content slides up over it as one card
          (components/motion/HeroHandover.tsx). The hero itself is unchanged. */}
      <HeroHandover hero={
        <HeroBand>
            <div className="hero-copy">
              <p className="ws-eyebrow">{landing.winter.eyebrow}</p>
              <h1>{landing.hero.headline[0]} <em><Headline>{landing.hero.headline[1]}</Headline></em></h1>
              {/* The subline names the live draws (FEATURES, lib/copy/features.ts). Secret Santa only
                  1 Nov–25 Dec: <html data-santa-season> (set before paint) picks the version. */}
              {HERO_SUBLINE.inSeason === HERO_SUBLINE.outOfSeason ? <p className="lede">{HERO_SUBLINE.outOfSeason}</p> : (<>
                <p className="lede hero-sub-season">{HERO_SUBLINE.inSeason}</p>
                <p className="lede hero-sub-off">{HERO_SUBLINE.outOfSeason}</p>
              </>)}
              <div className="hero-cta">
                <SpecularButton href={HERO_CTA.href} className="btn btn-primary">{HERO_CTA.label} <span aria-hidden="true">→</span></SpecularButton>
              </div>
            </div>
        </HeroBand>
      }>
        <HowItWorks />

        {/* "What <brand> offers" is its own page now (/offers). */}

        {/* "Who it's for": photo panels, the last section before the footer */}
        <UseCases />

        {/* Old features section, kept for reference:
        <Features />
        */}
      </HeroHandover>

      {/* Pricing is its own page now (/pricing). The footer slides up over "Who it's for". */}
      <SiteFooter under="#who-its-for" drop />
    </main>
    </SmoothScroll>
    </>
  );
}
