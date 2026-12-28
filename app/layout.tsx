import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/config";
import { landing } from "@/lib/copy/landing";
import { common } from "@/lib/copy/common";
import { PALETTE, THEME_KEY } from "@/lib/palette";
import { gtmLoader } from "@/lib/analytics";
import { SNOW_FROM, SNOW_UNTIL } from "@/lib/weather";
import { SANTA_SEASON } from "@/lib/copy/features";
import { WeatherProvider } from "@/components/WeatherContext";
import Ambient from "@/components/Ambient";
import TransitionLayer from "@/components/TransitionLayer";
import CalmOnAjo from "@/components/CalmOnAjo";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: landing.meta.title,
  description: landing.meta.description,
  applicationName: BRAND.name,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: PALETTE.cloud },
    { media: "(prefers-color-scheme: dark)", color: PALETTE.ink },
  ],
};

// Runs before first paint so a saved choice never flashes the other theme. With no
// saved choice the CSS follows the device setting. A toggle sets data-theme on <html>
// and saves "light" or "dark" under this key.
const PRE_PAINT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
// Also before paint: data-xmas on <html> in the run-up to Christmas (Lagos is UTC+1 all year;
// the same dates as lib/weather.ts), so the landing hero opens as the snow stage with no flash.
// ?xmas=1 previews it on any day.
const XMAS = `try{var n=new Date(Date.now()+36e5),m=n.getUTCMonth()+1,d=n.getUTCDate(),a=m*100+d;if((a>=${SNOW_FROM.month * 100 + SNOW_FROM.day}&&a<=${SNOW_UNTIL.month * 100 + SNOW_UNTIL.day})||/[?&]xmas=1/.test(location.search))document.documentElement.dataset.xmas=""}catch(e){}`;

// Also before paint: data-santa-season on <html> from 1 Nov to 25 Dec (Lagos time), the only
// time the hero's subline names Secret Santa (HERO_SUBLINE in lib/copy/features.ts).
const SANTA = `try{var s=new Date(Date.now()+36e5),b=(s.getUTCMonth()+1)*100+s.getUTCDate();if(b>=${SANTA_SEASON.from.month * 100 + SANTA_SEASON.from.day}&&b<=${SANTA_SEASON.until.month * 100 + SANTA_SEASON.until.day})document.documentElement.dataset.santaSeason=""}catch(e){}`;

// The brand fonts (lib/brand.ts), self-hosted by Next (no request to Google from the browser), each
// as a CSS variable that the stacks in app/globals.css (--font-sans, --font-accent, --font-chat) read.
// Vietnamese covers most dot-under letters (ẹ, ọ) and the tone marks; latin-ext has ṣ and ₦.
// Plus Jakarta Sans and Fraunces are variable fonts: one file each covers every weight (the site uses
// 400–800 of Jakarta and 500–600 of the Fraunces italic).
// Next sizes a local fallback to match each font, so swapping in doesn't shift the layout.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", variable: "--font-jakarta" });
// Fraunces, italic only, for the one emotional word in a headline ("Fate decides.").
const fraunces = Fraunces({ subsets: ["latin", "latin-ext", "vietnamese"], style: "italic", display: "swap", variable: "--font-fraunces" });
// Noto Sans, last in every stack: only for a letter the main fonts can't draw, so it isn't preloaded.
const noto = Noto_Sans({ subsets: ["latin", "latin-ext", "vietnamese"], weight: ["400", "700"], display: "swap", preload: false, variable: "--font-noto" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={`${jakarta.variable} ${fraunces.variable} ${noto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT + XMAS + SANTA }} />
        {/* Google Tag Manager; skipped on private-link pages (see lib/analytics.ts) */}
        <script dangerouslySetInnerHTML={{ __html: gtmLoader() }} />
      </head>
      <body>
        <WeatherProvider>
          <CalmOnAjo><Ambient /></CalmOnAjo>
          <TransitionLayer label={common.loading}>{children}</TransitionLayer>
        </WeatherProvider>
      </body>
    </html>
  );
}
