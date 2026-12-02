import Link from "next/link";
import { BRAND } from "@/lib/config";
import { common } from "@/lib/copy/common";

/** The mark (the upright "á" tile, also the site icon) and the wordmark (Hanken Grotesk 700, the display font). */
export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label={common.logoHome}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 4.6 KB fixed-size PNG: next/image would add JS to every page for nothing */}
      <img className="logo-mark" src="/kadara-mark.png" width={36} height={36} alt="" />
      {BRAND.display}
    </Link>
  );
}
