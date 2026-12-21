"use client"

import { useRouter } from "next/navigation"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/dashboard/ui/alert-dialog"
import { dashboard as D } from "@/lib/copy/dashboard"
import { removeDraw } from "@/lib/dashboard/saved"

/** "Remove from this device?" The links already sent keep working; only this device forgets
 *  the draw. Removing the draw that's open goes back to the list. */
export function RemoveDrawDialog({
  drawId,
  open,
  onOpenChange,
  current,
}: {
  drawId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  current: boolean
}) {
  const router = useRouter()
  const remove = () => {
    removeDraw(drawId)
    if (current) router.push("/dashboard")
  }
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{D.device.confirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>{D.device.confirmText}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{D.device.cancel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove}>
            {D.device.confirmYes}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
