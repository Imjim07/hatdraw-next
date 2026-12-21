"use client"

import * as React from "react"
import { MegaphoneIcon } from "lucide-react"

import { copyText } from "@/components/dashboard/copy-text"
import { ThemeToggle } from "@/components/dashboard/theme-toggle"
import { Button } from "@/components/dashboard/ui/button"
import { Separator } from "@/components/dashboard/ui/separator"
import { SidebarTrigger } from "@/components/dashboard/ui/sidebar"
import { dashboard as D } from "@/lib/copy/dashboard"
import { giftDayLabel } from "@/lib/dashboard/status"
import type { SavedDraw } from "@/lib/dashboard/saved"

/** The block's site-header, for one draw: the event as the title, its day and place, a
 *  reminder to paste in the group chat, and the light/dark switch. Named dashboard-header so
 *  it's never mistaken for the site's own navbar (components/SiteHeader.tsx). */
export function DashboardHeader({ draw }: { draw: SavedDraw | null }) {
  const [said, setSaid] = React.useState("")
  const timer = React.useRef<number>(0)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const day = draw ? giftDayLabel(draw.giftDate) : ""
  const sub = draw ? [day || D.header.noDate, draw.place].filter(Boolean).join(" · ") : ""

  const share = async () => {
    const ok = await copyText(D.header.reminder(day))
    setSaid(ok ? D.header.copied : D.header.couldntCopy)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaid(""), 4000)
  }

  return (
    <header className="sticky top-0 z-20 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/90 backdrop-blur-sm transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) md:rounded-t-xl">
      <div className="flex w-full min-w-0 items-center gap-1 px-2 sm:px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-1 data-[orientation=vertical]:h-5 sm:mx-2"
        />
        <div className="grid min-w-0 flex-1 leading-tight">
          <h1 className="truncate font-display text-base font-semibold sm:text-lg">
            {draw ? draw.eventName || D.header.untitled : D.list.title}
          </h1>
          {sub && <p className="truncate text-xs text-muted-foreground sm:text-sm">{sub}</p>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {draw && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-w-11"
              onClick={share}
              title={D.header.shareLabel}
            >
              <MegaphoneIcon aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{D.header.share}</span>
            </Button>
          )}
          <ThemeToggle />
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
      {said && (
        <p
          aria-hidden="true"
          className="absolute top-full right-2 z-30 mt-2 max-w-[calc(100%-1rem)] rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground shadow-md sm:right-6"
        >
          {said}
        </p>
      )}
    </header>
  )
}
