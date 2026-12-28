"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { MODES, christmasIsClose, type Mode, type WeatherInfo } from "@/lib/weather";

type Ctx = {
  mode: Mode | null; // what's on screen (null: nothing)
  christmas: boolean; // the run-up to Christmas: it snows everywhere
  real: Mode | null; // what the weather actually is (or ?wx= preview)
  info: WeatherInfo | null;
  preview: boolean;
};

const WeatherCtx = createContext<Ctx | null>(null);
const CACHE_KEY = "hd-wx", TTL = 30 * 60 * 1000;

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<WeatherInfo | null>(null);
  const [forced, setForced] = useState<Mode | null>(null);
  const [christmas, setChristmas] = useState(false);
  // The scene follows the visitor's weather on its own (there is no switch).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only date, read once after hydration
    setChristmas(christmasIsClose(new Date()));
  }, []);

  useEffect(() => {
    // ?wx=rain etc. previews any scene (handy for design review & marketing videos)
    const wx = new URLSearchParams(window.location.search).get("wx") as Mode | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, read once after hydration
    if (wx && MODES.includes(wx)) setForced(wx);

    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.t < TTL) { setInfo(c.info); return; }
    } catch {}
    fetch("/api/weather")
      .then((r) => r.json())
      .then((i: WeatherInfo) => {
        setInfo(i);
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), info: i })); } catch {}
      })
      .catch(() => setInfo({ mode: null }));
  }, []);

  const real = forced ?? info?.mode ?? null;
  // Snow near Christmas (everywhere); otherwise the real weather (snow when it really snows).
  // Unknown weather outside Christmas: no scene at all.
  const mode: Mode | null = forced ?? (christmas ? "snow" : real);

  return (
    <WeatherCtx.Provider value={{ mode, christmas, real, info, preview: !!forced }}>
      {children}
    </WeatherCtx.Provider>
  );
}

export function useWeather() {
  const c = useContext(WeatherCtx);
  if (!c) throw new Error("useWeather must be used inside <WeatherProvider>");
  return c;
}
