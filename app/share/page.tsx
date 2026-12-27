import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import SiteHeader from "@/components/SiteHeader";
import WeatherIcon from "@/components/results/WeatherIcon";
import { findHandler } from "@/lib/courses";
import { formatClock, formatDate, normalizeDate } from "@/lib/dates";
import { bookingUrl, formatPrice } from "@/lib/format";
import { isSearchableDate } from "@/lib/teeTimesService";
import type { ClockTime, TeeTime } from "@/lib/types";
import { DEFAULT_LOCATION, fetchWeather } from "@/lib/weather";
import type { WeatherData } from "@/lib/weather";

type SearchParams = Promise<{
  courseId?: string;
  date?: string;
  time?: string;
  holes?: string;
  side?: string;
}>;

/** Validate a share link's parameters. Null means the link is malformed. */
const readLink = async (searchParams: SearchParams) => {
  const { courseId, date: rawDate, time: rawTime, holes: rawHoles, side } = await searchParams;
  const course = courseId ? findHandler(courseId) : undefined;
  const date = normalizeDate(rawDate);
  const [hours, minutes] = (rawTime ?? "").split("-").map(Number);
  const holes = Number(rawHoles);
  if (!course || !date || !Number.isInteger(hours) || !Number.isInteger(minutes) || hours > 23 || minutes > 59) {
    return null;
  }
  if (holes !== 9 && holes !== 18) return null;
  const time: ClockTime = { hours, minutes };
  return { course, date, time, holes, side } as const;
};

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const link = await readLink(searchParams);
  if (!link) return { title: "Round Finder" };

  const when = `${formatDate(link.date, { weekday: "long", month: "long", day: "numeric" })} at ${formatClock(link.time)}`;
  const title = `${link.holes} holes at ${link.course.name}, ${formatClock(link.time)}`;
  const description = `${when}. Tap to see the tee time and book.`;
  return {
    title,
    description,
    openGraph: { title, description, images: link.course.image ? [{ url: link.course.image }] : [] },
  };
}

export default async function SharePage({ searchParams }: { searchParams: SearchParams }) {
  const link = await readLink(searchParams);
  if (!link) notFound();
  const { course, date, time, holes, side } = link;

  let teeTime: TeeTime | undefined;
  if (course.type === "live" && isSearchableDate(date)) {
    try {
      const teeTimes = await course.fetchTeeTimes(date);
      teeTime = teeTimes.find(
        (t) =>
          t.time.hours === time.hours &&
          t.time.minutes === time.minutes &&
          t.holes === holes &&
          (!side || t.startSide === side)
      );
    } catch {
      // Booking site unreachable: fall through to "no longer available".
    }
  }

  let weather: WeatherData | undefined;
  try {
    weather = (await fetchWeather(course.coordinates ?? DEFAULT_LOCATION, date, date))[date];
  } catch {
    // Weather is a nicety.
  }

  const price = teeTime ? formatPrice(teeTime) : null;
  const moreTimesHref = `/tee-times/${course.id}?dates=${date}&holes=${holes}`;

  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Box component="main" sx={{ maxWidth: 520, mx: "auto", px: 2, py: { xs: 3, sm: 5 } }}>
        <Box
          sx={{
            bgcolor: "background.paper",
            border: 1,
            borderColor: "divider",
            borderRadius: 5,
            overflow: "hidden",
            boxShadow: "0 18px 40px -24px rgba(20, 33, 27, 0.35)",
          }}
        >
          <Box
            component="img"
            src={course.image}
            alt=""
            sx={{ width: "100%", aspectRatio: "16 / 8", objectFit: "cover", display: "block", bgcolor: "#1d3327" }}
          />
          <Box sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Typography variant="overline" color="primary.main">
              Want to join a round?
            </Typography>
            <Typography variant="h1" sx={{ fontSize: "1.9rem", lineHeight: 1.15, mt: 0.25 }}>
              {course.name}
            </Typography>
            {course.location && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {course.location}
              </Typography>
            )}

            <Box sx={{ mt: 2.5, p: 2, borderRadius: 3, bgcolor: "rgba(14, 107, 72, 0.07)" }}>
              <Typography sx={{ fontWeight: 600 }}>
                {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
              </Typography>
              <Typography variant="h2" sx={{ fontSize: "2.75rem", lineHeight: 1.1, my: 0.5 }}>
                {formatClock(time)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {teeTime ? (
                  <>
                    {holes} holes · {teeTime.availablePlayers}{" "}
                    {teeTime.availablePlayers === 1 ? "spot" : "spots"} open
                    {price ? ` · ${price} per player` : ""}
                    {teeTime.startSide === "back" ? " · Starts on the back nine" : ""}
                  </>
                ) : (
                  <>{holes} holes</>
                )}
              </Typography>
            </Box>

            {weather && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1.5, display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}
              >
                <WeatherIcon code={weather.wmoCode} sx={{ fontSize: 18 }} />
                {weather.condition}, {weather.high}° / {weather.low}° · {weather.precipChance}% rain ·{" "}
                {weather.windSpeed} mph wind
              </Typography>
            )}

            <Box sx={{ mt: 3, display: "grid", gap: 1.25 }}>
              {teeTime ? (
                <Button
                  href={bookingUrl(course, date)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="contained"
                  size="large"
                >
                  Book this tee time
                </Button>
              ) : (
                <Typography sx={{ fontWeight: 600 }}>This tee time is no longer available.</Typography>
              )}
              <Button href={moreTimesHref} variant={teeTime ? "text" : "contained"} size="large">
                See other times at this course
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
