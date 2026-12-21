"use client"

import * as React from "react"
import Link from "next/link"
import { EllipsisIcon, FolderOpenIcon, Gift, Trash2Icon } from "lucide-react"

import { RemoveDrawDialog } from "@/components/dashboard/remove-draw"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/dashboard/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/dashboard/ui/sidebar"
import { dashboard as D } from "@/lib/copy/dashboard"
import { giftDayLabel } from "@/lib/dashboard/status"
import type { SavedDraw } from "@/lib/dashboard/saved"

/** "Your draws": every draw saved on this device (the block's Documents list). */
export function NavDraws({ draws, current }: { draws: SavedDraw[]; current: string | null }) {
  const { isMobile } = useSidebar()
  const [removing, setRemoving] = React.useState<string | null>(null)

  if (!draws.length) return null
  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{D.draws.heading}</SidebarGroupLabel>
      <SidebarMenu>
        {draws.map((d) => {
          const name = d.eventName || D.draws.untitled
          return (
            <SidebarMenuItem key={d.drawId}>
              <SidebarMenuButton asChild isActive={d.drawId === current} size="lg">
                <Link
                  href={`/dashboard/${d.drawId}`}
                  aria-current={d.drawId === current ? "page" : undefined}
                >
                  <Gift aria-hidden="true" />
                  <span className="grid min-w-0 leading-tight">
                    <span className="truncate">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {giftDayLabel(d.giftDate) || D.draws.noDate}
                    </span>
                  </span>
                </Link>
              </SidebarMenuButton>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuAction
                    showOnHover
                    className="rounded-sm data-[state=open]:bg-accent"
                  >
                    <EllipsisIcon aria-hidden="true" />
                    <span className="sr-only">{D.draws.more(name)}</span>
                  </SidebarMenuAction>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-56 rounded-lg"
                  side={isMobile ? "bottom" : "right"}
                  align={isMobile ? "end" : "start"}
                >
                  <DropdownMenuItem asChild>
                    <Link href={`/dashboard/${d.drawId}`}>
                      <FolderOpenIcon aria-hidden="true" />
                      <span>{D.draws.open}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setRemoving(d.drawId)}
                  >
                    <Trash2Icon aria-hidden="true" />
                    <span>{D.draws.remove}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
      {removing && (
        <RemoveDrawDialog
          drawId={removing}
          open
          onOpenChange={(o) => !o && setRemoving(null)}
          current={removing === current}
        />
      )}
    </SidebarGroup>
  )
}
