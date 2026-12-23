import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND, FONTS } from "@/lib/brand";

// Dev only (a 404 in production): the type test for the brand fonts. One line with the letters the
// brand needs (Yoruba dots under ẹ, ọ, ṣ with tone marks over them; the naira sign), in every font
// and weight the site loads (app/layout.tsx), at 16 px and 64 px. Look for boxes or missing letters,
// dots that sit beside instead of under, tone marks that collide with the dots, and a ₦ that looks
// like a different font. The Noto Sans rows show what the fallback would draw.
export const metadata: Metadata = { title: "Type test", robots: { index: false, follow: false } };

const SAMPLE = `${BRAND.name} · ṣẹ̀kẹ̀rẹ̀ · Ọmọ · Ẹ ku odun · ₦15,000 · ₦1,500`.normalize("NFC");

const ROWS: { label: string; family: string; weight: number; italic?: boolean }[] = [
  ...[400, 500, 700, 800].map((weight) => ({ label: `Plus Jakarta Sans ${weight}`, family: "var(--font-jakarta)", weight })),
  ...[500, 600].map((weight) => ({ label: `Fraunces italic ${weight}`, family: "var(--font-fraunces)", weight, italic: true })),
  { label: "Chat (system stack)", family: FONTS.chat, weight: 400 },
  ...[400, 700].map((weight) => ({ label: `Noto Sans ${weight} (fallback)`, family: "var(--font-noto)", weight })),
];

export default function TypeTest() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main style={{ padding: "32px 24px 80px", maxWidth: 1400, margin: "0 auto", background: "var(--kdr-cloud)", color: "var(--kdr-ink)" }}>
      <h1 style={{ fontFamily: "var(--font-sans)", fontSize: 28, margin: "0 0 24px" }}>Type test</h1>
      {ROWS.map((r) => (
        <section key={r.label} style={{ padding: "16px 0", borderTop: "1px solid rgb(20 26 51 / .12)" }}>
          <p style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12, margin: "0 0 6px", opacity: 0.7 }}>{r.label}</p>
          {[16, 64].map((size) => (
            <p key={size} style={{ fontFamily: r.family, fontWeight: r.weight, fontStyle: r.italic ? "italic" : "normal", fontSize: size, lineHeight: 1.35, margin: 0, overflowWrap: "anywhere" }}>{SAMPLE}</p>
          ))}
        </section>
      ))}
    </main>
  );
}
