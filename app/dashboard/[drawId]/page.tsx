import type { Metadata } from "next";
import { Suspense } from "react";
import { dashboard as D } from "@/lib/copy/dashboard";
import { DashboardLoading } from "@/components/dashboard/states";
import { DrawDashboard } from "@/components/dashboard/draw-dashboard";

export const metadata: Metadata = { title: D.meta.draw };

// One draw's dashboard. Same pattern as the ajo admin page: the client view reads the
// params inside a Suspense boundary, so the page shell can still prerender.
export default function Page({ params }: PageProps<"/dashboard/[drawId]">) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DrawDashboard params={params} />
    </Suspense>
  );
}
