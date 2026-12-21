"use client"

import type { MouseEvent } from "react"
import {
  CalendarDaysIcon,
  GiftIcon,
  LayoutDashboardIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/dashboard/ui/sidebar"
import { dashboard as D } from "@/lib/copy/dashboard"
import type { SavedDraw } from "@/lib/dashboard/saved"

/** The open draw's sections. The first three scroll the page; Gift ideas opens the Gift
 *  Finder at the draw's budget (a full page load: it's the main site). */
export function NavMain({ draw }: { draw: SavedDraw }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const sections: { id: string; title: string; icon: LucideIcon }[] = [
    { id: "overview", title: D.nav.overview, icon: LayoutDashboardIcon },
    { id: "people", title: D.nav.people, icon: UsersIcon },
    { id: "event", title: D.nav.event, icon: CalendarDaysIcon },
  ]

  // Scrolls to the section and moves focus there. On a phone the menu sheet closes first
  // and hands focus back to the menu button as it goes (300ms), so focus moves after it.
  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const move = () => {
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
      el.focus({ preventScroll: true })
    }
    if (isMobile) {
      setOpenMobile(false)
      window.setTimeout(move, 350)
    } else move()
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{D.nav.sections}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {sections.map((s) => (
            <SidebarMenuItem key={s.id}>
              <SidebarMenuButton asChild tooltip={s.title}>
                <a href={`#${s.id}`} onClick={(e) => go(e, s.id)}>
                  <s.icon aria-hidden="true" />
                  <span>{s.title}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={D.nav.ideas}>
              <a href={draw.budget ? `/gifts?max=${draw.budget}` : "/gifts"}>
                <GiftIcon aria-hidden="true" />
                <span>{D.nav.ideas}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
