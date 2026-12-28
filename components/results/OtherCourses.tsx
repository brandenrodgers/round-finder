"use client";

import { ViewTransition, startTransition, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { bookingUrl, formatWeekdayAndDay } from "@/lib/format";
import { cardEnterClass } from "@/lib/motion";
import type { CourseListing } from "@/lib/results";
import { displayFont } from "@/lib/theme";
import { CourseMeta } from "./CourseCard";
import FavoriteButton from "./FavoriteButton";
import RankBadge from "./RankBadge";

/** How many courses show before "Show all". Two full rows at the widest layout. */
const PREVIEW_COURSES = 6;

export function CheckSite() {
  return (
    <Typography
      component="span"
      variant="body2"
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "primary.main", fontWeight: 600, whiteSpace: "nowrap" }}
    >
      Check site <OpenInNewIcon sx={{ fontSize: 15 }} />
    </Typography>
  );
}

/** A course we have no times for. The whole card opens the course's own booking site. */
function LinkOutCard({ listing, date }: { listing: CourseListing; date?: string }) {
  const { course } = listing;

  return (
    <Box component="article" sx={{ position: "relative", height: "100%" }}>
      <Box
        component="a"
        href={bookingUrl(course, date)}
        target="_blank"
        rel="noopener noreferrer"
        sx={{
          display: "flex",
          height: "100%",
          minHeight: 112,
          textDecoration: "none",
          color: "inherit",
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: 3.5,
          overflow: "hidden",
          transition: "box-shadow 160ms, border-color 160ms",
          "&:hover": {
            borderColor: "rgba(20, 33, 27, 0.25)",
            boxShadow: "0 10px 28px -12px rgba(20, 33, 27, 0.28)",
          },
          "&:hover img": { transform: "scale(1.04)" },
          "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        <Box sx={{ position: "relative", width: 116, flexShrink: 0, overflow: "hidden", bgcolor: "rgba(20, 33, 27, 0.08)" }}>
          <Box
            component="img"
            src={course.image}
            alt=""
            loading="lazy"
            sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transition: "transform 400ms" }}
          />
        </Box>
        <Box sx={{ p: 1.5, pr: 5.5, minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Typography component="h3" sx={{ fontFamily: displayFont, fontSize: "1.0625rem", lineHeight: 1.2 }}>
            {course.name}
          </Typography>
          <CourseMeta result={listing} />
          <Box sx={{ mt: "auto", pt: 0.5 }}>
            <CheckSite />
          </Box>
        </Box>
      </Box>

      <Box sx={{ position: "absolute", top: 8, left: 8, pointerEvents: "none" }}>
        <RankBadge rank={course.rank} />
      </Box>
      <Box sx={{ position: "absolute", top: 8, right: 8 }}>
        <FavoriteButton courseId={course.id} name={course.name} />
      </Box>
    </Box>
  );
}

/**
 * Courses whose booking sites can't be read, in the same order as the results
 * above them. The best few show; the rest wait behind "Show all".
 */
export default function OtherCourses({
  courses,
  date,
}: {
  courses: CourseListing[];
  /** Open booking sites on this date when the search covers a single day. */
  date?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!courses.length) return null;

  const shown = expanded ? courses : courses.slice(0, PREVIEW_COURSES);

  return (
    <Box component="section" sx={{ mt: 6 }}>
      <Typography component="h2" variant="h3" sx={{ fontSize: "1.375rem", mb: 0.5 }}>
        More courses to check yourself
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, maxWidth: 600 }}>
        Round Finder can&apos;t read {courses.length === 1 ? "this course's booking site" : `these ${courses.length} courses' booking sites`},
        so it doesn&apos;t know what&apos;s open. Each one opens the course&apos;s own site
        {date ? ` on ${formatWeekdayAndDay(date)}` : ""}.
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        {shown.map((listing, index) => (
          <ViewTransition
            key={listing.course.id}
            enter={cardEnterClass(Math.max(0, index - (expanded ? PREVIEW_COURSES : 0)))}
            exit="rf-card-out"
            update="rf-card"
            default="none"
          >
            <LinkOutCard listing={listing} date={date} />
          </ViewTransition>
        ))}
      </Box>
      {courses.length > PREVIEW_COURSES && (
        <Box sx={{ mt: 2, textAlign: "center" }}>
          <Button
            variant="outlined"
            color="inherit"
            aria-expanded={expanded}
            // A transition, so the extra cards rise in (and shrink out) like the results do.
            onClick={() => startTransition(() => setExpanded(!expanded))}
            sx={{ borderColor: "divider", bgcolor: "background.paper" }}
          >
            {expanded ? "Show fewer" : `Show all ${courses.length}`}
          </Button>
        </Box>
      )}
    </Box>
  );
}
