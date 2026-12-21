"use client"

import * as React from "react"
import { PlusIcon, SmartphoneIcon, Trash2Icon } from "lucide-react"

import { NavDraws } from "@/components/nav-draws"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { RemoveDrawDialog } from "@/components/dashboard/remove-draw"
import { Button } from "@/components/dashboard/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/dashboard/ui/sidebar"
import { BRAND } from "@/lib/brand"
import { dashboard as D } from "@/lib/copy/dashboard"
import type { SavedDraw } from "@/lib/dashboard/saved"

// Links out of the dashboard (home, New Secret Santa, help, privacy) are plain <a>, never
// next/link: the dashboard's stylesheet must not follow the organiser onto the rest of the site.
export function AppSidebar({
  draws,
  current,
  demo = false,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  draws: SavedDraw[]
  current: SavedDraw | null
  demo?: boolean
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load on purpose (see above) */}
              <a href="/" aria-label={D.nav.home}>
                <span className="font-display text-xl font-semibold tracking-tight text-primary">
                  {BRAND.display}
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
            >
              <a href="/draw">
                <PlusIcon aria-hidden="true" />
                <span>{D.nav.newDraw}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {current && <NavMain draw={current} />}
        <NavDraws draws={draws} current={current?.drawId ?? null} />
        <NavSecondary className="mt-auto" />
      </SidebarContent>
      {current && !demo && (
        <SidebarFooter>
          <SavedOnDevice draw={current} />
        </SidebarFooter>
      )}
    </Sidebar>
  )
}

/** Where the block had the signed-in user: there's no account, the draw lives on this device. */
function SavedOnDevice({ draw }: { draw: SavedDraw }) {
  const [confirm, setConfirm] = React.useState(false)
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-2">
      <div className="flex items-start gap-2 px-2 pt-1">
        <SmartphoneIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div className="grid text-sm leading-tight">
          <span className="font-medium">{D.device.saved}</span>
          <span className="text-xs text-muted-foreground">{D.device.note}</span>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-start text-destructive hover:text-destructive"
        onClick={() => setConfirm(true)}
      >
        <Trash2Icon aria-hidden="true" />
        {D.device.remove}
      </Button>
      <RemoveDrawDialog drawId={draw.drawId} open={confirm} onOpenChange={setConfirm} current />
    </div>
  )
}
