"use client";

import { Fragment, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import CloudOffOutlinedIcon from "@mui/icons-material/CloudOffOutlined";
import { bookingUrl, plural } from "@/lib/format";
import type { CourseListing } from "@/lib/results";

/** Enough names to be useful without the notice outgrowing the results. */
const PREVIEW_NAMES = 6;

/**
 * Courses we normally show times for whose booking sites failed just now. They
 * are missing from the results, so say so, link out, and offer another try.
 */
export default function UnreachableNotice({
  courses,
  date,
  onRetry,
}: {
  courses: CourseListing[];
  /** Open booking sites on this date when the search covers a single day. */
  date?: string;
  /** Ask the booking sites again. Settles when the new answer is in. */
  onRetry: () => Promise<unknown>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [retrying, setRetrying] = useState(false);
  if (!courses.length) return null;

  const shown = expanded ? courses : courses.slice(0, PREVIEW_NAMES);
  const hidden = courses.length - shown.length;

  return (
    <Box
      component="section"
      aria-label="Courses that didn't respond"
      sx={{
        mt: 4,
        display: "flex",
        alignItems: "flex-start",
        gap: 1.5,
        px: 2,
        py: 1.5,
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 3.5,
      }}
    >
      <CloudOffOutlinedIcon sx={{ color: "text.secondary", fontSize: 22, mt: 0.25 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, fontSize: "0.9375rem" }}>
          {plural(courses.length, "course")} didn&apos;t respond just now
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          Round Finder usually shows tee times for {courses.length === 1 ? "this one" : "these"}, but{" "}
          {courses.length === 1 ? "its booking site" : "their booking sites"} didn&apos;t answer. Check directly:{" "}
          {shown.map(({ course }, index) => (
            <Fragment key={course.id}>
              {index > 0 && ", "}
              <Link
                href={bookingUrl(course, date)}
                target="_blank"
                rel="noopener noreferrer"
                underline="hover"
                sx={{ color: "primary.main", fontWeight: 600 }}
              >
                {course.name}
              </Link>
            </Fragment>
          ))}
          {hidden > 0 && (
            <>
              {" and "}
              <Link
                component="button"
                type="button"
                underline="hover"
                onClick={() => setExpanded(true)}
                sx={{ color: "primary.main", fontWeight: 600, verticalAlign: "baseline", font: "inherit" }}
              >
                {hidden} more
              </Link>
            </>
          )}
          .
        </Typography>
      </Box>
      <Button
        size="small"
        variant="outlined"
        color="inherit"
        loading={retrying}
        onClick={() => {
          setRetrying(true);
          onRetry().finally(() => setRetrying(false));
        }}
        sx={{ borderColor: "divider", flexShrink: 0 }}
      >
        Try again
      </Button>
    </Box>
  );
}
