"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatClock } from "@/lib/dates";
import { photoTransitionName } from "@/lib/motion";
import { formatDistance, formatFromPrice, formatWeekdayAndDay, plural } from "@/lib/format";
import { groupByDate } from "@/lib/results";
import type { CourseResult } from "@/lib/results";
import { displayFont } from "@/lib/theme";
import FavoriteButton from "./FavoriteButton";
import RankBadge from "./RankBadge";

const PREVIEW_TIMES = 4;

export function CourseMeta({ result }: { result: Pick<CourseResult, "course" | "distance"> }) {
  const { course, distance } = result;
  const parts = [
    course.location,
    formatDistance(distance),
    course.nineHoleOnly ? "9-hole course" : null,
    course.hasRange ? "Driving range" : null,
  ].filter(Boolean);
  return (
    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.4 }}>
      {parts.join(" · ")}
    </Typography>
  );
}

function Availability({ result }: { result: CourseResult }) {
  const groups = groupByDate(result.teeTimes);

  if (groups.length === 1) {
    const times = groups[0][1];
    const extra = times.length - PREVIEW_TIMES;
    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, alignItems: "center" }}>
        {times.slice(0, PREVIEW_TIMES).map((teeTime, i) => (
          <Box
            key={i}
            component="span"
            sx={{
              px: 1,
              py: 0.4,
              borderRadius: 1.5,
              bgcolor: "rgba(14, 107, 72, 0.09)",
              color: "primary.dark",
              fontSize: "0.8125rem",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            {formatClock(teeTime.time)}
          </Box>
        ))}
        {extra > 0 && (
          <Typography component="span" variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            +{extra} more
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5 }}>
      {groups.map(([date, times]) => (
        <Box
          component="li"
          key={date}
          sx={{ display: "flex", justifyContent: "space-between", gap: 1, fontSize: "0.875rem" }}
        >
          <Box component="span" sx={{ fontWeight: 600 }}>{formatWeekdayAndDay(date)}</Box>
          <Box component="span" sx={{ color: "text.secondary" }}>
            {plural(times.length, "time")} from {formatClock(times[0].time)}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** One course in the results list. The whole card links to that course's tee times. */
export default function CourseCard({ result, href }: { result: CourseResult; href: string }) {
  const { course } = result;
  const price = formatFromPrice(result.minPrice);

  return (
    <Box component="article" sx={{ position: "relative" }}>
      <Box
        component={Link}
        href={href}
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          textDecoration: "none",
          color: "inherit",
          // No background here: the white belongs to the text area below. Coming
          // back from a course, this page is drawn above the photo as it shrinks
          // into place, so anything painted behind the photo would cover it.
          border: 1,
          borderColor: "divider",
          borderRadius: 3.5,
          overflow: "hidden",
          transition: "box-shadow 160ms, border-color 160ms",
          "&:hover": {
            borderColor: "rgba(20, 33, 27, 0.25)",
            boxShadow: "0 10px 28px -12px rgba(20, 33, 27, 0.28)",
          },
          "&:hover img": { transform: "scale(1.03)" },
          "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        {/* Shares a name with the photo on the course page, so one grows into the other. */}
        <ViewTransition name={photoTransitionName(course.id)} share="rf-photo" default="none">
          <Box sx={{ aspectRatio: "16 / 8", overflow: "hidden", bgcolor: "rgba(20, 33, 27, 0.08)" }}>
            <Box
              component="img"
              src={course.image}
              alt=""
              loading="lazy"
              sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 400ms" }}
            />
          </Box>
        </ViewTransition>
        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.25, flex: 1, bgcolor: "background.paper" }}>
          <Box>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1.5 }}>
              <Typography component="h2" sx={{ fontFamily: displayFont, fontSize: "1.25rem", lineHeight: 1.2 }}>
                {course.name}
              </Typography>
              {price && (
                <Typography component="span" sx={{ fontWeight: 600, fontSize: "0.9375rem", whiteSpace: "nowrap" }}>
                  {price}
                </Typography>
              )}
            </Box>
            <Box sx={{ mt: 0.5 }}>
              <CourseMeta result={result} />
            </Box>
          </Box>
          <Box sx={{ mt: "auto" }}>
            <Availability result={result} />
          </Box>
        </Box>
      </Box>

      <Box sx={{ position: "absolute", top: 12, left: 12, pointerEvents: "none" }}>
        <RankBadge rank={course.rank} />
      </Box>
      <Box sx={{ position: "absolute", top: 8, right: 8 }}>
        <FavoriteButton courseId={course.id} name={course.name} />
      </Box>
    </Box>
  );
}
