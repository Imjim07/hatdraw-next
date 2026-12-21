"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRightIcon, CalendarDaysIcon, MapPinIcon, UsersIcon } from "lucide-react"

import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardFrame } from "@/components/dashboard/frame"
import { DashboardLoading, EmptyDraws } from "@/components/dashboard/states"
import { useDemoDraw, useDemoFlag } from "@/components/dashboard/use-demo"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/dashboard/ui/card"
import { Button } from "@/components/dashboard/ui/button"
import { dashboard as D } from "@/lib/copy/dashboard"
import { giftDayLabel } from "@/lib/dashboard/status"
import { useSavedDraws } from "@/lib/dashboard/saved"

/** /dashboard: the draws saved on this device. With exactly one, it opens straight away. */
export function DrawsHome() {
  const saved = useSavedDraws()
  const demoOn = useDemoFlag()
  const demo = useDemoDraw(demoOn)
  const router = useRouter()

  const draws = saved === null || (demoOn && !demo) ? null : demo ? [demo.saved, ...saved] : saved
  const only = draws?.length === 1 ? draws[0].drawId : null

  React.useEffect(() => {
    if (only) router.replace(`/dashboard/${only}${demoOn ? "?demo=1" : ""}`)
  }, [only, demoOn, router])

  if (!draws || only) return <DashboardLoading />

  return (
    <DashboardFrame draws={draws} current={null}>
      <DashboardHeader draw={null} />
      {draws.length === 0 ? (
        <EmptyDraws />
      ) : (
        <div className="@container/main flex flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6">
          <p className="text-muted-foreground">{D.list.sub}</p>
          <ul className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-3">
            {draws.map((d) => {
              const name = d.eventName || D.draws.untitled
              const href = `/dashboard/${d.drawId}${demo && d.drawId === demo.saved.drawId ? "?demo=1" : ""}`
              return (
                <li key={d.drawId}>
                  <Card className="h-full gap-4 bg-linear-to-t from-primary/5 to-card shadow-xs dark:bg-card">
                    <CardHeader>
                      <CardTitle className="font-display text-lg">
                        <h2>{name}</h2>
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1.5">
                        <CalendarDaysIcon className="size-4" aria-hidden="true" />
                        {giftDayLabel(d.giftDate) || D.draws.noDate}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                      {d.place && (
                        <p className="flex items-center gap-1.5">
                          <MapPinIcon className="size-4" aria-hidden="true" />
                          {d.place}
                        </p>
                      )}
                      <p className="flex items-center gap-1.5">
                        <UsersIcon className="size-4" aria-hidden="true" />
                        {d.names.length ? D.list.people(d.names.length) : D.people.namesElsewhere}
                      </p>
                    </CardContent>
                    <CardFooter className="mt-auto">
                      <Button asChild variant="outline" className="w-full sm:w-auto">
                        <Link href={href} aria-label={D.list.openFor(name)}>
                          {D.list.open}
                          <ArrowRightIcon aria-hidden="true" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </DashboardFrame>
  )
}
