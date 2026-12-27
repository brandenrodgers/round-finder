"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import AirIcon from "@mui/icons-material/Air";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import IosShareIcon from "@mui/icons-material/IosShare";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import WbTwilightIcon from "@mui/icons-material/WbTwilight";
import { useSeenOnce } from "@/hooks/useSeenOnce";
import { calendarUrl } from "@/lib/calendar";
import { formatClock } from "@/lib/dates";
import { bookingUrl, formatPrice } from "@/lib/format";
import { displayFont, tokens } from "@/lib/theme";
import type { ClockTime, CourseInfo, TeeTime } from "@/lib/types";
import { finishesAfterSunset } from "@/lib/weather";
import type { HourWeather } from "@/lib/weather";
import WeatherIcon from "./WeatherIcon";

const detailIconSx = { fontSize: 14, opacity: 0.75 };

/** The sunset warning. Its sun dips below the horizon once, the first time it scrolls into view. */
function SunsetNote({ sunset, delayMs }: { sunset: ClockTime; delayMs: number }) {
  const [ref, seen] = useSeenOnce<HTMLDivElement>();
  return (
    <Box
      ref={ref}
      sx={{
        mt: 0.5,
        display: "flex",
        alignItems: "center",
        gap: 0.5,
        fontSize: "0.75rem",
        fontWeight: 600,
        color: tokens.gold,
      }}
    >
      <Box component="span" sx={{ display: "inline-flex", overflow: "hidden" }}>
        <WbTwilightIcon
          sx={{
            fontSize: 14,
            animation: seen ? `rf-sun-dip 1100ms ease-in-out ${delayMs}ms` : undefined,
          }}
        />
      </Box>
      Sunset {formatClock(sunset)}
    </Box>
  );
}

/** One bookable slot. The tile opens the course's booking site on that day. */
export default function TeeTimeTile({
  course,
  teeTime,
  weather,
  sunset,
  onShare,
}: {
  course: CourseInfo;
  teeTime: TeeTime;
  /** The forecast for the hour of the tee time, when there is one. */
  weather?: HourWeather;
  /** Sunset that day at the course, used to flag rounds that will run out of light. */
  sunset?: ClockTime;
  onShare: (teeTime: TeeTime) => void;
}) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const price = formatPrice(teeTime);
  const spots = `${teeTime.availablePlayers} ${teeTime.availablePlayers === 1 ? "spot" : "spots"}`;
  const time = formatClock(teeTime.time);
  const late = sunset !== undefined && finishesAfterSunset(teeTime, sunset);

  const label = [
    `Book ${time}`,
    `${teeTime.holes} holes`,
    spots,
    price,
    weather && `${weather.temp} degrees, ${weather.precipChance}% chance of rain, ${weather.windSpeed} mile an hour wind`,
    late && sunset && `sunset is at ${formatClock(sunset)}, so the round may not finish in daylight`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Box sx={{ position: "relative" }}>
      <Box
        component="a"
        href={bookingUrl(course, teeTime.date)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${label} (opens the course's booking site)`}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          textDecoration: "none",
          color: "inherit",
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: 3,
          p: 1.75,
          transition: "border-color 140ms, box-shadow 140ms, transform 140ms",
          "&:hover": { borderColor: "primary.main", boxShadow: "0 6px 18px -10px rgba(14, 107, 72, 0.5)" },
          // Lift only where there is a pointer to hover with; on touch it would stick.
          "@media (hover: hover)": {
            "&:hover": { transform: "translateY(-2px)" },
            "&:hover .book-arrow": { transform: "translateX(3px)" },
          },
          "&:active": { transform: "scale(0.98)" },
          "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        <Box sx={{ fontFamily: displayFont, fontSize: "1.5rem", lineHeight: 1.1, pr: 4 }}>{time}</Box>
        <Box sx={{ mt: 0.75, fontSize: "0.8125rem", color: "text.secondary" }}>
          {spots}
          {teeTime.startSide === "back" ? " · Back nine" : ""}
        </Box>
        {weather && (
          <Box
            sx={{
              mt: 0.75,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 1,
              rowGap: 0.25,
              fontSize: "0.75rem",
              color: "text.secondary",
              "& > span": { display: "inline-flex", alignItems: "center", gap: 0.25, whiteSpace: "nowrap" },
            }}
          >
            <span>
              <WeatherIcon code={weather.wmoCode} sx={{ fontSize: 14 }} />
              {weather.temp}°
            </span>
            <span>
              <WaterDropOutlinedIcon sx={detailIconSx} />
              {weather.precipChance}%
            </span>
            <span>
              <AirIcon sx={detailIconSx} />
              {weather.windSpeed} mph
            </span>
          </Box>
        )}
        {/* Staggered by the minute, so a row of tiles dips one after another. */}
        {late && sunset && <SunsetNote sunset={sunset} delayMs={teeTime.time.minutes * 6} />}
        <Box sx={{ mt: "auto", pt: 1.25, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
          <Box component="span" sx={{ fontWeight: 700, fontSize: "0.9375rem" }}>
            {price ?? <Box component="span" sx={{ fontWeight: 500, color: "text.disabled" }}>See price</Box>}
          </Box>
          <Box
            component="span"
            sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, fontSize: "0.8125rem", fontWeight: 600, color: "primary.main" }}
          >
            Book
            <ArrowForwardIcon className="book-arrow" sx={{ fontSize: 14, transition: "transform 160ms var(--rf-ease-out)" }} />
          </Box>
        </Box>
      </Box>

      <IconButton
        size="small"
        aria-label={`Share the ${time} tee time or add it to your calendar`}
        aria-haspopup="menu"
        aria-expanded={Boolean(menuAnchor)}
        onClick={(event) => setMenuAnchor(event.currentTarget)}
        sx={{ position: "absolute", top: 6, right: 6, color: "text.secondary" }}
      >
        <MoreHorizIcon sx={{ fontSize: 20 }} />
      </IconButton>
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            onShare(teeTime);
          }}
        >
          <ListItemIcon>
            <IosShareIcon fontSize="small" />
          </ListItemIcon>
          Share
        </MenuItem>
        <MenuItem component="a" href={calendarUrl(course, teeTime)} onClick={() => setMenuAnchor(null)}>
          <ListItemIcon>
            <EventOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Add to calendar
        </MenuItem>
      </Menu>
    </Box>
  );
}
