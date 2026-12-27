"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatFromPrice, plural } from "@/lib/format";
import type { CourseResult } from "@/lib/results";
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

/** Matching courses on a map. Each marker shows how many tee times the course has. */
export default function CourseMapView({
  courses,
  coords,
  hrefFor,
}: {
  courses: CourseResult[];
  coords: Coordinates | null;
  hrefFor: (courseId: string) => string;
}) {
  const center = coords ?? DEFAULT_LOCATION;
  const points: Array<[number, number]> = courses.flatMap(({ course }) =>
    course.coordinates ? [[course.coordinates.lat, course.coordinates.lng] as [number, number]] : []
  );
  if (coords) points.push([coords.lat, coords.lng]);

  return (
    <Box
      sx={{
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
    </Box>
  );
}
