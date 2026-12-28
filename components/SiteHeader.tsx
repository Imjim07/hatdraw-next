import Logo from "@/components/Logo";
import SectionNav from "@/components/SectionNav";
import ThemeToggle from "@/components/ThemeToggle";
import SpecularButton from "@/components/SpecularButton";
import FloatingMenu from "@/components/ui/liquid-morph-floating-menu";
import { SITE_NAV } from "@/lib/siteNav";
import { common } from "@/lib/copy/common";

// The landing page's navbar, shared with /offers and /pricing: a cream, centred, floating pill
// (after Partiful's navbar) with the logo, the section links (SectionNav), the theme toggle and
// Start a draw; on phones and tablets the links and the button give way to the pop-up menu
// (liquid-morph-floating-menu, the same as on the other pages).
// The links for both are in lib/siteNav.ts. Render it outside SmoothScroll so it stays fixed while
// the page scrolls. `current` keeps the link pill on that page's link. Styles: .site-head.
const MENU = SITE_NAV.map((i) => ({ heading: i.menu, href: i.href }));

export default function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="site-head">
      <div className="wrap">
        <nav className="top">
          <Logo />
          <SectionNav current={current} />
          <span className="nav-end">
            <ThemeToggle />
            <SpecularButton href="/offers" className="btn btn-primary btn-sm nav-cta">{common.startDraw}</SpecularButton>
            <FloatingMenu items={MENU} cta={{ label: common.startDraw, href: "/offers" }} />
          </span>
        </nav>
      </div>
    </header>
  );
}
