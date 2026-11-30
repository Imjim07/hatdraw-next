"use client";
// ConfirmAlert: an in-page "are you sure?" in place of the browser's confirm() pop-up
// (which shows the site's address as its title, can't be styled and blocks the page).
// A warning Alert with a title, the details and two buttons: the safe choice (Cancel)
// on the left, the action on the right. It takes focus when it opens so keyboard and
// screen-reader users land on it; Escape cancels and focus goes back to the button
// that opened it. Phones: the buttons go full width under the text; tablets and up:
// they sit at the right.
import { useEffect, useId, useRef } from "react";
import SpecularButton from "@/components/SpecularButton";
import { Alert, AlertContent, AlertDescription, AlertTitle, IconWarn } from "./alert";

type Props = {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmAlert({ title, description, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId(), descId = useId();
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => { if (opener?.isConnected) opener.focus(); };
  }, []);
  return (
    <Alert ref={ref} role="alertdialog" aria-labelledby={titleId} aria-describedby={description ? descId : undefined} tabIndex={-1}
      variant="warning" layout="complex" size="lg" icon={<IconWarn />} className="alert-in confirm-alert"
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onCancel(); } }}
      action={<>
        <SpecularButton className="btn btn-ghost btn-sm" onClick={onCancel}>{cancelLabel}</SpecularButton>
        <SpecularButton className="btn btn-primary btn-sm" onClick={onConfirm}>{confirmLabel}</SpecularButton>
      </>}>
      <AlertContent>
        <AlertTitle id={titleId}>{title}</AlertTitle>
        {description && <AlertDescription id={descId}>{description}</AlertDescription>}
      </AlertContent>
    </Alert>
  );
}
