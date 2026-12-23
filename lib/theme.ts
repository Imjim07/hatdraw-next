"use client";
import { useSyncExternalStore } from "react";
import { COLORS } from "./brand";

// Light or dark, as the CSS sees it: an explicit choice on <html> (data-theme="dark"|"light",
// or class "dark"|"light", whichever the toggle sets) wins; otherwise the device setting.
// For components that draw colours in JS (canvas, WebGL) and can't read CSS variables.
export type Theme = "light" | "dark";

export { THEME_KEY } from "./theme-key";

export function currentTheme(): Theme {
  const el = document.documentElement;
  // What the page actually shows: over Christmas the landing page and the Gift Finder are night
  // (dark colours) unless light was chosen, whatever the device's setting (app/globals.css).
  const cloud = getComputedStyle(el).getPropertyValue("--cloud").trim().toLowerCase();
  if (cloud === COLORS.ink.toLowerCase()) return "dark";
  if (cloud === COLORS.cloud.toLowerCase()) return "light";
  const set = el.dataset.theme || (el.classList.contains("dark") ? "dark" : el.classList.contains("light") ? "light" : "");
  if (set === "dark" || set === "light") return set;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onChange);
  return () => { mo.disconnect(); mq.removeEventListener("change", onChange); };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}
