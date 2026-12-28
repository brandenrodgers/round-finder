"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { bookingUrl, formatFromPrice, plural } from "@/lib/format";
import { getRankInfo } from "@/lib/rank";
import type { CourseListing, CourseResult } from "@/lib/results";
import { tokens } from "@/lib/theme";
import type { Coordinates } from "@/lib/types";
import { DEFAULT_LOCATION } from "@/lib/weather";

const userIcon = L.divIcon({
  html: `<div style="background:#1565c0;border-radius:50%;width:16px;height:16px;border:3px solid #fff;box-shadow:0 0 0 2px #1565c0,0 2px 6px rgba(0,0,0,.4)"></div>`,
  className: "",
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const courseIcon = (count: number) =>
  L.divIcon({
    html: `<div style="background:${tokens.green};color:#fff;border-radius:999px;min-width:36px;height:36px;padding:0 8px;display:flex;align-items:center;justify-content:center;font:700 13px system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)">${count}</div>`,
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });

/** A course with no tee times to show: a hollow dot, so the numbered ones stand out. */
const otherIcon = L.divIcon({
  html: `<div style="box-sizing:border-box;background:#fff;border-radius:50%;width:18px;height:18px;border:3px solid ${tokens.green};box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -10],
});

const legendDot = { width: 12, height: 12, borderRadius: "50%", flexShrink: 0, boxSizing: "border-box" } as const;

function Legend() {
  return (
    <Box
      sx={{
        position: "absolute",
        left: 10,
        bottom: 10,
        zIndex: 1,
        display: "grid",
        gap: 0.5,
        px: 1.25,
        py: 1,
        bgcolor: "rgba(255, 255, 255, 0.94)",
        borderRadius: 2.5,
        boxShadow: "0 1px 4px rgba(0,0,0,.25)",
        fontSize: "0.75rem",
        fontWeight: 500,
        pointerEvents: "none",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <Box sx={{ ...legendDot, bgcolor: tokens.green }} /> Tee times found
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <Box sx={{ ...legendDot, bgcolor: "#fff", border: `2.5px solid ${tokens.green}` }} /> Check the course&apos;s site
      </Box>
    </Box>
  );
}

/** Keep every matching course (and the person, if known) in view. */
function FitToCourses({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  const key = points.map((point) => point.join(",")).join("|");
  useEffect(() => {
    const bounds = key.split("|").filter(Boolean).map((point) => point.split(",").map(Number) as [number, number]);
    if (bounds.length) map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
  }, [map, key]);
  return null;
}

/**
 * Matching courses on a map. Each numbered marker shows how many tee times the
 * course has; hollow ones are courses we have no times for, which link out.
 */
export default function CourseMapView({
  courses,
  manual = [],
  unreachable = [],
  date,
  coords,
  hrefFor,
}: {
  courses: CourseResult[];
  /** Courses whose booking sites can't be read. */
  manual?: CourseListing[];
  /** Courses whose booking sites failed just now. */
  unreachable?: CourseListing[];
  /** Open booking sites on this date when the search covers a single day. */
  date?: string;
  coords: Coordinates | null;
  hrefFor: (courseId: string) => string;
}) {
  const center = coords ?? DEFAULT_LOCATION;
  const points: Array<[number, number]> = courses.flatMap(({ course }) =>
    course.coordinates ? [[course.coordinates.lat, course.coordinates.lng] as [number, number]] : []
  );
  if (coords) points.push([coords.lat, coords.lng]);

  // A site that failed for one day can still have times on another: that course keeps its number.
  const withTimes = new Set(courses.map(({ course }) => course.id));
  const others = [
    ...unreachable
      .filter(({ course }) => !withTimes.has(course.id))
      .map((listing) => ({ ...listing, note: "Its booking site didn't respond just now." })),
    ...manual.map((listing) => ({ ...listing, note: "Round Finder can't read its booking site." })),
  ];

  return (
    <Box
      sx={{
        position: "relative",
        height: { xs: "calc(100dvh - 250px)", md: "calc(100dvh - 230px)" },
        minHeight: 360,
        borderRadius: 3.5,
        overflow: "hidden",
        border: 1,
        borderColor: "divider",
        // Keep the map under the sticky toolbar and dialogs.
        "& .leaflet-container": { zIndex: 0, font: "inherit" },
      }}
    >
      <MapContainer center={[center.lat, center.lng]} zoom={10} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitToCourses points={points} />
        {coords && <Marker position={[coords.lat, coords.lng]} icon={userIcon} />}
        {others.map(({ course, note }) =>
          course.coordinates ? (
            <Marker
              key={course.id}
              position={[course.coordinates.lat, course.coordinates.lng]}
              icon={otherIcon}
              // Under the numbered markers wherever the two overlap.
              zIndexOffset={-1000}
            >
              <Popup>
                <Typography sx={{ fontWeight: 700, fontSize: "0.9375rem", m: "0 !important" }}>
                  {course.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ m: "2px 0 8px !important" }}>
                  {getRankInfo(course.rank).label} · {note}
                </Typography>
                <a
                  href={bookingUrl(course, date)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: tokens.green, fontWeight: 600 }}
                >
                  Check site ↗
                </a>
              </Popup>
            </Marker>
          ) : null
        )}
        {courses.map((result) => {
          const { course } = result;
          if (!course.coordinates) return null;
          const price = formatFromPrice(result.minPrice);
          return (
            <Marker
              key={course.id}
              position={[course.coordinates.lat, course.coordinates.lng]}
              icon={courseIcon(result.teeTimes.length)}
            >
              <Popup>
                <Typography sx={{ fontWeight: 700, fontSize: "0.9375rem", m: "0 !important" }}>
                  {course.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ m: "2px 0 8px !important" }}>
                  {plural(result.teeTimes.length, "tee time")}
                  {price ? ` · ${price}` : ""}
                </Typography>
                <Link href={hrefFor(course.id)} style={{ color: tokens.green, fontWeight: 600 }}>
                  See tee times
                </Link>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      {others.length > 0 && <Legend />}
    </Box>
  );
}
