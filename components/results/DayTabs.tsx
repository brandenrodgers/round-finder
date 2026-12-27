"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { formatDate } from "@/lib/dates";
import { formatWeekdayAndDay, plural } from "@/lib/format";
import type { WeatherByDate, WeatherData } from "@/lib/weather";
import WeatherIcon from "./WeatherIcon";

function Forecast({ weather, full = false }: { weather: WeatherData | undefined; full?: boolean }) {
  if (!weather) return null;
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
      <WeatherIcon code={weather.wmoCode} sx={{ fontSize: 18 }} />
      {full ? (
        <span>
          {weather.condition}, {weather.high}° / {weather.low}° · {weather.precipChance}% rain ·{" "}
          {weather.windSpeed} mph wind
        </span>
      ) : (
        <span title={`${weather.condition}, ${weather.precipChance}% chance of rain, ${weather.windSpeed} mph wind`}>
          {weather.high}°
        </span>
      )}
    </Box>
  );
}

/**
 * The searched days with their forecast and how many tee times each has.
 * With several days it doubles as a filter; with one it is just a summary.
 */
export default function DayTabs({
  dates,
  selected,
  onSelect,
  counts,
  failed = [],
  weather,
}: {
  dates: string[];
  selected: string | null;
  onSelect: (day: string | null) => void;
  /** Tee times per date; a missing date is still loading. */
  counts: Record<string, number | undefined>;
  /** Dates whose request failed, so they don't look like they are still loading. */
  failed?: string[];
  weather: WeatherByDate;
}) {
  if (dates.length === 1) {
    const [date] = dates;
    return (
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", minHeight: 24 }}
      >
        <Box component="span" sx={{ fontWeight: 600, color: "text.primary" }}>
          {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
        </Box>
        <Forecast weather={weather[date]} full />
      </Typography>
    );
  }

  const pending = dates.some((date) => counts[date] === undefined && !failed.includes(date));
  const total = pending ? undefined : dates.reduce((sum, date) => sum + (counts[date] ?? 0), 0);

  const tabs: Array<{ key: string | null; label: string; count: number | undefined; date?: string }> = [
    { key: null, label: "All days", count: total },
    ...dates.map((date) => ({ key: date, label: formatWeekdayAndDay(date), count: counts[date], date })),
  ];

  return (
    <Box
      role="tablist"
      aria-label="Days"
      sx={{
        display: "flex",
        gap: 1,
        overflowX: "auto",
        mx: { xs: -2, sm: 0 },
        px: { xs: 2, sm: 0 },
        pb: 0.5,
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {tabs.map((tab) => {
        const active = tab.key === selected;
        return (
          <Box
            key={tab.key ?? "all"}
            component="button"
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(tab.key)}
            sx={{
              appearance: "none",
              cursor: "pointer",
              font: "inherit",
              flexShrink: 0,
              textAlign: "left",
              px: 1.75,
              py: 1,
              borderRadius: 3,
              border: 1,
              borderColor: active ? "text.primary" : "divider",
              bgcolor: active ? "text.primary" : "background.paper",
              color: active ? "#fff" : "text.primary",
              "&:hover": { borderColor: "text.primary" },
              "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, fontWeight: 600, fontSize: "0.9375rem" }}>
              {tab.label}
              {tab.date && (
                <Box component="span" sx={{ fontWeight: 500, fontSize: "0.8125rem", opacity: active ? 0.9 : 0.75 }}>
                  <Forecast weather={weather[tab.date]} />
                </Box>
              )}
            </Box>
            <Box sx={{ fontSize: "0.75rem", mt: 0.25, opacity: active ? 0.8 : 0.65 }}>
              {tab.date && failed.includes(tab.date) ? (
                "Couldn't load"
              ) : tab.count === undefined ? (
                <Skeleton variant="text" width={64} sx={{ bgcolor: active ? "rgba(255,255,255,0.25)" : undefined }} />
              ) : (
                plural(tab.count, "tee time")
              )}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
