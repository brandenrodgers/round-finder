"use client";

import { useDeferredValue, useMemo } from "react";
import { favoritesStore } from "@/hooks/preferences";
import { useKnownLocation, useLocation } from "@/hooks/useLocation";
import { useSearch } from "@/hooks/useSearch";
import { useTeeTimes } from "@/hooks/useTeeTimes";
import { useWeather } from "@/hooks/useWeather";
import { buildResults, sortResults } from "@/lib/results";
import type { Now } from "@/lib/results";

/**
 * Everything the results pages need: the search, the data so far, and what to show.
 *
 * `ignoreCourseFilters` is for a page about one course, where the filters that
 * pick courses (driving range, distance, favorites) no longer make sense. The
 * price limit still applies, since it picks tee times.
 */
export const useResults = (now: Now, options: { ignoreCourseFilters?: boolean } = {}) => {
  const { search, update, hrefFor } = useSearch(now.date);
  const { loaded, loadingDates, errorDates, retry } = useTeeTimes(search.dates);
  const location = useLocation();
  useKnownLocation();
  const favorites = favoritesStore.useValue();
  // The heart fills at once; re-sorting waits a beat as a transition, which is
  // what lets the cards glide to their new places.
  const orderingFavorites = useDeferredValue(favorites);
  const weather = useWeather(search.dates, location.coords).days;

  const { date, hours, minutes } = now;
  const { ignoreCourseFilters = false } = options;
  const results = useMemo(
    () =>
      buildResults(
        loaded,
        ignoreCourseFilters ? { ...search, range: false, within: null, favorites: false } : search,
        { date, hours, minutes },
        location.coords,
        orderingFavorites
      ),
    [loaded, search, ignoreCourseFilters, date, hours, minutes, location.coords, orderingFavorites]
  );

  const courses = useMemo(
    () => sortResults(results.courses, search.sort, orderingFavorites),
    [results.courses, search.sort, orderingFavorites]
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
