"use client";
// Toast: a short message that floats at the bottom of the screen for a few seconds
// ("Link copied", "Couldn't copy"), drawn as an Alert notification with an icon for its
// tone. Replaces the old dark pill. One at a time: a new message replaces the last.
// Phones: full width inside a 16px gutter, above the home bar. Tablets and up: centred,
// at most 400px wide.
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, IconCheck, IconError, IconInfo, IconWarn, type AlertVariant } from "./alert";

export type ToastTone = "success" | "error" | "info" | "warning";
export type ToastState = { text: string; tone: ToastTone; id: number } | null;

const ICONS = { success: <IconCheck />, error: <IconError />, info: <IconInfo />, warning: <IconWarn /> };

/** say(text, tone?) shows a toast; sayCopy(ok, done, failed) is for copy buttons. */
export function useToast(ms = 2600) {
  const [toast, setToast] = useState<ToastState>(null);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const say = useCallback((text: string, tone: ToastTone = "success") => {
    clearTimeout(t.current);
    setToast({ text, tone, id: Date.now() });
    // Errors stay a little longer: there's more to read and something to do about it.
    t.current = setTimeout(() => setToast(null), tone === "error" ? ms + 1400 : ms);
  }, [ms]);
  const sayCopy = useCallback((ok: boolean, done: string, failed: string) => (ok ? say(done) : say(failed, "error")), [say]);
  return { toast, say, sayCopy };
}

export function Toast({ toast }: { toast: ToastState }) {
  if (!toast) return null;
  const variant: AlertVariant = toast.tone;
  return (
    <div className="toast-dock">
      <Alert key={toast.id} isNotification variant={variant} icon={ICONS[toast.tone]} className="alert-in">
        {toast.text}
      </Alert>
    </div>
  );
}
