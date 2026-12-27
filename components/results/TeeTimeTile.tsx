"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import IosShareIcon from "@mui/icons-material/IosShare";
import { formatClock } from "@/lib/dates";
import { bookingUrl, formatPrice } from "@/lib/format";
import { displayFont } from "@/lib/theme";
import type { CourseInfo, TeeTime } from "@/lib/types";

/** One bookable slot. The tile opens the course's booking site on that day. */
export default function TeeTimeTile({
  course,
  teeTime,
  onShare,
}: {
  course: CourseInfo;
  teeTime: TeeTime;
  onShare: (teeTime: TeeTime) => void;
}) {
  const price = formatPrice(teeTime);
  const spots = `${teeTime.availablePlayers} ${teeTime.availablePlayers === 1 ? "spot" : "spots"}`;
  const time = formatClock(teeTime.time);

  return (
    <Box sx={{ position: "relative" }}>
      <Box
        component="a"
        href={bookingUrl(course, teeTime.date)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Book ${time}, ${teeTime.holes} holes, ${spots}${price ? `, ${price}` : ""} (opens the course's booking site)`}
        sx={{
          display: "block",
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
        <Box sx={{ mt: 1.25, display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
          <Box component="span" sx={{ fontWeight: 700, fontSize: "0.9375rem" }}>
            {price ?? <Box component="span" sx={{ fontWeight: 500, color: "text.disabled" }}>See price</Box>}
          </Box>
          <Box component="span" sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "primary.main" }}>
            Book
          </Box>
        </Box>
      </Box>
      <Tooltip title="Share this tee time">
        <IconButton
          size="small"
          aria-label={`Share the ${time} tee time`}
          onClick={() => onShare(teeTime)}
          sx={{ position: "absolute", top: 6, right: 6, color: "text.secondary" }}
        >
          <IosShareIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
