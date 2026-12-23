"use client"

import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/dashboard/ui/button"
import { common } from "@/lib/copy/common"
import { THEME_KEY } from "@/lib/theme-key"
import { useTheme } from "@/lib/theme"

/** The site's light/dark switch, as a dashboard button. The icon is picked by CSS (moon on the
 *  light page, sun on the dark one) so it's right from the first paint. */
export function ThemeToggle() {
  const dark = useTheme() === "dark"
  const flip = () => {
    const next = dark ? "light" : "dark"
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {}
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={flip}
      aria-label={dark ? common.theme.toLight : common.theme.toDark}
    >
      <MoonIcon className="dark:hidden" aria-hidden="true" />
      <SunIcon className="hidden dark:block" aria-hidden="true" />
    </Button>
  )
}
