"use client";

import { useMemo } from "react";
import { favoritesStore } from "@/hooks/preferences";
import { useKnownLocation, useLocation } from "@/hooks/useLocation";
import { useSearch } from "@/hooks/useSearch";
import { useTeeTimes } from "@/hooks/useTeeTimes";
import { useWeather } from "@/hooks/useWeather";
import { buildResults, sortResults } from "@/lib/results";
import type { Now } from "@/lib/results";

/** Everything the results pages need: the search, the data so far, and what to show. */
export const useResults = (now: Now, options: { ignoreRangeFilter?: boolean } = {}) => {
  const { search, update, hrefFor } = useSearch(now.date);
  const { loaded, loadingDates, errorDates, retry } = useTeeTimes(search.dates);
  const location = useLocation();
  useKnownLocation();
  const favorites = favoritesStore.useValue();
  const weather = useWeather(search.dates, location.coords);

  const { date, hours, minutes } = now;
  const { ignoreRangeFilter = false } = options;
  const results = useMemo(
    () =>
      buildResults(
        loaded,
        ignoreRangeFilter ? { ...search, range: false } : search,
        { date, hours, minutes },
        location.coords
      ),
    [loaded, search, ignoreRangeFilter, date, hours, minutes, location.coords]
  );

  const courses = useMemo(
    () => sortResults(results.courses, search.sort, favorites),
    [results.courses, search.sort, favorites]
  );

  return {
    today: date,
    search,
    update,
    hrefFor,
    results,
    /** Matching courses in display order. */
    courses,
    loaded,
    loadingDates,
    errorDates,
    retry,
    location,
    favorites,
    weather,
  };
};
