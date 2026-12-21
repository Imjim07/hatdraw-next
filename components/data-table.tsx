"use client"

import * as React from "react"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  MailOpenIcon,
  MessageCircleIcon,
  SearchIcon,
} from "lucide-react"
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  FlexRender,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type SortingState,
} from "@tanstack/react-table"
import { cn } from "cn"

import { Badge } from "@/components/dashboard/ui/badge"
import { Button } from "@/components/dashboard/ui/button"
import { Input } from "@/components/dashboard/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/dashboard/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/dashboard/ui/tabs"
import { waLink } from "@/lib/config"
import { dashboard as D } from "@/lib/copy/dashboard"
import { STATUS_RANK, timeLabel } from "@/lib/dashboard/status"
import type { PersonRow, PersonStatus } from "@/lib/dashboard/types"

const P = D.people

// Only what this table uses: filtering (tabs and search) and sorting (by status).
const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const columnHelper = createColumnHelper<typeof features, PersonRow>()

type Tab = "all" | "notOpened" | "notReady" | "ready"
const TABS: Tab[] = ["all", "notOpened", "notReady", "ready"]
const inTab = (s: PersonStatus, t: Tab) =>
  t === "all" || (t === "notOpened" ? s === "sent" : t === "notReady" ? s !== "ready" : s === "ready")

/** Sent, Opened or Gift ready: always an icon and a word, never colour alone. */
export function StatusBadge({ status }: { status: PersonStatus }) {
  if (status === "ready")
    return (
      <Badge className="border-transparent bg-pine text-white">
        <CircleCheckIcon aria-hidden="true" />
        {P.status.ready}
      </Badge>
    )
  if (status === "opened")
    return (
      <Badge variant="secondary" className="border-primary/25">
        <MailOpenIcon aria-hidden="true" />
        {P.status.opened}
      </Badge>
    )
  return (
    <Badge variant="outline" className="bg-muted text-muted-foreground">
      <CircleDashedIcon aria-hidden="true" />
      {P.status.sent}
    </Badge>
  )
}

/** A WhatsApp message to send yourself (wa.me with no number: you pick the chat). Nothing
 *  goes through Kádàrá's servers. */
function Nudge({ person, day, namesHere, className }: { person: PersonRow; day: string; namesHere: boolean; className?: string }) {
  if (person.status === "ready") return <span className="inline-flex h-11 items-center text-sm text-muted-foreground">{P.allSet}</span>
  const name = namesHere ? person.name : null
  const text = person.status === "sent" ? P.nudgeOpen(name, day) : P.nudgeReady(name, day)
  return (
    <Button asChild variant="outline" size="sm" className={className}>
      <a href={waLink(text)} target="_blank" rel="noopener noreferrer" aria-label={P.nudgeFor(person.name)}>
        <MessageCircleIcon aria-hidden="true" />
        {P.nudge}
      </a>
    </Button>
  )
}

const When = ({ iso }: { iso: string | null }) =>
  iso ? <span className="tabular-nums">{timeLabel(iso)}</span> : <span className="text-muted-foreground">{P.notYet}</span>

/** Everyone in the draw, by their place in the list: who has opened their link, who has their
 *  gift, and a nudge for the rest. A table from 640px, a stacked list below. */
export function DataTable({
  rows,
  day,
  namesHere,
  updated,
}: {
  rows: PersonRow[]
  /** gift day, "Sat, 27 Dec", for the nudge; "" when there's none */
  day: string
  /** false when the names are on another device (rows read "Person 1", "Person 2"…) */
  namesHere: boolean
  /** "Updated 14:05", or "" */
  updated: string
}) {
  const [tab, setTab] = React.useState<Tab>("all")
  const [query, setQuery] = React.useState("")
  const [sorting, setSorting] = React.useState<SortingState>([])

  const columnFilters = React.useMemo<ColumnFiltersState>(
    () => [
      ...(tab !== "all" ? [{ id: "status", value: tab }] : []),
      ...(query.trim() ? [{ id: "name", value: query.trim() }] : []),
    ],
    [tab, query]
  )

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("i", {
          id: "n",
          header: () => <span>{P.cols.n}</span>,
          cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.i + 1}</span>,
          enableSorting: false,
          enableColumnFilter: false,
        }),
        columnHelper.accessor("name", {
          header: P.cols.name,
          cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
          filterFn: filterFn_includesString,
          enableSorting: false,
        }),
        columnHelper.accessor("status", {
          header: ({ column }) => {
            const dir = column.getIsSorted()
            const Icon = dir === "asc" ? ArrowUpIcon : dir === "desc" ? ArrowDownIcon : ArrowUpDownIcon
            return (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-3 font-medium"
                onClick={column.getToggleSortingHandler()}
                title={P.sortStatus}
              >
                {P.cols.status}
                <Icon className="text-muted-foreground" aria-hidden="true" />
              </Button>
            )
          },
          cell: ({ row }) => <StatusBadge status={row.original.status} />,
          filterFn: (row, _id, value) => inTab(row.original.status, value as Tab),
          sortFn: (a, b) => STATUS_RANK[a.original.status] - STATUS_RANK[b.original.status],
        }),
        columnHelper.accessor("openedAt", {
          header: P.cols.opened,
          cell: ({ row }) => <When iso={row.original.openedAt} />,
          enableSorting: false,
          enableColumnFilter: false,
        }),
        columnHelper.accessor("readyAt", {
          header: P.cols.ready,
          cell: ({ row }) => <When iso={row.original.readyAt} />,
          enableSorting: false,
          enableColumnFilter: false,
        }),
        columnHelper.display({
          id: "action",
          header: () => <span>{P.cols.action}</span>,
          cell: ({ row }) => <Nudge person={row.original} day={day} namesHere={namesHere} />,
        }),
      ]),
    [day, namesHere]
  )

  const table = useTable({
    features,
    data: rows,
    columns,
    state: { sorting, columnFilters },
    onSortingChange: setSorting,
    getRowId: (row) => String(row.i),
  })

  const shown = table.getRowModel().rows
  const count = (t: Tab) => rows.filter((r) => inTab(r.status, t)).length
  const sortedBy = sorting[0]?.desc ? "descending" : sorting.length ? "ascending" : "none"

  return (
    <section id="people" tabIndex={-1} aria-labelledby="people-h" className="flex scroll-mt-20 flex-col gap-4 px-4 outline-none lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="people-h" className="font-display text-xl font-semibold">
          {P.heading}
        </h2>
        <p className="text-xs text-muted-foreground">
          {P.live}
          {updated && <> · {updated}</>}
        </p>
      </div>
      {!namesHere && (
        <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">{P.namesElsewhere}</p>
      )}
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="gap-4">
        <div className="flex flex-col gap-3 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between">
          <TabsList aria-label={P.filter} className="grid h-auto! w-full grid-cols-2 gap-1 sm:flex sm:w-fit">
            {TABS.map((t) => (
              <TabsTrigger key={t} value={t} className="min-h-11 gap-2 px-3">
                {P.tabs[t]}
                <span className="rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{count(t)}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="relative w-full @3xl/main:max-w-64">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={P.search}
              aria-label={P.search}
              className="pl-9"
              autoComplete="off"
            />
          </div>
        </div>
        <TabsContent value={tab} className="flex flex-col gap-3">
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {P.shown(shown.length, rows.length)}
          </p>
          {shown.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              {rows.length ? P.noMatch : P.none}
            </p>
          ) : (
            <>
              {/* 640px and up: the table */}
              <div className="hidden overflow-hidden rounded-lg border sm:block">
                <Table>
                  <TableHeader className="bg-muted">
                    {table.getHeaderGroups().map((group) => (
                      <TableRow key={group.id}>
                        {group.headers.map((header) => (
                          <TableHead
                            key={header.id}
                            scope="col"
                            aria-sort={header.column.id === "status" ? sortedBy : undefined}
                            className={cn(header.column.id === "n" && "w-12", header.column.id === "action" && "text-right")}
                          >
                            {header.isPlaceholder ? null : <FlexRender header={header} />}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {shown.map((row) => (
                      <TableRow key={row.id}>
                        {row.getAllCells().map((cell) =>
                          cell.column.id === "name" ? (
                            <th key={cell.id} scope="row" className="p-2 text-left align-middle font-normal whitespace-nowrap">
                              <FlexRender cell={cell} />
                            </th>
                          ) : (
                            <TableCell key={cell.id} className={cn(cell.column.id === "action" && "text-right")}>
                              <FlexRender cell={cell} />
                            </TableCell>
                          )
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {/* Phones: one card per person */}
              <ul className="flex flex-col gap-2 sm:hidden">
                {shown.map(({ original: p }) => (
                  <li key={p.i} className="flex flex-col gap-3 rounded-lg border bg-card p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 font-medium">
                        <span className="mr-2 text-sm text-muted-foreground tabular-nums">{p.i + 1}</span>
                        <span className="break-words">{p.name}</span>
                      </p>
                      <StatusBadge status={p.status} />
                    </div>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <dt className="text-xs text-muted-foreground">{P.cols.opened}</dt>
                        <dd><When iso={p.openedAt} /></dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{P.cols.ready}</dt>
                        <dd><When iso={p.readyAt} /></dd>
                      </div>
                    </dl>
                    {p.status !== "ready" && <Nudge person={p} day={day} namesHere={namesHere} className="w-full" />}
                  </li>
                ))}
              </ul>
            </>
          )}
        </TabsContent>
      </Tabs>
    </section>
  )
}
