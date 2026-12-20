import Logo from "@/components/Logo";
import SectionNav from "@/components/SectionNav";
import ThemeToggle from "@/components/ThemeToggle";
import SpecularButton from "@/components/SpecularButton";
import FloatingMenu from "@/components/ui/liquid-morph-floating-menu";
import { common } from "@/lib/copy/common";

// The landing page's navbar, shared with /pricing. Render it outside SmoothScroll so it
// stays fixed while the page scrolls. `current` keeps the pill on that page's link.
const M = common.menuItems;
const MENU = [
  { heading: M.how, href: "/#how" },
  { heading: M.offers, href: "/#features" },
  { heading: M.who, href: "/#who-its-for" },
  { heading: M.pricing, href: "/pricing" },
  { heading: M.ajo, href: "/ajo" },
  { heading: M.gifts, href: "/gifts" },
];

export default function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="site-head">
      <div className="wrap">
        <nav className="top">
          <Logo />
          <SectionNav current={current} />
          <span className="nav-end">
            <ThemeToggle />
            <SpecularButton href="/draw" className="btn btn-primary btn-sm nav-cta">{common.startDraw}</SpecularButton>
            <FloatingMenu items={MENU} cta={{ label: common.startDraw, href: "/draw" }} />
          </span>
        </nav>
      </div>
    </header>
  );
}
