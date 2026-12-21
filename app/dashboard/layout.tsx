import type { Metadata } from "next";
import "./dashboard.css";
import { dashboard as D } from "@/lib/copy/dashboard";

// The organiser dashboard has its own frame: no site navbar, footer, smooth scrolling or
// 3D footer (pages render those themselves; the dashboard's pages don't). Private: never
// indexed, and no referrer to the sites it links to (WhatsApp, the Gift Finder's shops).
export const metadata: Metadata = {
  title: D.meta.title,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <div className="kdr-dash font-sans text-foreground antialiased">{children}</div>;
}
