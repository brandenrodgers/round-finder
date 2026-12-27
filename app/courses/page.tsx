import type { Metadata } from "next";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SiteHeader from "@/components/SiteHeader";
import { liveHandlers, manualHandlers } from "@/lib/courses";
import type { CourseInfo } from "@/lib/types";

export const metadata: Metadata = {
  title: "Supported courses",
  description: "Every golf course Round Finder searches or links to.",
};

const byName = (a: CourseInfo, b: CourseInfo) => a.name.localeCompare(b.name);

function CourseList({ courses }: { courses: CourseInfo[] }) {
  return (
    <Box
      component="ul"
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 3.5,
        overflow: "hidden",
        "& > li + li": { borderTop: 1, borderColor: "divider" },
      }}
    >
      {courses.map((course) => (
        <Box component="li" key={course.id}>
          <Box
            component="a"
            href={course.bookLink}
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
                {[course.location, course.nineHoleOnly ? "9-hole course" : null, course.hasRange ? "Driving range" : null]
                  .filter(Boolean)
                  .join(" · ")}
              </Typography>
            </Box>
            <OpenInNewIcon sx={{ fontSize: 16, color: "text.disabled" }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export default function CoursesPage() {
  const live = [...liveHandlers].sort(byName);
  const manual = [...manualHandlers].sort(byName);

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Box component="main" sx={{ maxWidth: 680, mx: "auto", px: { xs: 2, sm: 3 }, pt: { xs: 3, sm: 5 }, pb: 10 }}>
        <Typography variant="h1" sx={{ fontSize: { xs: "2rem", sm: "2.5rem" }, mb: 1 }}>
          Supported courses
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 560 }}>
          Round Finder checks live availability at {live.length} courses and links out to{" "}
          {manual.length} more whose booking sites it can&apos;t read.
        </Typography>

        <Typography component="h2" variant="h3" sx={{ fontSize: "1.375rem", mb: 1.5 }}>
          Searched live
        </Typography>
        <CourseList courses={live} />

        <Typography component="h2" variant="h3" sx={{ fontSize: "1.375rem", mt: 5, mb: 0.5 }}>
          Link only
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          You&apos;ll need to check availability on each course&apos;s own site.
        </Typography>
        <CourseList courses={manual} />
      </Box>
    </Box>
  );
}
