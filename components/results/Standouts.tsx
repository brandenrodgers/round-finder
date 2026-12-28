import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { bookingUrl, formatDistance } from "@/lib/format";
import type { Standout, StandoutReason } from "@/lib/results";
import { CheckSite } from "./OtherCourses";
import RankBadge from "./RankBadge";

const REASONS: Record<StandoutReason, string> = {
  favorite: "One of your favorites",
  best: "Rated higher than every course with tee times",
  closer: "Closer than any course with tee times that's rated this highly",
};

function Row({ standout, date }: { standout: Standout; date?: string }) {
  const { course, distance, reason } = standout;
  const meta = [REASONS[reason], course.location, formatDistance(distance)].filter(Boolean).join(" · ");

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
        py: 1.25,
        textDecoration: "none",
        color: "inherit",
        "&:hover": { bgcolor: "rgba(14, 107, 72, 0.06)" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 },
      }}
    >
      <Box
        component="img"
        src={course.image}
        alt=""
        loading="lazy"
        sx={{ width: 56, height: 56, flexShrink: 0, borderRadius: 2.5, objectFit: "cover", bgcolor: "rgba(20, 33, 27, 0.08)" }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 0.25 }}>
          <Typography component="h3" sx={{ fontWeight: 600, fontSize: "0.9375rem", lineHeight: 1.3 }}>
            {course.name}
          </Typography>
          <RankBadge rank={course.rank} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.4 }}>
          {meta}
        </Typography>
      </Box>
      <CheckSite />
    </Box>
  );
}

/**
 * The unreadable courses that deserve a look before settling on a result:
 * favorites, and well-rated courses nothing in the results matches.
 */
export default function Standouts({ standouts, date }: { standouts: Standout[]; date?: string }) {
  if (!standouts.length) return null;

  return (
    <Box
      component="section"
      aria-labelledby="rf-standouts"
      sx={{
        mb: 2.5,
        bgcolor: "background.paper",
        border: 1,
        borderColor: "rgba(14, 107, 72, 0.28)",
        borderRadius: 3.5,
        overflow: "hidden",
        "& > * + *": { borderTop: 1, borderColor: "divider" },
      }}
    >
      <Box sx={{ px: 2, py: 1, bgcolor: "rgba(14, 107, 72, 0.07)" }}>
        <Typography id="rf-standouts" component="h2" sx={{ fontWeight: 700, fontSize: "0.875rem", color: "primary.dark" }}>
          Worth checking yourself
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.4 }}>
          Round Finder can&apos;t read {standouts.length === 1 ? "this course's booking site" : "these courses' booking sites"},
          so {standouts.length === 1 ? "it isn't" : "they aren't"} in the results below.
        </Typography>
      </Box>
      {standouts.map((standout) => (
        <Row key={standout.course.id} standout={standout} date={date} />
      ))}
    </Box>
  );
}
