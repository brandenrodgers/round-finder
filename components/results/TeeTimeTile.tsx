"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import AirIcon from "@mui/icons-material/Air";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import IosShareIcon from "@mui/icons-material/IosShare";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import WbTwilightIcon from "@mui/icons-material/WbTwilight";
import { calendarUrl } from "@/lib/calendar";
import { formatClock } from "@/lib/dates";
import { bookingUrl, formatPrice } from "@/lib/format";
import { displayFont, tokens } from "@/lib/theme";
import type { ClockTime, CourseInfo, TeeTime } from "@/lib/types";
import { finishesAfterSunset } from "@/lib/weather";
import type { HourWeather } from "@/lib/weather";
import WeatherIcon from "./WeatherIcon";

const detailIconSx = { fontSize: 14, opacity: 0.75 };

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
          transition: "border-color 140ms, box-shadow 140ms",
          "&:hover": { borderColor: "primary.main", boxShadow: "0 6px 18px -10px rgba(14, 107, 72, 0.5)" },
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
        {late && sunset && (
          <Box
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
            <WbTwilightIcon sx={{ fontSize: 14 }} />
            Sunset {formatClock(sunset)}
          </Box>
        )}
        <Box sx={{ mt: "auto", pt: 1.25, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
          <Box component="span" sx={{ fontWeight: 700, fontSize: "0.9375rem" }}>
            {price ?? <Box component="span" sx={{ fontWeight: 500, color: "text.disabled" }}>See price</Box>}
          </Box>
          <Box component="span" sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "primary.main" }}>
            Book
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
