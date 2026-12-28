import type { Metadata } from "next";
import { giveaway } from "@/lib/copy/giveaway";

export const metadata: Metadata = { title: giveaway.meta.title, description: giveaway.meta.description };

export default function GiveawayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
