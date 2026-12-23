// Brand tokens: change here only.
//
// The brand name and contact addresses, and the brand's fonts and colours. The name and contacts
// are re-exported by lib/config.ts; kept in this small module so pages with a tight JavaScript
// budget (/r) can import just this (the constants below are dropped from bundles that don't use
// them). The colours and font stacks are for places that can't read CSS variables: OG images,
// emails, the video kit, canvas and three.js, SVG attributes, the theme-color meta. The same
// values are the --kdr-* and --font-* custom properties at the top of app/globals.css (and, for
// the dashboard's Tailwind, app/dashboard/dashboard.css): keep the two in step.
export const BRAND = {
  /** Running text, emails, WhatsApp messages, metadata, page titles. */
  name: "Kádàrá",
  /** The logo, the hero eyebrow and the FAQ answer about the name. */
  display: "Kádàrá",
  domain: "kadaradraw.com",
  url: "https://kadaradraw.com",
  by: "Capricorn Hub",
  byUrl: "https://capricornhub.com",
};

/** Support's address (broken links, payments, reminders, vendor reports). Also CONTACT.support. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_EMAIL_SUPPORT || "support@" + BRAND.domain;

/** A mailto: link, with an optional prefilled subject. */
export const mailto = (address: string, subject?: string) =>
  `mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

/** The eight brand colours. */
export const COLORS = {
  indigo: "#1B2A5C", // Adire indigo: main brand colour; ajo accent
  cloud: "#F4F1EA", // Cloud: light background; text on dark
  persimmon: "#E8553A", // Persimmon: Secret Santa accent; main buttons (ink text on it, not white)
  gold: "#F2B33D", // Palm gold: ajo stripe; highlights
  ink: "#141A33", // Ink: text; dark background
  mist: "#DDE3F5", // Indigo mist: soft fills, cards, muted backgrounds
  pine: "#2F6B4F", // Pine: Secret Santa green stripe; "Gift ready" status; success
  waBubble: "#D9FDD3", // WhatsApp bubble: only outgoing chat bubbles, never buttons or brand elements
} as const;

export type BrandColor = keyof typeof COLORS;

/** The font stacks. Plus Jakarta Sans for everything; Fraunces italic only for the one emotional
 *  word in a headline; the system stack only for WhatsApp-style chat bubbles; Noto Sans last in
 *  every stack so any letter the main fonts can't draw still renders. */
export const FONTS = {
  sans: '"Plus Jakarta Sans", "Noto Sans", system-ui, sans-serif',
  accent: '"Fraunces", "Noto Sans", Georgia, serif',
  chat: '-apple-system, "SF Pro Text", Roboto, "Segoe UI", "Noto Sans", sans-serif',
} as const;

/** Weights loaded for each font (app/layout.tsx). Plus Jakarta Sans and Fraunces are variable
 *  fonts, so every weight between these is available too. */
export const FONT_WEIGHTS = {
  sans: [400, 500, 700, 800],
  accent: [500, 600],
  fallback: [400, 700],
} as const;

export const BRAND_TOKENS = { colors: COLORS, fonts: FONTS, weights: FONT_WEIGHTS } as const;
