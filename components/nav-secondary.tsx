"use client"

import * as React from "react"
import { ArrowLeftIcon, LifeBuoyIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/dashboard/ui/sidebar"
import { SUPPORT_EMAIL, mailto } from "@/lib/brand"
import { dashboard as D } from "@/lib/copy/dashboard"

const items: { title: string; url: string; icon: LucideIcon }[] = [
  { title: D.links.help, url: mailto(SUPPORT_EMAIL), icon: LifeBuoyIcon },
  { title: D.links.privacy, url: "/privacy", icon: ShieldCheckIcon },
  { title: D.links.back, url: "/", icon: ArrowLeftIcon },
]

/** Help, privacy and the way back to the site (full page loads, see app-sidebar.tsx). */
export function NavSecondary(props: React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  return (
    <SidebarGroup aria-label={D.links.heading} {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <a href={item.url}>
                  <item.icon aria-hidden="true" />
                  <span>{item.title}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
