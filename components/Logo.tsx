import Link from "next/link";
import { BRAND } from "@/lib/config";
import { common } from "@/lib/copy/common";

/** The wordmark only (Hanken Grotesk 700, the display font). The "á" mark is the site icon (app/icon.png). */
export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label={common.logoHome}>
      {BRAND.display}
    </Link>
  );
}
