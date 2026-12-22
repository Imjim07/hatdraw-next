import { common } from "@/lib/copy/common";
import { landing } from "@/lib/copy/landing";

// The site navbar's links (components/SiteHeader.tsx, on /, /offers and /pricing), in one list so
// the bar and the phone menu never drift apart. `bar` is the label in the bar's section links;
// `menu` is the label in the phone menu. Ajo has no `bar` label: the bar has never had room for
// it, so it is in the menu only.
const N = landing.nav, M = common.menuItems;

export type SiteNavItem = { href: string; bar?: string; menu: string };

export const SITE_NAV: readonly SiteNavItem[] = [
  { href: "/#how", bar: N.how, menu: M.how },
  // "What we offer" is hidden for now: /offers is the Start a draw page, reached from the hero button.
  // { href: "/offers", bar: N.offers, menu: M.offers },
  { href: "/#who-its-for", bar: N.who, menu: M.who },
  { href: "/pricing", bar: N.pricing, menu: M.pricing },
  { href: "/ajo", menu: M.ajo },
  { href: "/gifts", bar: N.gifts, menu: M.gifts },
];

/** Where the bar's section links give way to the menu button: phones and tablets (≤1024px), and
 *  touch screens up to 1366px (iPads in landscape). globals.css uses the same query. */
export const NAV_SMALL = "(max-width: 1024px), (hover: none) and (pointer: coarse) and (max-width: 1366px)";
