"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import {
  SIDEBAR_STORAGE_KEY,
  SidebarInset,
  SidebarProvider,
} from "@/components/dashboard/ui/sidebar"
import type { SavedDraw } from "@/lib/dashboard/saved"

/** The block's page frame: the sidebar (a sheet on phones) beside the inset main area.
 *  Only rendered in the browser (it needs the draws saved on this device). */
export function DashboardFrame({
  draws,
  current,
  demo = false,
  children,
}: {
  draws: SavedDraw[]
  current: SavedDraw | null
  demo?: boolean
  children: ReactNode
}) {
  // Open or closed as left last time (the sidebar primitive saves it).
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "false"
    } catch {
      return true
    }
  })

  // Menus, dialogs and the phone sheet render into <body>, outside the page's .kdr-dash
  // wrapper: give <body> the class too while the dashboard is open, for the scoped reset.
  useEffect(() => {
    document.body.classList.add("kdr-dash")
    return () => document.body.classList.remove("kdr-dash")
  }, [])

  return (
    <SidebarProvider
      open={open}
      onOpenChange={setOpen}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 16)",
        } as CSSProperties
      }
    >
      <AppSidebar variant="inset" draws={draws} current={current} demo={demo} />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  )
}
