import { landing } from "@/lib/copy/landing";
import { HOW_IT_WORKS_ROWS } from "@/lib/howItWorks";
import HowItWorksRow from "@/components/home/HowItWorksRow";

// "How it works": four rows, one per product (Secret Santa, ajo, Gift Finder, giveaway picker),
// each with a big title, one paragraph and a glass button beside a 9:16 video slot. No icons. The rows animate on
// scroll (components/home/HowItWorksRow.tsx); the data is in lib/howItWorks.ts.
// No heading on top: the rows start straight away. The section keeps its name for screen
// readers (aria-label) and its id for the navbar's "How it works" link.
const H = landing.how;

export default function HowItWorks() {
  return (
    <section className="band how" id="how" aria-label={H.eyebrow}><div className="wrap">
      <ol className="hw-rows">
        {HOW_IT_WORKS_ROWS.map((row) => <HowItWorksRow key={row.id} row={row} />)}
      </ol>
    </div></section>
  );
}
