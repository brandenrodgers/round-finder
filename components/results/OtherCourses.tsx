import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { bookingUrl, formatDistance } from "@/lib/format";
import { haversineDistance } from "@/lib/distance";
import type { Coordinates, CourseInfo } from "@/lib/types";

function Row({
  course,
  note,
  date,
  coords,
}: {
  course: CourseInfo;
  note?: string;
  date?: string;
  coords: Coordinates | null;
}) {
  const distance =
    coords && course.coordinates ? haversineDistance(coords, course.coordinates) : undefined;
  const meta = [course.location, formatDistance(distance), course.hasRange ? "Driving range" : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Box
      component="a"
      href={bookingUrl(course, date)}
      target="_blank"
      rel="noopener noreferrer"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1.5,
        textDecoration: "none",
        color: "inherit",
        "&:hover": { bgcolor: "rgba(20, 33, 27, 0.035)" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, fontSize: "0.9375rem" }}>{course.name}</Typography>
        <Typography variant="body2" color="text.secondary">
          {note ? `${note} · ${meta}` : meta}
        </Typography>
      </Box>
      <Typography
        component="span"
        variant="body2"
        sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "primary.main", fontWeight: 600, whiteSpace: "nowrap" }}
      >
        Check site <OpenInNewIcon sx={{ fontSize: 15 }} />
      </Typography>
    </Box>
  );
}

/**
 * Courses we can't show times for: ones whose booking sites can't be read at
 * all, and ones whose site didn't respond just now. Both get a link out.
 */
export default function OtherCourses({
  manual,
  unreachable,
  date,
  coords,
}: {
  manual: CourseInfo[];
  unreachable: CourseInfo[];
  /** Open booking sites on this date when the search covers a single day. */
  date?: string;
  coords: Coordinates | null;
}) {
  if (!manual.length && !unreachable.length) return null;

  return (
    <Box component="section" sx={{ mt: 6 }}>
      <Typography component="h2" variant="h3" sx={{ fontSize: "1.375rem", mb: 0.5 }}>
        More courses nearby
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, maxWidth: 560 }}>
        Round Finder can&apos;t read these courses&apos; booking sites, so you&apos;ll need to check
        availability on each one yourself.
      </Typography>
      <Box
        sx={{
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: 3.5,
          overflow: "hidden",
          "& > * + *": { borderTop: 1, borderColor: "divider" },
        }}
      >
        {unreachable.map((course) => (
          <Row key={course.id} course={course} note="Didn't respond just now" date={date} coords={coords} />
        ))}
        {manual.map((course) => (
          <Row key={course.id} course={course} date={date} coords={coords} />
        ))}
      </Box>
    </Box>
  );
}
