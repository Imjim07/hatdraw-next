import { GiftIcon, PlusIcon } from "lucide-react"

import { Button } from "@/components/dashboard/ui/button"
import { Skeleton } from "@/components/dashboard/ui/skeleton"
import { dashboard as D } from "@/lib/copy/dashboard"

/** While the dashboard opens: the page's shape, so nothing jumps when it arrives. */
export function DashboardLoading({ full = true }: { full?: boolean }) {
  const body = (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6" aria-busy="true">
      <p className="sr-only" role="status">{D.states.loading}</p>
      <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="px-4 lg:px-6">
        <Skeleton className="h-72 rounded-xl" />
      </div>
      <div className="px-4 lg:px-6">
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  )
  if (!full) return body
  return (
    <div className="min-h-svh bg-background md:m-2 md:rounded-xl">
      <div className="flex h-16 items-center gap-3 border-b px-4 lg:px-6">
        <Skeleton className="size-9 rounded-md" />
        <Skeleton className="h-5 w-48" />
      </div>
      {body}
    </div>
  )
}

/** A message in the middle of the page with one way forward. */
export function Notice({
  title,
  text,
  action,
}: {
  title: string
  text: string
  action: { href: string; label: string; icon?: "new" | "list" }
}) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <GiftIcon className="size-6" aria-hidden="true" />
        </span>
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        <p className="text-muted-foreground">{text}</p>
        <Button asChild size="lg">
          <a href={action.href}>
            {action.icon === "new" && <PlusIcon aria-hidden="true" />}
            {action.label}
          </a>
        </Button>
      </div>
    </div>
  )
}

/** No draws saved on this device. */
export function EmptyDraws() {
  return <Notice title={D.empty.title} text={D.empty.text} action={{ href: "/draw", label: D.empty.cta, icon: "new" }} />
}
