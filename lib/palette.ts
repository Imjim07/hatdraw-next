// Kádàrá palette, "Same core, two modes", by role. The brand colours themselves come from
// lib/brand.ts (brand tokens: change there only); this adds the derived helpers and the dark theme.
// CSS uses the matching custom properties in app/globals.css.
import { COLORS } from "./brand";

export const PALETTE = {
  indigo: COLORS.indigo, // headings, brand surfaces (cloth, gourd, bands), the ajo pill
  cloud: COLORS.cloud, // page background, cards; text on indigo or ink
  persimmon: COLORS.persimmon, // Secret Santa accent (fills only, never text on cloud)
  palmGold: COLORS.gold, // ajo stripe, the gold star/bead, highlights on indigo
  ink: COLORS.ink, // body text, darkest surfaces
  indigoMist: COLORS.mist, // tinted panels, selected states, ayo pits on light surfaces
  pine: COLORS.pine, // Secret Santa stripe, "Gift ready", success
  // Derived helpers, added only so text passes contrast
  textMuted: "#5A6080", // secondary text on cloud
  textMutedOnIndigo: "#A8B3D9", // secondary text on indigo
  danger: "#B8351E", // error text on cloud
} as const;

export { THEME_KEY } from "./theme-key";

/** The dark theme: what each role variable becomes (mirrors the dark block in app/globals.css). */
export const DARK = {
  page: COLORS.ink, // --cloud: page and cards (ink)
  text: COLORS.cloud, // --ink: body text (cloud)
  brand: COLORS.mist, // --indigo: headings, neutral buttons, seeds, focus (indigo mist)
  tint: "#24315F", // --indigo-mist: inputs, pits, tinted rows
  textMuted: "#A8B3D9", // --text-muted
  danger: "#FF8F78", // --danger
  pine: "#3F7A63", // Santa stripe, lifted so it shows on ink
} as const;

export { rgb } from "./rgb";
