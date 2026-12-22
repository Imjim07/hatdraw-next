import Link from "next/link";
import Stepper from "./Stepper";

// The top of a setup wizard (/draw for Secret Santa, /ajo for the ajo payout order): a way back to
// Start a draw, which draw this page sets up (the page's h1), one line on it, and the stepper.
// Phones and tablets show it above the form, the stepper across; from 1100px it is a column on
// the left that stays in view, the stepper down it, and the form sits on the right
// (.wiz-side in app/globals.css), so the eye starts on where you are and runs down the form.
export default function WizardSide({ title, line, back, steps, current }: {
  title: string; line: string; back: string; steps: string[]; current: number;
}) {
  return (
    <aside className="wiz-side">
      <Link href="/offers" className="wiz-back"><span aria-hidden="true">←</span> {back}</Link>
      <h1 className="wiz-title">{title}</h1>
      <p className="wiz-line">{line}</p>
      <Stepper steps={steps} current={current} />
    </aside>
  );
}
