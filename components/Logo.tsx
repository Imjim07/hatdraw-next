import Link from "next/link";
import { common } from "@/lib/copy/common";

/** The striped wordmark: the cloud-background image on the light page, the ink one on the dark page.
 *  CSS picks one (the same theme selectors as everywhere else), so there's no flash when the theme changes. */
export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label={common.logoHome}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small fixed-size PNGs swapped by CSS: next/image would add JS to every page for nothing */}
      <img className="logo-wm logo-wm-light" src="/kadara-wordmark-light.png" width={115} height={32} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
      <img className="logo-wm logo-wm-dark" src="/kadara-wordmark-dark.png" width={115} height={32} alt="" />
    </Link>
  );
}
