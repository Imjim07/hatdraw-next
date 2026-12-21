"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/dashboard/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/dashboard/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/dashboard/ui/toggle-group"
import { dashboard as D } from "@/lib/copy/dashboard"
import type { DayPoint } from "@/lib/dashboard/types"

// Opened: persimmon (chart-1). Gift ready: chart-2, pine on light and palm gold on dark
// (app/dashboard/dashboard.css), drawn dashed so the two lines differ by more than colour.
const chartConfig = {
  opened: { label: D.chart.opened, color: "var(--chart-1)" },
  ready: { label: D.chart.ready, color: "var(--chart-2)" },
} satisfies ChartConfig

const dayLabel = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Progress since the draw: how many had opened their link, and had their gift, by the end
 *  of each day (running totals, not stacked). */
export function ChartAreaInteractive({ points, total }: { points: DayPoint[]; total: number }) {
  const [range, setRange] = React.useState<"all" | "7d">("all")
  const [animate] = React.useState(() => !reducedMotion())
  const shown = range === "7d" ? points.slice(-7) : points
  const last = points.at(-1)

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle className="font-display text-lg">
          <h2>{D.chart.title}</h2>
        </CardTitle>
        <CardDescription className="col-start-1">
          <span className="hidden @[540px]/card:block">{D.chart.sub}</span>
          <span className="@[540px]/card:hidden">{D.chart.subShort}</span>
        </CardDescription>
        {points.length >= 2 && (
          <CardAction className="@max-md/card:col-start-1 @max-md/card:row-span-1 @max-md/card:row-start-3 @max-md/card:justify-self-start">
            <ToggleGroup
              type="single"
              value={range}
              onValueChange={(v) => v && setRange(v as "all" | "7d")}
              variant="outline"
              aria-label={D.chart.range}
              className="*:data-[slot=toggle-group-item]:px-3! @[767px]/card:*:data-[slot=toggle-group-item]:px-4!"
            >
              <ToggleGroupItem value="7d">{D.chart.week}</ToggleGroupItem>
              <ToggleGroupItem value="all">{D.chart.all}</ToggleGroupItem>
            </ToggleGroup>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="px-2 pt-2 sm:px-6">
        {last && <p className="sr-only">{D.chart.summary(last.opened, last.ready, total)}</p>}
        {points.length < 2 ? (
          <p className="flex h-[200px] items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground">
            {D.chart.empty}
          </p>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full" aria-hidden="true">
            <AreaChart data={shown} accessibilityLayer={false} margin={{ left: 4, right: 12, top: 8 }}>
              <defs>
                <linearGradient id="fillOpened" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-opened)" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="var(--color-opened)" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="fillReady" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-ready)" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="var(--color-ready)" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={28}
                tickFormatter={dayLabel}
              />
              <YAxis
                domain={[0, Math.max(total, 1)]}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent labelFormatter={(v) => dayLabel(String(v))} indicator="dot" />}
              />
              <Area
                dataKey="opened"
                type="monotone"
                fill="url(#fillOpened)"
                stroke="var(--color-opened)"
                strokeWidth={2}
                isAnimationActive={animate}
              />
              <Area
                dataKey="ready"
                type="monotone"
                fill="url(#fillReady)"
                stroke="var(--color-ready)"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                isAnimationActive={animate}
              />
            </AreaChart>
          </ChartContainer>
        )}
        {points.length >= 2 && (
          <div aria-hidden="true" className="flex flex-wrap justify-center gap-x-5 gap-y-1 pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <svg width="20" height="6" viewBox="0 0 20 6"><line x1="0" y1="3" x2="20" y2="3" stroke="var(--chart-1)" strokeWidth="2.5" /></svg>
              {D.chart.opened}
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="20" height="6" viewBox="0 0 20 6"><line x1="0" y1="3" x2="20" y2="3" stroke="var(--chart-2)" strokeWidth="2.5" strokeDasharray="5 3" /></svg>
              {D.chart.ready}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
