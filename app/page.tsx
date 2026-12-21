import HeroBand from "@/components/HeroBand";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SmoothScroll from "@/components/SmoothScroll";
import SpecularButton from "@/components/SpecularButton";
import UseCases from "@/components/UseCases";
import HowItWorks from "@/components/HowItWorks";
import HeroHandover from "@/components/motion/HeroHandover";
// Old features section, replaced by "What <brand> offers" (Offers) in its place.
// import Features from "@/components/Features";
import { landing } from "@/lib/copy/landing";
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
              <p className="lede">{landing.hero.subline}</p>
              <div className="hero-cta">
                <SpecularButton href="/draw" className="btn btn-primary">{landing.hero.santa.button} →</SpecularButton>
                <SpecularButton className="btn btn-ghost" href="/ajo">{landing.hero.ajo.button}</SpecularButton>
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
