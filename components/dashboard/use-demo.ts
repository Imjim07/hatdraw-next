"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

import type { demoDraw } from "@/lib/dashboard/mock"

const nothing = () => () => {}

/** True only in development with ?demo=1 in the URL: the dashboard then shows a made-up
 *  24-person draw (lib/dashboard/mock.ts), to design and check it without a real draw. */
export function useDemoFlag(): boolean {
  return useSyncExternalStore(
    nothing,
    () => process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).get("demo") === "1",
    () => false
  )
}

/** The demo draw, loaded on demand (never part of a production bundle: the import sits
 *  behind the NODE_ENV check, which the build replaces with false). */
export function useDemoDraw(on: boolean): ReturnType<typeof demoDraw> | null {
  const [demo, setDemo] = useState<ReturnType<typeof demoDraw> | null>(null)
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !on) return
    let live = true
    import("@/lib/dashboard/mock").then((m) => {
      if (live) setDemo(m.demoDraw(new Date()))
    })
    return () => {
      live = false
    }
  }, [on])
  return on ? demo : null
}
