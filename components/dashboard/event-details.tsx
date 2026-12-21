"use client"

import * as React from "react"
import { PencilIcon } from "lucide-react"

import { Button } from "@/components/dashboard/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/dashboard/ui/card"
import { Input } from "@/components/dashboard/ui/input"
import { naira } from "@/lib/config"
import { dashboard as D } from "@/lib/copy/dashboard"
import { giftDayLabel } from "@/lib/dashboard/status"
import type { SavedDraw } from "@/lib/dashboard/saved"

const E = D.event

type Patch = Pick<SavedDraw, "eventName" | "budget" | "giftDate" | "place">

/** The event as saved on this device. Edits stay here: the links already sent keep the
 *  details they were drawn with (they're sealed into each link). */
export function EventDetails({
  draw,
  people,
  onSave,
}: {
  draw: SavedDraw
  people: number
  onSave: (patch: Patch) => void
}) {
  const [editing, setEditing] = React.useState(false)
  const [said, setSaid] = React.useState("")
  const editButton = React.useRef<HTMLButtonElement>(null)
  const firstField = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (editing) firstField.current?.focus()
  }, [editing])

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? "").trim()
    onSave({
      eventName: get("eventName"),
      budget: get("budget").replace(/\D/g, ""),
      giftDate: get("giftDate"),
      place: get("place"),
    })
    setEditing(false)
    setSaid(E.saved)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  const cancel = () => {
    setEditing(false)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  const rows: [string, string][] = [
    [E.name, draw.eventName || E.none],
    [E.budget, draw.budget ? naira(draw.budget) : E.none],
    [E.date, giftDayLabel(draw.giftDate) || E.none],
    [E.place, draw.place || E.none],
    [E.people, String(people)],
  ]

  return (
    <section id="event" tabIndex={-1} aria-labelledby="event-h" className="scroll-mt-20 outline-none">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">
            <h2 id="event-h">{E.heading}</h2>
          </CardTitle>
          <CardDescription>{E.note}</CardDescription>
          {!editing && (
            <CardAction>
              <Button ref={editButton} type="button" variant="outline" size="sm" onClick={() => { setSaid(""); setEditing(true) }} aria-label={E.editLabel}>
                <PencilIcon aria-hidden="true" />
                {E.edit}
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {editing ? (
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <Field label={E.name}>
                <Input ref={firstField} name="eventName" defaultValue={draw.eventName} maxLength={60} autoComplete="off" />
              </Field>
              <Field label={E.budget} hint={E.budgetHint}>
                <Input name="budget" defaultValue={draw.budget} inputMode="numeric" pattern="[0-9]*" maxLength={9} autoComplete="off" />
              </Field>
              <Field label={E.date}>
                <Input name="giftDate" type="date" defaultValue={draw.giftDate} />
              </Field>
              <Field label={E.place}>
                <Input name="place" defaultValue={draw.place} maxLength={90} autoComplete="off" />
              </Field>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="submit">{E.save}</Button>
                <Button type="button" variant="ghost" onClick={cancel}>
                  {E.cancel}
                </Button>
              </div>
            </form>
          ) : (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm @5xl/main:grid-cols-5">
              {rows.map(([k, v], n) => (
                <div key={k} className={n === 0 ? "col-span-2 flex flex-col gap-0.5 @5xl/main:col-span-1" : "flex flex-col gap-0.5"}>
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="font-medium break-words">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground empty:hidden">
            {said}
          </p>
        </CardContent>
      </Card>
    </section>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactElement<{ id?: string; "aria-describedby"?: string }> }) {
  const id = React.useId()
  const hintId = `${id}-hint`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {React.cloneElement(children, { id, "aria-describedby": hint ? hintId : undefined })}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
