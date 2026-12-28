// Every user-facing string, grouped by page. The wording comes from docs/copy-deck.md
// (exported from the copy deck doc in Claude Docs); where the deck has no line
// for a moment, the line follows its voice and "Use / Avoid" table.
//
// Components import the group they need from its own module, `import { santa } from
// "@/lib/copy/santa"`, never from this index: importing the index pulls every page's words
// into every page (the bundler can't drop them). Each group
// lives in its own module under lib/copy/, so a page only ships its own words (the reveal
// page /r has a tight JavaScript budget). Placeholders such as [Name] or [amount] are
// small functions: copy.ajo.turnLine({ turn, name, amount, date }).
import { common } from "./copy/common";
import { landing, HERO_CHAT, HERO_CHAT_SECRET_SANTA, HERO_CTA, HERO_IMAGE, INTENTS, LIVE_INTENTS, START_DRAW, type HeroChatMessage, type Intent } from "./copy/landing";
// Which draws are live (the flags), and the hero subline built from them: defined in
// lib/copy/features.ts, so the hero and the picker load only that small module.
import { FEATURES, HERO_SUBLINE } from "./copy/features";
import { santa } from "./copy/santa";
import { reveal } from "./copy/reveal";
import { revealScreen } from "./copy/revealScreen";
import { ideas } from "./copy/ideas";
import { ajo } from "./copy/ajo";
import { gifts } from "./copy/gifts";
import { legal } from "./copy/legal";
import { dashboard } from "./copy/dashboard";
import { giveaway } from "./copy/giveaway";
import { screenshots } from "./copy/screenshots";

export { common, landing, santa, reveal, revealScreen, ideas, ajo, gifts, legal, dashboard, giveaway, screenshots };
// The landing hero's group chat and the photo behind it (defined in lib/copy/landing.ts; the
// hero imports them from there).
export { HERO_CHAT, HERO_CHAT_SECRET_SANTA, HERO_CTA, HERO_IMAGE, INTENTS, LIVE_INTENTS, START_DRAW, type HeroChatMessage, type Intent };
export { FEATURES, HERO_SUBLINE };
export const copy = { common, landing, santa, reveal, revealScreen, ideas, ajo, gifts, legal, dashboard, giveaway, screenshots };
