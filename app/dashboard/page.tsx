import { DrawsHome } from "@/components/dashboard/draws-home";

// Your draws: the ones saved on this device (they live in the browser, so the list is
// drawn there). With exactly one, it opens that draw's dashboard.
export default function Page() {
  return <DrawsHome />;
}
