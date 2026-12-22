import Link from "next/link";
import { common } from "@/lib/copy/common";

/** The brand mark: the single striped "á" on its indigo tile (the app icon, app/icon.png, scaled
 *  to public/kadara-mark.png). One picture for every theme and season: the tile carries its own
 *  background, so it reads on the cream navbar and on the dark pages alike. The link's accessible
 *  name says where it goes. (The striped wordmarks are still in public/ if they're wanted back.) */
export default function Logo() {
  return (
    <Link href="/" className="logo" aria-label={common.logoHome}>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small fixed-size PNG: next/image would add JS to every page for nothing */}
      <img className="logo-mark" src="/kadara-mark.png" width={40} height={40} alt="" />
    </Link>
  );
}
