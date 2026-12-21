import { cronAuthorised } from "@/lib/cron";
import { cleanupGroups } from "@/lib/ajo/cleanup";
import { fail, now, ok, withStore } from "@/lib/ajo/server";
import { cleanupTracking } from "@/lib/tracking";

// Daily cron: deletes ajo groups (with their members, draws, swaps and reminder
// records) 90 days after the last turn, and the organiser dashboard's Secret Santa
// statuses 60 days after the gift day. Requires: Authorization: Bearer $CRON_SECRET.
export async function GET(req: Request) {
  if (!cronAuthorised(req)) return fail("Unauthorised.", 401);
  return withStore(async (s) => {
    const at = now(req);
    const deleted = await cleanupGroups(s, at);
    const draws = await cleanupTracking(at);
    console.log(`[ajo] cleanup: ${deleted} groups deleted`); // counts only
    console.log(`[track] cleanup: ${draws} draws deleted`);
    return ok({ deleted, draws });
  });
}
