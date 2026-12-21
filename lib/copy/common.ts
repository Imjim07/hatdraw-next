import { BRAND, CONTACT } from "@/lib/config";

const SHEKERE = "ṣẹ̀kẹ̀rẹ̀";

// Words shared by every page. Source: docs/copy-deck.md ("Microcopy library", "Footer").
export const common = {
  home: "← Home",
  back: "← Back",
  menu: { open: "Open menu", close: "Close menu", label: "Navigation", dialog: "Menu" },
  menuItems: {
    home: "Home",
    santa: "Secret Santa",
    ajo: "Ajo payout order",
    gifts: "Gift Finder",
    pricing: "Pricing",
    how: "How it works",
    offers: "What we offer",
    who: "Who it's for",
  },
  startDraw: "Start a draw",
  logoHome: `${BRAND.name} home`,
  copied: "Link copied",
  couldntCopy: "Couldn't copy",
  saved: "Saved",
  loading: "Loading…",
  networkError: `Couldn't reach ${BRAND.name}. Check your connection and try again.`,
  somethingWrong: "Something went wrong. Try again.",
  invalidRequest: "Invalid request.",
  hmm: "Hmm",
  goHome: `Go to ${BRAND.name}`,
  stepOf: (n: number, of: number) => `Step ${n} of ${of}`,
  done: " (done)",
  theme: { toLight: "Switch to light theme", toDark: "Switch to dark theme", light: "Light", dark: "Dark" },
  /** The site footer (components/footer/KadaraFooter.tsx). */
  footer: {
    tagline: "Fair draws, for whatever needs one.",
    columns: { brand: BRAND.name, help: "Help" },
    /** The name of each icon link under the tagline */
    follow: (site: string) => `${BRAND.name} on ${site}`,
    links: {
      santa: "Secret Santa", ajo: "Ajo payout order", gifts: "Gift Finder", pricing: "Pricing",
      support: "Support", contact: "Contact", vendors: `Sell on ${BRAND.name}`, policy: "Buying policy",
      privacy: "Privacy", terms: "Terms",
    },
    line: `${BRAND.name} · by ${BRAND.by} · Made in Lagos`,
    /** The button that drops the objects in again */
    shakeAgain: "Shake again",
    /** For screen readers: the stage itself is hidden from them */
    stage: `Cowries, beads, a gift and a ${SHEKERE} rest along the bottom of the footer. Drag them around, or tap one to make it hop.`,
    // attributions the licences ask for (MET Norway's CC BY 4.0, Icons8)
    credit: "Motifs drawn in tribute to Yoruba adire makers",
    weather: "Weather data from",
    icons: "Icons by",
  },
  mail: {
    enquiry: `${BRAND.name} enquiry`,
    support: `${BRAND.name} support`,
  },
  /** Shown at the top of /privacy and /terms until LEGAL_REVIEWED=true. */
  legalDraft: "Draft, pending legal review",
  contact: CONTACT,
};
