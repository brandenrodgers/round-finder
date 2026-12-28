import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import WbTwilightIcon from "@mui/icons-material/WbTwilight";
import SiteHeader from "@/components/SiteHeader";
import WeatherIcon from "@/components/results/WeatherIcon";
import { calendarUrl, parseLinkTime } from "@/lib/calendar";
import { findHandler } from "@/lib/courses";
import { formatClock, formatDate, normalizeDate } from "@/lib/dates";
import { bookingUrl, formatPrice } from "@/lib/format";
import { isSearchableDate } from "@/lib/teeTimesService";
import { tokens } from "@/lib/theme";
import type { TeeTime } from "@/lib/types";
import { DEFAULT_LOCATION, fetchWeather, finishesAfterSunset, weatherAt } from "@/lib/weather";
import type { HourWeather, WeatherData } from "@/lib/weather";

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
  const time = parseLinkTime(rawTime);
  const holes = Number(rawHoles);
  if (!course || !date || !time) return null;
  if (holes !== 9 && holes !== 18) return null;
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
  let atTeeTime: HourWeather | undefined;
  try {
    const forecast = await fetchWeather(course.coordinates ?? DEFAULT_LOCATION, date, date, { hourly: true });
    weather = forecast.days[date];
    atTeeTime = weatherAt(forecast.hours, { date, time });
  } catch {
    // Weather is a nicety.
  }
  const sunset = weather?.sunset;
  const late = finishesAfterSunset({ time, holes }, sunset);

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
                    {teeTime.minPlayers ? ` · Groups of ${teeTime.minPlayers} or more` : ""}
                    {price ? ` · ${price} per player` : ""}
                    {teeTime.startSide === "back" ? " · Starts on the back nine" : ""}
                  </>
                ) : (
                  <>{holes} holes</>
                )}
              </Typography>
            </Box>

            {(atTeeTime || weather) && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 1.5, display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}
              >
                {atTeeTime ? (
                  <>
                    <WeatherIcon code={atTeeTime.wmoCode} sx={{ fontSize: 18 }} />
                    {atTeeTime.temp}° at tee time · {atTeeTime.precipChance}% rain · {atTeeTime.windSpeed} mph wind
                  </>
                ) : weather ? (
                  <>
                    <WeatherIcon code={weather.wmoCode} sx={{ fontSize: 18 }} />
                    {weather.condition}, {weather.high}° / {weather.low}° · {weather.precipChance}% rain ·{" "}
                    {weather.windSpeed} mph wind
                  </>
                ) : null}
              </Typography>
            )}
            {late && sunset && (
              <Typography
                variant="body2"
                sx={{ mt: 0.75, display: "flex", alignItems: "center", gap: 0.75, color: tokens.gold, fontWeight: 600 }}
              >
                <WbTwilightIcon sx={{ fontSize: 18, flexShrink: 0 }} />
                Sunset is at {formatClock(sunset)}, so {holes} holes may not finish in daylight.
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
              <Button
                href={calendarUrl(course, { date, time, holes })}
                variant="text"
                size="large"
                startIcon={<EventOutlinedIcon />}
              >
                Add to calendar
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
