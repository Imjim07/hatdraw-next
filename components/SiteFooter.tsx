import Link from "next/link";
import FooterStack from "@/components/FooterStack";
import SocialIcons from "@/components/SocialIcons";
import FooterWordmark from "@/components/FooterWordmark";
import { Year } from "@/components/Countdown";
import { BRAND, CONTACT, mailto } from "@/lib/config";
import { common } from "@/lib/copy/common";

// The landing page's footer, shared with /pricing: one sheet that slides up over the
// section named by `under` on the last scroll (FooterStack). That section needs the
// stack-under class.
const M = common.menuItems;
const F = common.footer;

export default function SiteFooter({ under }: { under: string }) {
  return (
    <FooterStack under={under}>
      <div className="wrap">
        <div className="sf-top">
          <div className="sf-intro">
            <p className="sf-tag">{F.tag}</p>
            <SocialIcons name={BRAND.name} />
          </div>
          <nav className="sf-col" aria-label={F.products}>
            <h3>{F.products}</h3>
            <Link href="/draw">{F.links.santa}</Link>
            <Link href="/ajo">{F.links.ajo}</Link>
            <Link href="/gifts">{F.links.gifts}</Link>
            <Link href="/vendors">{F.links.vendors}</Link>
          </nav>
          <nav className="sf-col" aria-label={BRAND.name}>
            <h3>{BRAND.name}</h3>
            <Link href="/#how">{M.how}</Link>
            <Link href="/#features">{M.offers}</Link>
            <Link href="/pricing">{M.pricing}</Link>
            <Link href="/gifts/policy">{F.links.policy}</Link>
          </nav>
          <nav className="sf-col" aria-label={F.company}>
            <h3>{F.company}</h3>
            <a href={BRAND.byUrl}>{BRAND.by}</a>
            <a href={mailto(CONTACT.info, common.mail.enquiry)}>{F.contact}</a>
            <a href={mailto(CONTACT.support, common.mail.support)}>{F.help}</a>
            <Link href="/privacy">{F.links.privacy}</Link>
            <Link href="/terms">{F.links.terms}</Link>
          </nav>
        </div>
        {/* the wordmark with Yoruba tone marks (kádàrá, destiny), faded into the rule below it:
            the striped images, or the adire-filled text until they load */}
        <FooterWordmark />
        <div className="sf-bottom">
          <span>© <Year /> {F.line}</span>
          <span>{F.credit}</span>
          <span>{F.weather} <a href="https://www.met.no/en">MET Norway</a> (CC BY 4.0)</span>
          <span>{F.icons} <a href="https://icons8.com">Icons8</a></span>
        </div>
      </div>
    </FooterStack>
  );
}
