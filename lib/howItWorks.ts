import { landing } from "@/lib/copy/landing";

// The "How it works" rows on the home page (components/home/HowItWorksRow.tsx). The words
// are in lib/copy/landing.ts. Videos go in public/how-it-works/ (see the README there);
// until a row has one, it shows an Unsplash photo (9:16, public/how-it-works/) instead.
export type HowItWorksRow = {
  id: "santa" | "ajo" | "gifts" | "giveaway";
  eyebrow: string;
  title: string;
  body: string;
  link: { label: string; href: string };
  video?: { src: string; webm?: string; poster: string };
  /** The photo in the video slot until the video is added (public/how-it-works/CREDITS.md). */
  photo: string;
  reverse: boolean;
};

const R = landing.how.rows;
// The giveaway picker isn't built yet: its button opens its card on /offers ("Coming soon").
const HREF = { santa: "/draw", ajo: "/ajo", gifts: "/gifts", giveaway: "/offers#giveaway" } as const;

export const HOW_IT_WORKS_ROWS: HowItWorksRow[] = (["santa", "ajo", "gifts", "giveaway"] as const).map((id, i) => ({
  id,
  eyebrow: R[id].eyebrow,
  title: R[id].title,
  body: R[id].body,
  link: { label: R[id].link, href: HREF[id] },
  photo: `/how-it-works/${id}.jpg`,
  // e.g. video: { src: `/how-it-works/${id}.mp4`, webm: `/how-it-works/${id}.webm`, poster: `/how-it-works/${id}-poster.jpg` },
  reverse: i % 2 === 1,
}));
