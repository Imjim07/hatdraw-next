import { landing } from "@/lib/copy/landing";

// The "How it works" rows on the home page (components/home/HowItWorksRow.tsx). The words
// are in lib/copy/landing.ts. Videos go in public/how-it-works/ (see the README there);
// until a row has one, it shows a patterned panel instead.
export type HowItWorksRow = {
  id: "santa" | "ajo" | "gifts";
  eyebrow: string;
  title: string;
  body: string;
  link: { label: string; href: string };
  video?: { src: string; webm?: string; poster: string };
  reverse: boolean;
};

const R = landing.how.rows;
const HREF = { santa: "/draw", ajo: "/ajo", gifts: "/gifts" } as const;

export const HOW_IT_WORKS_ROWS: HowItWorksRow[] = (["santa", "ajo", "gifts"] as const).map((id, i) => ({
  id,
  eyebrow: R[id].eyebrow,
  title: R[id].title,
  body: R[id].body,
  link: { label: R[id].link, href: HREF[id] },
  // e.g. video: { src: `/how-it-works/${id}.mp4`, webm: `/how-it-works/${id}.webm`, poster: `/how-it-works/${id}-poster.jpg` },
  reverse: i % 2 === 1,
}));
