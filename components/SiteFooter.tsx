import FooterStack from "@/components/FooterStack";
import KadaraFooter from "@/components/footer/KadaraFooter";

// The landing page's footer, shared with /pricing and /offers: one sheet that slides up over
// the section named by `under` on the last scroll (FooterStack; that section needs the
// stack-under class). With `drop` (the home page only) the cowries, beads, gift and ṣẹ̀kẹ̀rẹ̀
// drop in as a 3D scene; elsewhere they are a still picture.
export default function SiteFooter({ under, drop = false }: { under: string; drop?: boolean }) {
  return (
    <FooterStack under={under}>
      <KadaraFooter drop={drop} />
    </FooterStack>
  );
}
