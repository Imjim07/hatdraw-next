"use client"

import * as React from "react"
import { CloudOffIcon, FlaskConicalIcon } from "lucide-react"

import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DashboardHeader } from "@/components/dashboard-header"
import { DataTable } from "@/components/data-table"
import { SectionCards } from "@/components/section-cards"
import { EventDetails } from "@/components/dashboard/event-details"
import { DashboardFrame } from "@/components/dashboard/frame"
import { DashboardLoading, Notice } from "@/components/dashboard/states"
import { useDemoDraw, useDemoFlag } from "@/components/dashboard/use-demo"
import { dashboard as D } from "@/lib/copy/dashboard"
import { cleanDraw, saveDraw, updateDraw, useSavedDraws, type SavedDraw } from "@/lib/dashboard/saved"
import { counts, giftDayLabel, peopleRows, progressByDay } from "@/lib/dashboard/status"
import type { Board } from "@/lib/dashboard/types"

const POLL_MS = 30_000
const KEY_IN_HASH = /^#k=([A-Za-z0-9_-]{32})$/
const KEY_TAKEN = "kdr-key-taken"

const keyInHash = () => KEY_IN_HASH.exec(window.location.hash)?.[1] ?? null
function onKeyTaken(onChange: () => void) {
  window.addEventListener(KEY_TAKEN, onChange)
  window.addEventListener("hashchange", onChange)
  return () => {
    window.removeEventListener(KEY_TAKEN, onChange)
    window.removeEventListener("hashchange", onChange)
  }
}

type Load =
  | { state: "loading" }
  | { state: "ok"; board: Board; at: number }
  | { state: "offline"; board: Board | null; at: number | null }
  | { state: "notFound" }

/** /dashboard/[drawId]: one draw. The names come from this device; the server gives only
 *  numbered statuses, fetched with the organiser's key and refreshed every 30 seconds while
 *  the page is on screen. Opened from "Open the dashboard on another device", the key
 *  arrives in the URL fragment (#k=…, never sent to the server); it's saved on this device
 *  and taken out of the address bar straight away. */
export function DrawDashboard({ params }: { params: Promise<{ drawId: string }> }) {
  const { drawId } = React.use(params)
  const saved = useSavedDraws()
  const demoOn = useDemoFlag()
  const demo = useDemoDraw(demoOn)

  // The key in the address (#k=…), read in the browser only (the server never sees the
  // fragment). Saved on this device once the saved list has loaded, then taken out of the
  // address bar; null from then on.
  const hashKey = React.useSyncExternalStore(onKeyTaken, keyInHash, () => null)
  React.useEffect(() => {
    if (!hashKey || !saved) return
    const have = saved.find((d) => d.drawId === drawId)
    if (!have) {
      const d = cleanDraw({ drawId, organiserKey: hashKey, eventName: "", budget: "", giftDate: "", place: "", names: [], createdAt: "", plan: null })
      if (d) saveDraw(d)
    } else if (have.organiserKey !== hashKey) {
      updateDraw(drawId, { organiserKey: hashKey })
    }
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)
    window.dispatchEvent(new Event(KEY_TAKEN))
  }, [hashKey, saved, drawId])

  if (saved === null || (demoOn && !demo)) return <DashboardLoading />

  const draws = demo ? [demo.saved, ...saved] : saved
  const current = draws.find((d) => d.drawId === drawId) ?? null

  if (!current) {
    // Being saved from the link's #k= (the effect above), or simply not on this device.
    if (hashKey) return <DashboardLoading />
    return (
      <DashboardFrame draws={draws} current={null}>
        <DashboardHeader draw={null} />
        <Notice
          title={D.states.notHere}
          text={D.empty.text}
          action={draws.length ? { href: "/dashboard", label: D.states.back } : { href: "/draw", label: D.empty.cta, icon: "new" }}
        />
      </DashboardFrame>
    )
  }

  const isDemo = !!demo && current.drawId === demo.saved.drawId
  return (
    <DashboardFrame draws={draws} current={current} demo={isDemo}>
      <DashboardHeader draw={current} />
      {isDemo ? (
        <DrawBody key="demo" draw={current} load={{ state: "ok", board: demo.board, at: demo.at }} demo />
      ) : (
        <LiveDraw key={current.drawId} draw={current} />
      )}
    </DashboardFrame>
  )
}

/** Fetches the draw's statuses now, then every 30 seconds while the page is visible
 *  (and straight away when it becomes visible again). */
function LiveDraw({ draw }: { draw: SavedDraw }) {
  const [load, setLoad] = React.useState<Load>({ state: "loading" })
  const { drawId, organiserKey } = draw

  React.useEffect(() => {
    if (!organiserKey) return
    let stopped = false
    let timer = 0
    let ctrl: AbortController | null = null

    const run = async () => {
      window.clearTimeout(timer)
      ctrl?.abort()
      ctrl = new AbortController()
      try {
        const r = await fetch(`/api/dashboard/${drawId}`, {
          headers: { "x-organiser-key": organiserKey },
          cache: "no-store",
          signal: ctrl.signal,
        })
        if (stopped) return
        if (r.status === 404) {
          setLoad({ state: "notFound" })
          return // a wrong key or a deleted draw: no point asking again
        }
        const j = await r.json()
        if (!r.ok || !j?.ok) throw new Error("bad response")
        setLoad({ state: "ok", board: { people: j.people, createdAt: j.createdAt, statuses: j.statuses }, at: Date.now() })
      } catch (e) {
        if (stopped || (e instanceof DOMException && e.name === "AbortError")) return
        setLoad((l) => (l.state === "ok" || l.state === "offline" ? { state: "offline", board: l.board, at: l.at } : { state: "offline", board: null, at: null }))
      }
      if (!stopped && document.visibilityState === "visible") timer = window.setTimeout(run, POLL_MS)
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void run()
      else window.clearTimeout(timer)
    }

    void run()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      ctrl?.abort()
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [drawId, organiserKey])

  if (!organiserKey || load.state === "notFound")
    return <Notice title={D.states.notFoundTitle} text={D.states.notFound} action={{ href: "/dashboard", label: D.states.back }} />
  return <DrawBody draw={draw} load={load} />
}

/** Cards, chart, event details and people, as the block lays them out. */
function DrawBody({ draw, load, demo = false }: { draw: SavedDraw; load: Load; demo?: boolean }) {
  const board = load.state === "ok" || load.state === "offline" ? load.board : null
  const at = load.state === "ok" || load.state === "offline" ? load.at : null

  if (!board || !at) {
    if (load.state === "offline")
      return <Notice title={D.states.offlineTitle} text={D.states.offlineText} action={{ href: `/dashboard/${draw.drawId}`, label: D.states.retry }} />
    return <DashboardLoading full={false} />
  }

  const now = new Date(at)
  const rows = peopleRows(board, draw.names, D.people.person)
  const c = counts(rows)
  const day = giftDayLabel(draw.giftDate)
  const updated = D.people.updated(
    now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })
  )
  const save = (patch: Partial<SavedDraw>) => {
    if (!demo) updateDraw(draw.drawId, patch)
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="@container/main flex flex-1 flex-col gap-2">
        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          {demo && (
            <Banner icon="demo">{D.states.example}</Banner>
          )}
          {load.state === "offline" && <Banner icon="offline">{D.states.offline}</Banner>}
          <SectionCards draw={draw} counts={c} createdAt={board.createdAt || draw.createdAt} now={now} />
          <div className="px-4 lg:px-6">
            <ChartAreaInteractive points={progressByDay(board, now)} total={board.people} />
          </div>
          <div className="px-4 lg:px-6">
            <EventDetails draw={draw} people={board.people} onSave={save} />
          </div>
          <DataTable rows={rows} day={day} namesHere={draw.names.length > 0} updated={updated} />
        </div>
      </div>
    </div>
  )
}

function Banner({ icon, children }: { icon: "demo" | "offline"; children: React.ReactNode }) {
  const Icon = icon === "demo" ? FlaskConicalIcon : CloudOffIcon
  return (
    <div className="px-4 lg:px-6">
      <p role="status" className="flex items-center gap-2 rounded-lg border border-dashed bg-muted px-4 py-3 text-sm">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {children}
      </p>
    </div>
  )
}
