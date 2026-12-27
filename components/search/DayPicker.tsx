"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { addDays, formatDate, weekdayOf } from "@/lib/dates";
import { HORIZON_DAYS, MAX_DAYS, upcomingWeekend } from "@/lib/search";

const sameDates = (a: string[], b: string[]) => a.length === b.length && a.every((d, i) => d === b[i]);

/**
 * Pick one or more of the next two weeks. Laid out seven to a row so each
 * column is a weekday, like a calendar that starts today.
 */
export default function DayPicker({
  today,
  value,
  onChange,
}: {
  today: string;
  value: string[];
  onChange: (dates: string[]) => void;
}) {
  const days = Array.from({ length: HORIZON_DAYS + 1 }, (_, i) => addDays(today, i));
  const atLimit = value.length >= MAX_DAYS;

  const toggle = (date: string) => {
    if (value.includes(date)) {
      // Always keep at least one day selected.
      if (value.length > 1) onChange(value.filter((d) => d !== date));
    } else if (!atLimit) {
      onChange([...value, date].sort());
    }
  };

  const shortcuts = [
    { label: "Today", dates: [today] },
    { label: "Tomorrow", dates: [addDays(today, 1)] },
    { label: "This weekend", dates: upcomingWeekend(today) },
    // On a Sunday "this weekend" is just today, so don't offer it twice.
  ].filter((shortcut, i, all) => all.findIndex((other) => sameDates(other.dates, shortcut.dates)) === i);

  return (
    <Box>
      <Box sx={{ display: "flex", gap: 0.75, mb: 1.25, flexWrap: "wrap" }}>
        {shortcuts.map((shortcut) => {
          const active = sameDates(shortcut.dates, value);
          return (
            <Box
              key={shortcut.label}
              component="button"
              type="button"
              aria-pressed={active}
              onClick={() => onChange(shortcut.dates)}
              sx={{
                appearance: "none",
                cursor: "pointer",
                font: "inherit",
                fontSize: "0.8125rem",
                fontWeight: 600,
                px: 1.25,
                py: 0.5,
                borderRadius: 999,
                border: 1,
                borderColor: active ? "primary.main" : "divider",
                color: active ? "primary.main" : "text.secondary",
                bgcolor: active ? "rgba(14, 107, 72, 0.08)" : "transparent",
                "&:hover": { borderColor: "primary.main", color: "primary.main" },
                "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
              }}
            >
              {shortcut.label}
            </Box>
          );
        })}
      </Box>

      <Box
        role="group"
        aria-label="Days to search"
        sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: { xs: 0.5, sm: 0.75 } }}
      >
        {days.map((date, i) => {
          const selected = value.includes(date);
          const disabled = !selected && atLimit;
          const weekend = [0, 6].includes(weekdayOf(date));
          const dayNumber = formatDate(date, { day: "numeric" });
          // Name the month where it starts so the numbers are never ambiguous.
          const showMonth = i === 0 || dayNumber === "1";
          return (
            <Box
              key={date}
              component="button"
              type="button"
              aria-pressed={selected}
              aria-disabled={disabled || undefined}
              aria-label={formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
              onClick={() => toggle(date)}
              sx={{
                appearance: "none",
                cursor: disabled ? "not-allowed" : "pointer",
                font: "inherit",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 0.25,
                py: 0.9,
                px: 0,
                borderRadius: 2.5,
                border: 1,
                borderColor: selected ? "primary.main" : "divider",
                bgcolor: selected ? "primary.main" : "background.paper",
                color: selected ? "primary.contrastText" : "text.primary",
                opacity: disabled ? 0.4 : 1,
                transition: "background-color 120ms, border-color 120ms",
                "&:hover": disabled ? {} : { borderColor: "primary.main" },
                "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
              }}
            >
              <Box
                component="span"
                sx={{
                  fontSize: "0.6875rem",
                  fontWeight: 600,
                  letterSpacing: "0.02em",
                  color: selected ? "rgba(255,255,255,0.85)" : weekend ? "primary.main" : "text.secondary",
                }}
              >
                {showMonth
                  ? formatDate(date, { month: "short" })
                  : formatDate(date, { weekday: "short" })}
              </Box>
              <Box component="span" sx={{ fontSize: "1.05rem", fontWeight: 600, lineHeight: 1.1 }}>
                {dayNumber}
              </Box>
              <Box
                component="span"
                sx={{
                  fontSize: "0.625rem",
                  fontWeight: 600,
                  lineHeight: 1,
                  minHeight: "0.625rem",
                  color: selected ? "rgba(255,255,255,0.85)" : "text.disabled",
                }}
              >
                {showMonth ? formatDate(date, { weekday: "short" }) : ""}
              </Box>
            </Box>
          );
        })}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
        {atLimit
          ? `That's the most days one search can cover (${MAX_DAYS}).`
          : `Select up to ${MAX_DAYS} days to compare them side by side.`}
      </Typography>
    </Box>
  );
}
