import { BRAND, PRICING, naira } from "@/lib/config";

const [MID, BIG] = PRICING.TIERS;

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
    headline: ["Fair draws,", "for whatever needs one."] as const,
    subline: "Run your Secret Santa, settle your ajo payout order, or pick a giveaway winner. Everyone can see it was fair.",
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
        points: [] as string[],
      },
    },
  },
  /** The Christmas hero (1–26 Dec): snow settles on the wordmark and the ṣẹ̀kẹ̀rẹ̀. */
  winter: {
    eyebrow: "Season's greetings",
    shake: "Shake off the snow",
    shakeWord: `Shake the snow off the ${BRAND.name} wordmark`,
    shakeGourd: `Shake the snow off the ${SHEKERE}`,
    wordmarkAlt: `The ${BRAND.name} wordmark, with snow settling on its top edges`,
    shekereAlt: `A ${SHEKERE} with snow settling on top`,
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
      // Not built yet: its button opens the giveaway card on /offers, which says "Coming soon".
      giveaway: {
        eyebrow: "Giveaway picker",
        title: "A winner everyone can check.",
        body: `For vendors and creators running a giveaway: add the entries and pick the winners fairly, with a link your followers can check. The giveaway picker is coming soon to ${BRAND.name}.`,
        link: "See the giveaway picker",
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
      title: "Instagram vendors",
      description: "Pick giveaway winners fairly, with a link your followers can check.",
      image: { alt: "A smiling woman holds up her phone and points at it.", credit: "Photo: Ahmed Nasiru on Unsplash" },
    },
    gamers: {
      title: "Gamers and streamers",
      description: "Pick giveaway winners live on stream, with a result your chat can check.",
      image: { alt: "A gaming desk with a lit keyboard, a mouse and a game controller.", credit: "Photo: Rodrigo Rodrigues on Unsplash" },
    },
  },
  /** Source: docs/copy-deck.md, "Pricing" (prices locked for launch). */
  /** The /offers page's tab title (the "What we offer" section moved there). */
  offersMeta: `What we offer · ${BRAND.name}`,
  pricing: {
    /** The /pricing page's tab title. */
    meta: `Pricing · ${BRAND.name}`,
    eyebrow: "Pricing",
    heading: "Free for small groups. One small fee for big ones.",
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
