"use client";

import { ViewTransition } from "react";
import dynamic from "next/dynamic";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import NearMeOutlinedIcon from "@mui/icons-material/NearMeOutlined";
import SportsGolfIcon from "@mui/icons-material/SportsGolf";
import { useClock } from "@/hooks/useClock";
import { requestLocation } from "@/hooks/useLocation";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import { formatWeekdayAndDay, plural } from "@/lib/format";
import { cardEnterClass } from "@/lib/motion";
import type { Now } from "@/lib/results";
import { EARLIEST_HOUR, LATEST_HOUR, NO_FILTERS, hasFilters } from "@/lib/search";
import CourseCard from "./CourseCard";
import DayTabs from "./DayTabs";
import FilterBar from "./FilterBar";
import OtherCourses from "./OtherCourses";
import ResultsToolbar from "./ResultsToolbar";
import Standouts from "./Standouts";
import UnreachableNotice from "./UnreachableNotice";
import { useResults } from "./useResults";

const CourseMapView = dynamic(() => import("./CourseMapView"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={420} sx={{ borderRadius: 3.5 }} />,
});

/** Read by screen readers, not shown. */
const visuallyHidden = {
  position: "absolute",
  // Strings: in `sx` a bare 1 means 100%, which made this as wide as the page
  // and pushed it past the right edge.
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

const gridSx = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
  gap: { xs: 2, sm: 2.5 },
};

export function PageBody({ children }: { children: React.ReactNode }) {
  return (
    <Box component="main" sx={{ maxWidth: 1168, mx: "auto", px: { xs: 2, sm: 3 }, pt: { xs: 2.5, sm: 3.5 }, pb: 10 }}>
      {children}
    </Box>
  );
}

function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <ViewTransition exit="rf-fade" default="none">
      <Box sx={gridSx} aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={300} sx={{ borderRadius: 3.5 }} />
        ))}
      </Box>
    </ViewTransition>
  );
}

/** "184 tee times", with a number that counts to its new value. */
function Count({ value, noun }: { value: number; noun: string }) {
  return (
    <>
      <AnimatedNumber value={value} /> {value === 1 ? noun : `${noun}s`}
    </>
  );
}

export function ResultsSkeleton() {
  return (
    <>
      <Box sx={{ height: 69, borderBottom: 1, borderColor: "divider" }} />
      <PageBody>
        <Skeleton variant="text" width={280} height={48} sx={{ mb: 2 }} />
        <CardSkeletons />
      </PageBody>
    </>
  );
}

function EmptyState({
  filtered,
  noFavorites,
  onClearFilters,
  onWiden,
}: {
  /** Whether optional filters are narrowing the search. */
  filtered: boolean;
  /** The favorites filter is on but nothing has been favorited yet. */
  noFavorites: boolean;
  onClearFilters: () => void;
  onWiden?: () => void;
}) {
  return (
    <Box
      sx={{
        textAlign: "center",
        py: { xs: 6, sm: 8 },
        px: 3,
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 3.5,
      }}
    >
      <SportsGolfIcon sx={{ fontSize: 40, color: "primary.main", mb: 1 }} />
      <Typography variant="h3" sx={{ fontSize: "1.5rem", mb: 0.75 }}>
        {noFavorites ? "No favorite courses yet" : filtered ? "No tee times match your filters" : "No tee times match"}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380, mx: "auto", mb: 2.5 }}>
        {noFavorites
          ? "Tap the heart on a course to make it a favorite. Until then, clear the filter to see every course."
          : filtered
            ? "Nothing is open that fits both your search and your filters. Clearing the filters shows everything that's open."
            : "Nothing is open for that group size and time window. Try a wider time window, fewer players, or another day."}
      </Typography>
      <Box sx={{ display: "flex", gap: 1, justifyContent: "center", flexWrap: "wrap" }}>
        {filtered && (
          <Button variant="contained" onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
        {onWiden && (
          <Button variant={filtered ? "outlined" : "contained"} onClick={onWiden}>
            Search the whole day
          </Button>
        )}
      </Box>
    </Box>
  );
}

function Results({ now }: { now: Now }) {
  const {
    today,
    search,
    update,
    hrefFor,
    results,
    courses,
    manual,
    unreachable,
    standouts,
    loadingDates,
    errorDates,
    retry,
    location,
    favorites,
    weather,
  } = useResults(now);

  const allLoading = loadingDates.length === search.dates.length;
  const allFailed = errorDates.length === search.dates.length;
  const stillLoading = loadingDates.length > 0;
  const shownDates = search.day ? [search.day] : search.dates;
  /** Booking sites open on this date when only one day is showing. */
  const linkDate = shownDates.length === 1 ? shownDates[0] : undefined;
  const empty = courses.length === 0 && !stillLoading;

  return (
    <>
      <ResultsToolbar today={today} search={search} onChange={update} />
      {/* Fades the page out and in when moving to or from a course. */}
      <ViewTransition enter="rf-swap" exit="rf-swap" default="none">
      <PageBody>
        <Box sx={{ mb: 2.5 }}>
          <Typography variant="h1" aria-live="polite" sx={{ fontSize: { xs: "1.75rem", sm: "2.25rem" }, lineHeight: 1.15, mb: 1.5 }}>
            {allLoading ? (
              "Checking every course…"
            ) : allFailed ? (
              "Couldn't load tee times"
            ) : empty ? (
              "No tee times found"
            ) : (
              <>
                {/* The counting digits are decoration; this is the text that gets announced. */}
                <Box component="span" sx={visuallyHidden}>
                  {plural(results.totalTeeTimes, "tee time")} at {plural(courses.length, "course")}
                </Box>
                <span aria-hidden>
                  <Count value={results.totalTeeTimes} noun="tee time" /> at{" "}
                  <Count value={courses.length} noun="course" />
                </span>
              </>
            )}
          </Typography>
          <DayTabs
            dates={search.dates}
            selected={search.day}
            onSelect={(day) => update({ day })}
            counts={results.countsByDate}
            failed={errorDates}
            weather={weather}
          />
          {!allFailed && (
            <Box sx={{ mt: 1.5 }}>
              <FilterBar search={search} onChange={update} locationKnown={location.status === "granted"} />
            </Box>
          )}
        </Box>

        {errorDates.length > 0 && (
          <Alert
            severity="error"
            sx={{ mb: 2.5, borderRadius: 3, alignItems: "center" }}
            action={
              <Button color="inherit" size="small" onClick={() => errorDates.forEach(retry)}>
                Try again
              </Button>
            }
          >
            {allFailed
              ? "Something went wrong reaching the booking sites."
              : `Couldn't load ${errorDates.map(formatWeekdayAndDay).join(", ")}. Other days are shown below.`}
          </Alert>
        )}

        {location.status !== "granted" && !allLoading && !allFailed && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<NearMeOutlinedIcon />}
              loading={location.status === "loading"}
              disabled={location.status === "denied"}
              onClick={requestLocation}
              sx={{ borderColor: "divider", bgcolor: "background.paper" }}
            >
              Use my location
            </Button>
            <Typography variant="caption" color="text.secondary">
              {search.within !== null
                ? location.status === "denied"
                  ? "Location is blocked for this site, so the distance limit can't be applied."
                  : "Allow location to apply your distance limit."
                : location.status === "denied"
                  ? "Location is blocked for this site, so distances aren't shown."
                  : "Shows how far each course is and sorts nearby ones higher."}
            </Typography>
          </Box>
        )}

        {/* Waits for every day: what stands out depends on the full results. With
            no results, the courses to check are the next thing on the page anyway,
            and the map already marks them. */}
        {!stillLoading && !allFailed && !empty && search.view !== "map" && (
          <Standouts standouts={standouts} date={linkDate} />
        )}

        {allLoading ? (
          <CardSkeletons />
        ) : allFailed ? null : empty ? (
          <EmptyState
            filtered={hasFilters(search)}
            noFavorites={search.favorites && favorites.length === 0}
            onClearFilters={() => update(NO_FILTERS)}
            onWiden={
              search.from > EARLIEST_HOUR || search.to < LATEST_HOUR
                ? () => update({ from: EARLIEST_HOUR, to: LATEST_HOUR })
                : undefined
            }
          />
        ) : search.view === "map" ? (
          <CourseMapView
            courses={courses}
            manual={manual}
            unreachable={unreachable}
            date={linkDate}
            coords={location.coords}
            hrefFor={(courseId) => hrefFor(`/tee-times/${courseId}`)}
          />
        ) : (
          <Box sx={gridSx}>
            {courses.map((result, index) => (
              <ViewTransition
                key={result.course.id}
                enter={cardEnterClass(index)}
                exit="rf-card-out"
                update="rf-card"
                default="none"
              >
                <CourseCard result={result} href={hrefFor(`/tee-times/${result.course.id}`)} />
              </ViewTransition>
            ))}
            {stillLoading && <Skeleton variant="rounded" height={300} sx={{ borderRadius: 3.5 }} />}
          </Box>
        )}

        {!allLoading && !allFailed && (
          <>
            <UnreachableNotice
              courses={unreachable}
              date={linkDate}
              onRetry={() => Promise.all(results.unreachableDates.map(retry))}
            />
            <OtherCourses courses={manual} date={linkDate} />
          </>
        )}
      </PageBody>
      </ViewTransition>
    </>
  );
}

export default function ResultsView() {
  const now = useClock();
  return now ? <Results now={now} /> : <ResultsSkeleton />;
}
