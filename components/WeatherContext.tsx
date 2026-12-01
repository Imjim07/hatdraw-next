"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MODES, christmasIsClose, type Mode, type WeatherInfo } from "@/lib/weather";

type Ctx = {
  mode: Mode | null; // what's on screen (null: nothing)
  christmas: boolean; // the run-up to Christmas: it snows everywhere
  real: Mode | null; // what the weather actually is (or ?wx= preview)
  info: WeatherInfo | null;
  preview: boolean;
  letSnow: boolean;
  setLetSnow: (b: boolean) => void;
};

const WeatherCtx = createContext<Ctx | null>(null);
const CACHE_KEY = "hd-wx", SNOW_KEY = "hd-snow", TTL = 30 * 60 * 1000;

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [info, setInfo] = useState<WeatherInfo | null>(null);
  const [forced, setForced] = useState<Mode | null>(null);
  const [letSnow, setLetSnowState] = useState(false);
  const [christmas, setChristmas] = useState(false);
  // Phones have no weather chip, so no "Let it snow" either: a choice saved on a bigger screen doesn't apply.
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 600px)");
    const on = () => setPhone(mq.matches);
    on(); mq.addEventListener("change", on);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only date, read once after hydration
    setChristmas(christmasIsClose(new Date()));
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    // ?wx=rain etc. previews any scene (handy for design review & marketing videos)
    const wx = new URLSearchParams(window.location.search).get("wx") as Mode | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, read once after hydration
    if (wx && MODES.includes(wx)) setForced(wx);
    try { setLetSnowState(localStorage.getItem(SNOW_KEY) === "1"); } catch {}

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

  const setLetSnow = useCallback((b: boolean) => {
    setLetSnowState(b);
    try { localStorage.setItem(SNOW_KEY, b ? "1" : "0"); } catch {}
  }, []);

  const real = forced ?? info?.mode ?? null;
  // Snow near Christmas (everywhere), or when chosen (not on phones), or when it really snows.
  // Otherwise the real weather; unknown weather outside Christmas: no scene at all.
  const mode: Mode | null = forced ?? (christmas || (letSnow && !phone) ? "snow" : real);

  return (
    <WeatherCtx.Provider value={{ mode, christmas, real, info, preview: !!forced, letSnow, setLetSnow }}>
      {children}
    </WeatherCtx.Provider>
  );
}

export function useWeather() {
  const c = useContext(WeatherCtx);
  if (!c) throw new Error("useWeather must be used inside <WeatherProvider>");
  return c;
}
