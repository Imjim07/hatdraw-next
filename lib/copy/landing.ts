import { BRAND, PRICING, naira } from "@/lib/config";
import { FEATURES, type Feature } from "./features";

const [MID, BIG] = PRICING.TIERS;

/** One message in the hero's group chat, kept minimal: just the words in a rounded bubble.
 *  "left" is someone else in the group (a light bubble); "right" is you, the organiser (a WhatsApp
 *  green bubble). A message from the same person as the one before it shares their avatar. */
export type HeroChatMessage = {
  id: string;
  from: string;
  /** One or two letters on the avatar. */
  initials: string;
  side: "left" | "right";
} & (
  | { kind?: "text"; text: string }
  /** A link preview for a draw. Drawn only: nothing in it can be clicked. */
  | { kind: "link-card"; card: { title: string; site: string } }
);

/** The hero's group chat (components/home/HeroChat.tsx). Change the story here, and update
 *  landing.chat.caption to match; the component reads whatever is in HERO_CHAT. Avatar colours go
 *  by first appearance. */
// Switch back to HERO_CHAT_SECRET_SANTA from 1 Nov (and its caption, landing.chat.captionSecretSanta).
export const HERO_CHAT: readonly HeroChatMessage[] = [
  { id: "1", from: "Tolu", initials: "T", side: "left", text: "who's collecting first this round?? 👀" },
  { id: "2", from: "Chidi", initials: "C", side: "left", text: "last time na the organiser cousin collect first o 😒" },
  { id: "3", from: "You", initials: "Y", side: "right", text: "I go run am 👇 make e fair" },
  { id: "4", from: "You", initials: "Y", side: "right", kind: "link-card",
    card: { title: "January Contribution 🔄", site: BRAND.domain } },
  { id: "5", from: "Amaka", initials: "A", side: "left", text: "I'm 4th. fair enough 😂" },
];

/** The Secret Santa story, as it ran in November and December 2026. */
export const HERO_CHAT_SECRET_SANTA: readonly HeroChatMessage[] = [
  { id: "1", from: "Tolu", initials: "T", side: "left", text: "who's organising secret santa this year??" },
  { id: "2", from: "Chidi", initials: "C", side: "left", text: "not me 😭 last year's own scatter" },
  { id: "3", from: "You", initials: "Y", side: "right", text: "I go run am 👇" },
  { id: "4", from: "You", initials: "Y", side: "right", kind: "link-card",
    card: { title: "Office Secret Santa 🎁", site: BRAND.domain } },
  { id: "5", from: "Amaka", initials: "A", side: "left", text: "wait… I got Femi 😂" },
];

/** The draws on the Start a draw page (/offers, components/StartDraw.tsx): the options in its
 *  dropdown, in this order (ajo first, Secret Santa last); picking one opens `href`. `card` is the
 *  matching offer card (landing.offers.cards). `feature` is its flag in FEATURES (./features):
 *  the picker shows LIVE_INTENTS, the ones whose flag is on (Find a gift has no flag: always). */
export const INTENTS = [
  {
    id: "ajo",
    feature: "contribution",
    label: "Draw contribution turns",
    /** shown under the label in the dropdown, faint and italic */
    note: "Ajo, esusu or office contribution: a fair payout order everyone can see.",
    hint: "A fair payout order your group can trust.",
    href: "/ajo",
    card: "ajo",
  },
  {
    id: "birthday",
    feature: "birthday",
    label: "Pair birthday buddies",
    hint: "Everyone gets a birthday buddy to celebrate, fairly drawn.",
    // the birthday buddy setup page isn't built yet: turn its flag on once it is
    href: "/birthday",
    card: null,
  },
  {
    id: "giveaway",
    feature: "giveaway",
    label: "Pick a giveaway winner",
    hint: "Paste the comments, pick fairly, and share proof nobody rigged it.",
    href: "/giveaway",
    card: "giveaway",
  },
  {
    id: "gifts",
    feature: null,
    label: "Find a gift",
    hint: "Gifts by budget from Lagos vendors, ordered on WhatsApp.",
    href: "/gifts",
    card: "gifts",
  },
  {
    id: "secret-santa",
    feature: "secretSanta",
    label: "Run a Secret Santa",
    hint: "Everyone gets a private link. Nobody sees who got who.",
    href: "/draw",
    card: "santa",
  },
] as const satisfies readonly ({ feature: Feature | null } & Record<string, unknown>)[];
export type Intent = (typeof INTENTS)[number];
/** The picker's options: the draws whose flag is on in FEATURES, in INTENTS' order. Secret Santa
 *  stays here all year while its flag is on (only the hero leaves it out of season). */
export const liveIntents = (features: Record<Feature, boolean>) => INTENTS.filter((i) => i.feature === null || features[i.feature]);
export const LIVE_INTENTS = liveIntents(FEATURES);

/** The hero's one button: it opens the Start a draw page. */
export const HERO_CTA = { label: "Start a draw", href: "/offers" };

/** The Start a draw page (/offers): the first step of setup, in the setup wizards' format (a top
 *  stepper over a card). Choosing a draw in the dropdown opens that draw's own setup page. */
export const START_DRAW = {
  heading: "Start a draw",
  lede: "Pick what you're sorting and we'll take you through the setup, one step at a time.",
  steps: ["Choose a draw", "Set it up", "Share it"],
  title: "What are we sorting today?",
  helper: "You can come back and start another one any time.",
  select: "Draw",
  placeholder: "Choose a draw",
  group: "Draws",
};

/** The photo behind the hero's chat: a portrait (3:4) wallpaper of blue ink cross-hatching, no people, from
 *  Unsplash (scripts/fetch-hero-image.mjs; credited in public/brand/CREDITS.md). */
export const HERO_IMAGE = {
  src: "/brand/hero-wallpaper.jpg",
  alt: "Blue ink cross-hatching drawn on paper",
};

// The landing page. Source: docs/copy-deck.md, "Landing page".
const SHEKERE = "ṣẹ̀kẹ̀rẹ̀";

export const landing = {
  meta: {
    title: `${BRAND.name}: fair draws for Secret Santa and ajo`,
    description: "Run your Secret Santa, settle your ajo payout order, or pick a giveaway winner. Everyone can see it was fair.",
  },
  hero: {
    eyebrow: `${BRAND.display} · destiny`,
    // The headline is split so the second half keeps its emphasis.
    headline: ["Fate", "decides."] as const,
    toggle: { santa: "Secret Santa", ajo: "Ajo payout order" },
    santa: {
      line: `Drop everyone's name in the ${SHEKERE}. Each person gets a private link to see who they're gifting.`,
      button: "Start a Secret Santa",
      smallPrint: [`Free up to ${PRICING.FREE_MAX} people`, "No sign-up"],
    },
    ajo: {
      line: "Draw your group's payout order once, in front of everyone, and share one schedule to WhatsApp.",
      button: "Draw an ajo order",
      smallPrint: ["Free", `${BRAND.name} never holds your money`],
    },
  },
  countdown: {
    coming: "Christmas is coming",
    days: (d: number) => `${d} days to Christmas`,
    tomorrow: "Christmas is tomorrow!",
    today: "It's Christmas! 🎄",
    after: "Planning next Christmas already?",
  },
  offers: {
    eyebrow: `What ${BRAND.name} offers`,
    heading: "One fair draw, many uses.",
    subline: "Built for two Nigerian traditions, and ready for any event that needs a fair pick.",
    soon: "Coming soon",
    cards: {
      santa: {
        title: "Secret Santa",
        line: "Everyone gets a private link and beats the adire to see who they're gifting.",
        points: ["Private links", "Keep couples apart", "Pass-the-phone mode"],
        link: "Start a Secret Santa",
      },
      ajo: {
        title: "Ajo payout order",
        line: "Draw the order once, in front of everyone.",
        points: ["Locked or live draw", "Reminders before each turn", "Swaps both members agree to"],
        link: "Draw an ajo order",
      },
      gifts: {
        title: "Gift Finder",
        line: "Gifts from trusted Nigerian vendors, by budget.",
        points: ["Browse by budget", "Order on WhatsApp", "Vendors deliver"],
        link: "Find a gift",
      },
      giveaway: {
        title: "Giveaway picker",
        line: "For vendors: pick winners fairly, with a link your followers can check.",
        points: ["Paste comments or upload a list", "Duplicates and staff left out", "A result anyone can check"] as string[],
        link: "Pick a giveaway winner",
      },
    },
  },
  /** The Christmas hero (1–26 Dec): the night sky with falling snow, and this line over the headline. */
  winter: {
    eyebrow: "Season's greetings",
  },
  /** The hero's group chat (components/home/HeroChat.tsx); the story itself is HERO_CHAT below. */
  chat: {
    /** Read by screen readers in place of the bubbles, which are hidden from them. Describe the story. */
    caption: `Example group chat: friends asking who collects first in their contribution group, and one person sharing a ${BRAND.name} link to draw the order fairly.`,
    /** The caption for HERO_CHAT_SECRET_SANTA. */
    captionSecretSanta: `Example group chat: friends asking who will organise Secret Santa, and one person sharing a ${BRAND.name} link.`,
    story: HERO_CHAT,
    image: HERO_IMAGE,
  },
  /** "How it works": one row per product, each with a 9:16 video beside it (lib/howItWorks.ts). */
  how: {
    /** The section's name for screen readers (no heading is shown). */
    eyebrow: "How it works",
    video: (what: string) => `Video: how ${what} works`,
    play: "Play",
    rows: {
      santa: {
        eyebrow: "Secret Santa",
        title: "Secret Santa, sorted.",
        body: `Add everyone's names, or paste your WhatsApp list, and shake the ${SHEKERE}. Nobody draws themselves, and couples can be kept apart. Each person gets a private link and taps their cloth three times to beat off the starch and see who they're gifting. Even the organiser can't see the list, so they can play too.`,
        link: "Start a Secret Santa",
      },
      ajo: {
        eyebrow: "Ajo payout order",
        title: "A fair order for your ajo.",
        body: `Add your members, the amount, how often you contribute and the start date. Draw the order once, right away or live while the whole group watches, then share one schedule to the group chat. Everyone gets a reminder before each turn. ${BRAND.name} never holds or moves your money.`,
        link: "Draw an ajo order",
      },
      gifts: {
        eyebrow: "Gift Finder",
        title: "Know who you're gifting?",
        body: "Browse gifts from Nigerian vendors by budget and by who they're for. When you find the one, you order straight from the vendor on WhatsApp, and they handle payment and delivery.",
        link: "Browse gifts",
      },
      giveaway: {
        eyebrow: "Giveaway picker",
        title: "A winner everyone can check.",
        body: "For vendors and creators running a giveaway: paste the comments, pick the winners fairly, and share a result page your followers can check against the entry list.",
        link: "Pick a giveaway winner",
      },
    },
  },
  giftTeaser: {
    heading: "Know who you're gifting? Find them something good.",
    line: "Gifts from Nigerian vendors, sorted by budget. You order straight from the vendor on WhatsApp.",
    button: "Browse gifts",
  },
  /** Source: docs/copy-deck.md, "4a. Who it's for" (draft, awaiting approval). Never: raffle,
   *  lottery, betting, jackpot, odds (lib/copy.test.ts checks). Photos are Unsplash
   *  placeholders until real ones are shot; credits in public/use-cases/CREDITS.md. */
  useCases: {
    eyebrow: "Who it's for",
    heading: "Made for the groups you already run.",
    subline: "Offices, churches, ajo groups and party planners. One fair draw everyone can see.",
    soon: "Coming soon",
    offices: {
      title: "Offices and HR",
      description: "Run the office Secret Santa without a spreadsheet. Everyone gets a private link.",
      cta: "Start an office draw",
      image: { alt: "Two women in an office look at a laptop together, smiling.", credit: "Photo: Ninthgrid on Unsplash" },
    },
    churches: {
      title: "Churches and fellowships",
      description: "Pair up the choir, the youth fellowship or the whole parish. Nobody draws themselves.",
      cta: "Start a fellowship draw",
      image: { alt: "A church choir in red and black robes sings while the conductor leads them.", credit: "Photo: John Onaeko on Unsplash" },
    },
    ajo: {
      title: "Ajo and thrift groups",
      description: `Draw the payout order in front of everyone. ${BRAND.name} never holds your money.`,
      cta: "Draw an ajo order",
      image: { alt: "A trader at her market stall in Abeokuta, behind baskets of red peppers.", credit: "Photo: Omotayo Tajudeen on Unsplash" },
    },
    planners: {
      title: "Event planners",
      description: "Add a gift exchange to weddings, birthdays and end-of-year parties in minutes.",
      cta: "Plan a gift exchange",
      image: { alt: "A masquerade and dancers in red and white parade through a carnival crowd in Calabar.", credit: "Photo: Ben Iwara on Unsplash" },
    },
    vendors: {
      title: "Instagram vendors and brands",
      description: "Paste the comments, pick giveaway winners fairly, and share proof nobody rigged it.",
      cta: "Pick a giveaway winner",
      image: { alt: "A smiling woman holds up her phone and points at it.", credit: "Photo: Ahmed Nasiru on Unsplash" },
    },
    gamers: {
      title: "Creators and streamers",
      description: "Pick giveaway winners from your comments, with a result your followers can check.",
      cta: "Pick a giveaway winner",
      image: { alt: "A gaming desk with a lit keyboard, a mouse and a game controller.", credit: "Photo: Rodrigo Rodrigues on Unsplash" },
    },
  },
  /** Source: docs/copy-deck.md, "Pricing" (prices locked for launch). */
  /** The /offers page's tab title (the "What we offer" section moved there). */
  offersMeta: `What we offer · ${BRAND.name}`,
  pricing: {
    /** The /pricing page's tab title. */
    meta: `Pricing · ${BRAND.name}`,
    /** The page's h1, shown in capitals (CSS), so screen readers still say the word. */
    heading: "Pricing",
    subline: `Any Secret Santa with up to ${PRICING.FREE_MAX} people is free. Bigger circles pay once per draw, or get the Year pass.`,
    // The switch: what a bigger circle costs per draw, or for the year (the Year pass).
    perDrawTab: "Per draw",
    yearly: "Yearly",
    billingPeriod: "How to pay for a bigger circle",
    yearlyBadge: "Year pass",
    // Phones: each card's feature list folds away behind this.
    included: (n: number) => `What's included (${n})`,
    free: "Free",
    perDraw: "per draw",
    perYear: "per year",
    small: {
      name: "Small circle",
      who: `Secret Santa for up to ${PRICING.FREE_MAX} people`,
      note: "Always free",
      features: [`Up to ${PRICING.FREE_MAX} people`, "Encrypted reveal links", "Keep-apart rules", "Pass-the-phone mode"],
      cta: "Start a Secret Santa",
    },
    big: {
      name: "Big circle",
      who: `Offices, churches and big families, up to ${BIG.max} people`,
      // Per draw: the Mid circle price, with the Big circle price under it.
      unitPerDraw: `per draw, ${MID.min}–${MID.max} people`,
      notePerDraw: `${BIG.min}–${BIG.max} people: ${naira(BIG.price)} per draw`,
      // Yearly: the Year pass. The deck says "Unlimited draws"; it is capped at 25 (fair use), so it says so.
      noteYearly: `Year pass: up to ${PRICING.YEAR_PASS.maxDraws} draws all year. No auto-renewal`,
      features: [`Up to ${BIG.max} people`, "Everything in Small circle", "One big circle mode", "Custom note on every reveal"],
      cta: "Start a big draw",
      talkToUs: "Planning for a big office or church? Talk to us",
      talkSubject: "Big circle for [organisation]",
    },
    ajo: {
      name: "Ajo",
      who: `Any group size. ${BRAND.name} never holds money`,
      note: "Always free",
      features: ["Locked or live draw", "Reminders before each turn", "Swaps both members agree to"],
      cta: "Draw an ajo order",
    },
  },
  faq: [
    { q: "Is it really random?", a: "Yes. The draw runs on our server with secure randomness, so nobody can rig it, the organiser included." },
    { q: "Can the organiser see who got who?", a: "Not unless they choose to. Links are encrypted, so the organiser can play too." },
    { q: `Does ${BRAND.name} hold our ajo money?`, a: `No. ${BRAND.name} draws the order and sends reminders. Your group pays the way it always has.` },
    { q: "Do people need to sign up?", a: "No. Everyone just opens their link." },
    { q: "Who sells the gifts?", a: "Independent vendors. You order and pay on their WhatsApp, and they deliver." },
    { q: `What does ${BRAND.name} mean?`, a: `From kádàrá (Yoruba) and kaddara (Hausa): destiny. Built by ${BRAND.by} in Lagos.` },
  ],
  nav: { sections: "Sections", how: "How it works", offers: "What we offer", who: "Who it's for", pricing: "Pricing", gifts: "Gifts" },
};
