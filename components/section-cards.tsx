import { CalendarDaysIcon, GiftIcon, MailOpenIcon, TicketIcon, type LucideIcon } from "lucide-react"

import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/dashboard/ui/card"
import { Progress } from "@/components/dashboard/ui/progress"
import { PRICING } from "@/lib/config"
import { dashboard as D } from "@/lib/copy/dashboard"
import { daysUntil, giftDayLabel, towardsGiftDay } from "@/lib/dashboard/status"
import type { SavedDraw } from "@/lib/dashboard/saved"

const C = D.cards

type CardData = {
  id: "opened" | "ready" | "day" | "plan"
  label: string
  value: string
  line: string
  icon: LucideIcon
  /** 0–100, and what it means in words; no bar when there's nothing to measure */
  bar: { pct: number; label: string } | null
}

const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0)

/** At a glance: links opened, gifts ready, days to gift day and the plan, each with a
 *  persimmon bar. The numbers come from the dashboard's 30-second refresh. */
export function SectionCards({
  draw,
  counts,
  createdAt,
  now,
}: {
  draw: SavedDraw
  counts: { people: number; opened: number; ready: number }
  createdAt: string
  now: Date
}) {
  const { people, opened, ready } = counts
  const day = giftDayLabel(draw.giftDate)
  const days = draw.giftDate ? daysUntil(draw.giftDate, now) : null
  const toDay = towardsGiftDay(createdAt, draw.giftDate, now)

  const cards: CardData[] = [
    {
      id: "opened",
      label: C.opened,
      value: C.of(opened, people),
      line: C.openedLine(people - opened),
      icon: MailOpenIcon,
      bar: { pct: pct(opened, people), label: C.progress(C.opened, opened, people) },
    },
    {
      id: "ready",
      label: C.ready,
      value: C.of(ready, people),
      line: people > 0 && ready >= people ? C.allReady : C.readyLine(day),
      icon: GiftIcon,
      bar: { pct: pct(ready, people), label: C.progress(C.ready, ready, people) },
    },
    {
      id: "day",
      label: C.day,
      value: days === null ? C.noDay : C.days(days),
      line: day ? [day, draw.place].filter(Boolean).join(" · ") : C.noDayLine,
      icon: CalendarDaysIcon,
      bar: toDay === null ? null : { pct: toDay, label: C.dayProgress(toDay) },
    },
    planCard(draw, people),
  ]

  return (
    <section
      id="overview"
      tabIndex={-1}
      aria-label={C.label}
      className="grid scroll-mt-20 grid-cols-1 gap-4 px-4 outline-none *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card"
    >
      {cards.map((c) => (
        <Card key={c.id} data-testid={`card-${c.id}`} className="@container/card gap-4">
          <CardHeader>
            <CardDescription>{c.label}</CardDescription>
            <CardTitle className="font-display text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {c.value}
            </CardTitle>
            <CardAction>
              <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <c.icon className="size-4" aria-hidden="true" />
              </span>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-3 text-sm">
            <p className="text-muted-foreground">{c.line}</p>
            {c.bar && (
              <Progress
                value={c.bar.pct}
                aria-label={c.bar.label}
                getValueLabel={() => c.bar!.label}
                className="h-2.5 bg-secondary *:data-[slot=progress-indicator]:bg-persimmon"
              />
            )}
          </CardFooter>
        </Card>
      ))}
    </section>
  )
}

function planCard(draw: SavedDraw, people: number): CardData {
  const p = draw.plan
  const base = { id: "plan" as const, label: C.plan, icon: TicketIcon }
  if (!p) return { ...base, value: C.planUnknown, line: C.planUnknownLine, bar: null }
  if (p.kind === "pass") {
    return {
      ...base,
      value: C.pass,
      line: C.passLine(p.used, p.total),
      bar: { pct: pct(p.used, p.total), label: C.passLine(p.used, p.total) },
    }
  }
  if (p.kind === "free") {
    const max = PRICING.FREE_MAX
    return { ...base, value: C.free, line: C.freeLine(max), bar: { pct: pct(people, max), label: C.capacity(C.free, people, max) } }
  }
  const tier = PRICING.TIERS.find((t) => t.label === p.label)
  return {
    ...base,
    value: p.label,
    line: C.paidOnce,
    bar: tier ? { pct: pct(people, tier.max), label: C.capacity(p.label, people, tier.max) } : null,
  }
}
