"use client";
import { use, useCallback, useEffect, useState } from "react";
import SpecularButton from "@/components/SpecularButton";
import { ScheduleDownloads, GroupHead, NO_MONEY, OrderView } from "@/components/ajo/GroupView";
import { Loading, Problem, Shell } from "@/components/ajo/Shell";
import { api, clockOffset, copyText } from "@/lib/ajo/client";
import type { PublicGroup } from "@/lib/ajo/types";
import { ajo as A } from "@/lib/copy/ajo";
import { common } from "@/lib/copy/common";
import { useToast } from "@/components/ui/toast";
import { Alert, IconInfo } from "@/components/ui/alert";

export default function PublicSchedule({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = use(params);
  const [g, setG] = useState<PublicGroup | null>(null);
  const [offset, setOffset] = useState(0);
  const [err, setErr] = useState("");
  const { toast, sayCopy } = useToast();

  const refresh = useCallback(async () => {
    const r = await api<{ group: PublicGroup }>(`/api/ajo/groups/${encodeURIComponent(publicId)}`);
    if (!r.ok) { setErr(r.error); return; }
    setOffset(clockOffset(r.group.serverNow));
    setG(r.group);
  }, [publicId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch once on mount
  useEffect(() => { refresh(); }, [refresh]);

  if (err && !g) return <Problem title={common.hmm} text={err} />;
  if (!g) return <Loading />;

  return (
    <Shell toast={toast}>
      <div className="panel rise">
        <GroupHead g={g} eyebrow={A.schedule.eyebrow} />
        <OrderView g={g} offset={offset} refresh={refresh} />
        <div className="nav-row sched-acts" role="group" aria-label={A.schedule.actions}>
          {g.turns && <ScheduleDownloads publicId={g.publicId} />}
          <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(window.location.href.split("#")[0]), A.schedule.copied, common.couldntCopy)}>{A.schedule.copySchedule}</SpecularButton>
        </div>
        <Alert role="note" variant="info" icon={<IconInfo />} className="notice-alert">{NO_MONEY}</Alert>
      </div>
    </Shell>
  );
}
