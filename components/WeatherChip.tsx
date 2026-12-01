"use client";
import { useWeather } from "./WeatherContext";
import { MODE_LABEL } from "@/lib/weather";
import { weather } from "@/lib/copy/weather";

export default function WeatherChip() {
  const { real, info, preview, letSnow, setLetSnow, christmas } = useWeather();
  if (!real) return null; // weather unknown: nothing to show
  // Hidden on phones (CSS, .wx-chip at max-width 600px). Near Christmas it already snows: no toggle.
  const m = MODE_LABEL[real];
  const where = !preview && info?.city ? ` · ${info.city}` : "";
  const temp = !preview && typeof info?.temp === "number" ? ` ${info.temp}°` : "";
  const snowing = christmas || letSnow;
  const showToggle = real !== "snow" && !christmas;

  return (
    <div className="wx-chip" title={weather.title}>
      <span>{snowing ? weather.snowing : `${m.icon} ${m.label}${temp}${where}`}{preview && weather.preview}</span>
      {showToggle && (
        <button onClick={() => setLetSnow(!letSnow)} aria-pressed={letSnow}>
          {letSnow ? weather.real : weather.letSnow}
        </button>
      )}
    </div>
  );
}
