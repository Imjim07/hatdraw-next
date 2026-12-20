import { landing } from "@/lib/copy/landing";
import { Headline } from "@/components/GradientText";
import { HOW_IT_WORKS_ROWS } from "@/lib/howItWorks";
import HowItWorksRow from "@/components/home/HowItWorksRow";
import ScrollReveal from "@/components/motion/ScrollReveal";

// "How it works": four rows, one per product (Secret Santa, ajo, Gift Finder, giveaway picker),
// each with a big title, one paragraph and a glass button beside a 9:16 video slot. No icons. The rows animate on
// scroll (components/home/HowItWorksRow.tsx); the data is in lib/howItWorks.ts.
const H = landing.how;

export default function HowItWorks() {
  return (
    <section className="band how" id="how"><div className="wrap">
      <ScrollReveal kind="head" className="how-head">
        <div className="eyebrow">{H.eyebrow}</div>
        <h2><Headline>{H.heading}</Headline></h2>
      </ScrollReveal>
      <ol className="hw-rows">
        {HOW_IT_WORKS_ROWS.map((row) => <HowItWorksRow key={row.id} row={row} />)}
      </ol>
    </div></section>
  );
}
