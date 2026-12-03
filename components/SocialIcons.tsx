import { SOCIAL } from "@/lib/config";

// Footer social links: round 44px buttons with simple line/filled marks drawn here
// (no icon library). Each link's name comes from its aria-label.
export const SOCIAL_ICONS: Record<(typeof SOCIAL)[number]["id"], React.ReactNode> = {
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
    </>
  ),
  tiktok: (
    <path fill="currentColor" d="M16.6 3c.3 2.3 1.7 3.8 4 4v3.2a7.4 7.4 0 0 1-4-1.2V15a6 6 0 1 1-6-6c.3 0 .7 0 1 .1v3.3a2.8 2.8 0 1 0 1.8 2.6V3h3.2z" />
  ),
  linkedin: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="8.2" cy="8" r="1.15" fill="currentColor" />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M8.2 11v5.6M11.6 16.6V11m0 2.6c0-1.6 1-2.7 2.4-2.7s2.2 1 2.2 2.6v3.1" />
    </>
  ),
  facebook: (
    <path fill="currentColor" d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3.1z" />
  ),
};

export default function SocialIcons({ name }: { name: string }) {
  return (
    <div className="sf-social">
      {SOCIAL.map((s) => (
        <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${name} on ${s.label}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{SOCIAL_ICONS[s.id]}</svg>
        </a>
      ))}
    </div>
  );
}
