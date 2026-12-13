"use client";
// The Christmas night for pages other than the landing page (the Gift Finder, app/gifts/layout.tsx):
// 1–26 Dec (<html data-xmas>, set before paint) it adds the ❄ snowfall behind the content; the
// night colours and background come from app/globals.css. Loads nothing the rest of the year.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const WinterSky = dynamic(() => import("./WinterSky"), { ssr: false });

export default function WinterSnow() {
  const [xmas, setXmas] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint by the layout's script; read once after hydration
  useEffect(() => setXmas(document.documentElement.dataset.xmas !== undefined), []);
  return xmas ? <WinterSky /> : null;
}
