import type { CSSProperties } from "react";
import { landing } from "@/lib/copy/landing";
import { Headline } from "@/components/GradientText";

// "How it works": centred heading, three centred cards, each led by its step's icon.
// Plain CSS (no Tailwind, card or icon library).
// Words follow the Secret Santa column of the deck's "How it works" (the ajo column is in
// copy.landing.how.ajo, for when the section follows a mode toggle).
// Icons8 icons (credited in the footer), tinted with the text colour so they follow the theme.
// They stand still and fill their space: no grid behind them, no scroll animation.
const icon = (name: string) => <i className="tint-ico how-ico" style={{ "--ico": `url(/icons/${name}.png)` } as CSSProperties} />;
const MARKS = [icon("how-step1"), icon("how-step2"), icon("how-step3")];
const H = landing.how;
const STEPS = H.santa.map((s, i) => ({ ...s, mark: MARKS[i] }));

export default function HowItWorks() {
  return (
    <section className="band how" id="how"><div className="wrap">
      <div className="how-head">
        <div className="eyebrow">{H.eyebrow}</div>
        <h2><Headline>{H.heading}</Headline></h2>
        <p className="sub">{H.subline}</p>
      </div>
      <ol className="how-steps">
        {STEPS.map((s, i) => (
          <li key={s.title} className="how-card">
            <div className="how-deco" aria-hidden="true">{s.mark}</div>
            <div className="how-num">{H.step(i + 1)}</div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </div></section>
  );
}
