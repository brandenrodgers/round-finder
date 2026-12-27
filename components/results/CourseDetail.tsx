"use client";

import { ViewTransition, useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import WbTwilightIcon from "@mui/icons-material/WbTwilight";
import { useClock } from "@/hooks/useClock";
import { useWeather } from "@/hooks/useWeather";
import { formatDate } from "@/lib/dates";
import { bookingUrl, formatFromPrice, plural, shareText, shareUrl } from "@/lib/format";
import { haversineDistance } from "@/lib/distance";
import { photoTransitionName } from "@/lib/motion";
import { groupByDate, matchesFilter } from "@/lib/results";
import type { Now } from "@/lib/results";
import { tokens } from "@/lib/theme";
import type { Coordinates, CourseInfo, TeeTime } from "@/lib/types";
import { ROUND_MINUTES, finishesAfterSunset, weatherAt } from "@/lib/weather";
import { CourseMeta } from "./CourseCard";
import DayTabs from "./DayTabs";
import { describePrice } from "./FilterBar";
import FavoriteButton from "./FavoriteButton";
import RankBadge from "./RankBadge";
import { PageBody, ResultsSkeleton } from "./ResultsView";
import ResultsToolbar from "./ResultsToolbar";
import TeeTimeTile from "./TeeTimeTile";
import { useResults } from "./useResults";

const tileGridSx = {
  display: "grid",
  gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(auto-fill, minmax(168px, 1fr))" },
  gap: { xs: 1.25, sm: 1.5 },
};

function Detail({
  now,
  courseId,
  coordinates,
}: {
  now: Now;
  courseId: string;
  coordinates: Coordinates | null;
}) {
  const {
    today,
    search,
    update,
    hrefFor,
    results,
    loaded,
    loadingDates,
    errorDates,
    retry,
    location,
    weather,
  } = useResults(now, { ignoreCourseFilters: true });
  // The forecast at the course itself, hour by hour, rather than near the person.
  const forecast = useWeather(search.dates, coordinates, { hourly: true });
  const courseWeather = Object.keys(forecast.days).length ? forecast.days : weather;
  const [copied, setCopied] = useState(false);

  const listHref = hrefFor("/tee-times");
  const back = (
    <IconButton component={Link} href={listHref} aria-label="Back to all courses" sx={{ ml: -1 }}>
      <ArrowBackIcon />
    </IconButton>
  );

  const result = results.courses.find((r) => r.course.id === courseId);
  // The course's details arrive with any loaded day, even one with no matching times.
  const loadedDay = Object.values(loaded)
    .flatMap((courses) => courses ?? [])
    .find((c) => c.id === courseId);
  const course: CourseInfo | null = result?.course ?? loadedDay ?? null;
  const stillLoading = loadingDates.length > 0;
  const failedDates = search.dates.filter((date) =>
    loaded[date]?.some((c) => c.id === courseId && c.failed)
  );

  const handleShare = async (teeTime: TeeTime) => {
    if (!course) return;
    const url = shareUrl(window.location.origin, course, teeTime);
    const data = { title: `Tee time at ${course.name}`, text: shareText(course, teeTime), url };
    if (navigator.share && navigator.canShare?.(data)) {
      // Dismissing the share sheet rejects; that isn't an error worth surfacing.
      await navigator.share(data).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };

  if (!course) {
    return (
      <>
        <ResultsToolbar today={today} search={search} onChange={update} leading={back} showListControls={false} />
        <PageBody>
          {stillLoading ? (
            <>
              <Skeleton variant="rounded" height={220} sx={{ borderRadius: 3.5, mb: 3 }} />
              <Box sx={tileGridSx}>
                {Array.from({ length: 8 }, (_, i) => (
                  <Skeleton key={i} variant="rounded" height={136} sx={{ borderRadius: 3 }} />
                ))}
              </Box>
            </>
          ) : errorDates.length ? (
            <Alert
              severity="error"
              sx={{ borderRadius: 3 }}
              action={
                <Button color="inherit" size="small" onClick={() => errorDates.forEach(retry)}>
                  Try again
                </Button>
              }
            >
              Something went wrong loading tee times.
            </Alert>
          ) : (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <Typography variant="h3" sx={{ fontSize: "1.5rem", mb: 1 }}>
                We don&apos;t know that course
              </Typography>
              <Button component={Link} href={listHref} variant="contained">
                See all courses
              </Button>
            </Box>
          )}
        </PageBody>
      </>
    );
  }

  const teeTimes = result?.teeTimes ?? [];
  const groups = groupByDate(teeTimes);
  const distance =
    location.coords && course.coordinates
      ? haversineDistance(location.coords, course.coordinates)
      : undefined;
  // Per-day counts for this course alone, whichever day is selected.
  const counts: Record<string, number | undefined> = {};
  search.dates.forEach((date) => {
    const day = loaded[date];
    if (!day) return;
    const times = day.find((c) => c.id === courseId)?.teeTimes ?? [];
    counts[date] = times.filter((teeTime) => matchesFilter(teeTime, search, now)).length;
  });
  const price = formatFromPrice(result?.minPrice);
  const sunsetOn = (date: string) => courseWeather[date]?.sunset;
  const someRunLate = teeTimes.some((teeTime) => finishesAfterSunset(teeTime, sunsetOn(teeTime.date)));
  const roundLength = ROUND_MINUTES[search.holes] === 270 ? "4½" : "2¼";

  return (
    <>
      <ResultsToolbar today={today} search={search} onChange={update} leading={back} showListControls={false} />
      {/* Fades the page out and in when moving to or from the list. */}
      <ViewTransition enter="rf-swap" exit="rf-swap" default="none">
      <PageBody>
        {/* Shares a name with this course's photo in the list, so one grows into the other. */}
        <ViewTransition name={photoTransitionName(course.id)} share="rf-photo" default="none">
        <Box
          sx={{
            position: "relative",
            borderRadius: 3.5,
            overflow: "hidden",
            bgcolor: "#1d3327",
            minHeight: { xs: 200, sm: 260 },
            display: "flex",
            alignItems: "flex-end",
          }}
        >
          <Box
            component="img"
            src={course.image}
            alt=""
            sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(9,28,19,0.05) 30%, rgba(9,28,19,0.82) 100%)",
            }}
          />
          <Box sx={{ position: "absolute", top: 12, left: 12 }}>
            <RankBadge rank={course.rank} />
          </Box>
          <Box sx={{ position: "absolute", top: 8, right: 8 }}>
            <FavoriteButton courseId={course.id} name={course.name} />
          </Box>
          <Box sx={{ position: "relative", p: { xs: 2, sm: 3 }, color: "#fff", width: "100%" }}>
            <Typography variant="h1" sx={{ fontSize: { xs: "1.75rem", sm: "2.5rem" }, lineHeight: 1.1 }}>
              {course.name}
            </Typography>
            <Box sx={{ mt: 0.5, "& p": { color: "rgba(255,255,255,0.88)" } }}>
              <CourseMeta result={{ course, distance }} />
            </Box>
          </Box>
        </Box>
        </ViewTransition>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
            mt: 2.5,
            mb: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
            <Typography aria-live="polite" sx={{ fontWeight: 600 }}>
              {stillLoading && !teeTimes.length
                ? "Checking tee times…"
                : `${plural(teeTimes.length, "tee time")}${price ? ` · ${price}` : ""}`}
            </Typography>
            {search.maxPrice !== null && (
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                endIcon={<CloseIcon />}
                aria-label={`Remove the price limit (${describePrice(search.maxPrice)})`}
                onClick={() => update({ maxPrice: null })}
                sx={{ borderColor: "divider", bgcolor: "background.paper", py: 0.25 }}
              >
                {describePrice(search.maxPrice)}
              </Button>
            )}
          </Box>
          <Button
            href={bookingUrl(course, search.dates.length === 1 ? search.dates[0] : search.day ?? undefined)}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            size="small"
            endIcon={<OpenInNewIcon />}
          >
            Course booking site
          </Button>
        </Box>

        <Box sx={{ mb: 3 }}>
          <DayTabs
            dates={search.dates}
            selected={search.day}
            onSelect={(day) => update({ day })}
            counts={counts}
            failed={errorDates}
            weather={courseWeather}
          />
          {someRunLate && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1.5, display: "flex", alignItems: "center", gap: 0.75 }}
            >
              <WbTwilightIcon sx={{ fontSize: 16, color: tokens.gold, flexShrink: 0 }} />
              <span>
                Times marked with the sunset are late enough that {search.holes} holes (about{" "}
                {roundLength} hours) may not finish in daylight.
              </span>
            </Typography>
          )}
        </Box>

        {failedDates.length > 0 && (
          <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 3 }}>
            {course.name}&apos;s booking site didn&apos;t respond
            {search.dates.length > 1 ? ` for ${failedDates.map((d) => formatDate(d, { weekday: "short", day: "numeric" })).join(", ")}` : ""}
            , so some times may be missing. You can check the course&apos;s site directly.
          </Alert>
        )}

        {/* Keyed by the chosen day, so picking another cross-fades the tee times. */}
        {groups.length > 0 && (
          <ViewTransition key={search.day ?? "all"} enter="rf-swap" exit="rf-swap" default="none">
            <div>
              {groups.map(([date, times]) => (
                <Box component="section" key={date} sx={{ mb: 4 }}>
                  {search.dates.length > 1 && (
                    <Typography component="h2" variant="h3" sx={{ fontSize: "1.375rem", mb: 1.5 }}>
                      {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
                    </Typography>
                  )}
                  <Box sx={tileGridSx}>
                    {times.map((teeTime, i) => (
                      <TeeTimeTile
                        key={`${date}-${i}`}
                        course={course}
                        teeTime={teeTime}
                        weather={weatherAt(forecast.hours, teeTime)}
                        sunset={sunsetOn(date)}
                        onShare={handleShare}
                      />
                    ))}
                  </Box>
                </Box>
              ))}
            </div>
          </ViewTransition>
        )}

        {stillLoading && (
          <ViewTransition exit="rf-fade" default="none">
            <Box sx={tileGridSx} aria-hidden>
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} variant="rounded" height={136} sx={{ borderRadius: 3 }} />
              ))}
            </Box>
          </ViewTransition>
        )}

        {!stillLoading && teeTimes.length === 0 && (
          <Box
            sx={{
              textAlign: "center",
              py: 6,
              px: 3,
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 3.5,
            }}
          >
            <Typography variant="h3" sx={{ fontSize: "1.375rem", mb: 0.75 }}>
              Nothing open here for this search
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              {search.maxPrice !== null
                ? `Nothing here is listed at ${describePrice(search.maxPrice).toLowerCase()}. Remove the price limit, or try a wider time window or another day.`
                : "Try a wider time window or another day, or see what other courses have."}
            </Typography>
            <Button component={Link} href={listHref} variant="contained">
              See all courses
            </Button>
          </Box>
        )}
      </PageBody>
      </ViewTransition>

      <Snackbar
        open={copied}
        autoHideDuration={2500}
        onClose={() => setCopied(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        message="Link copied"
      />
    </>
  );
}

export default function CourseDetail({
  courseId,
  coordinates = null,
}: {
  courseId: string;
  /** Where the course is, so its own forecast can load alongside the tee times. */
  coordinates?: Coordinates | null;
}) {
  const now = useClock();
  return now ? <Detail now={now} courseId={courseId} coordinates={coordinates} /> : <ResultsSkeleton />;
}
