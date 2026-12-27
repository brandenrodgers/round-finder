"use client";

import { useEffect, useState } from "react";
import { roundCoordinates } from "@/lib/weather";
import type { WeatherByDate } from "@/lib/weather";
import type { Coordinates } from "@/lib/types";

const NONE: WeatherByDate = {};

/**
 * Daily forecasts for the searched dates, near the person when their location
 * is known (and refetched when it becomes known) and for Boston otherwise.
 */
export const useWeather = (dates: string[], coords: Coordinates | null): WeatherByDate => {
  const [cache, setCache] = useState<Record<string, WeatherByDate>>({});
  const rounded = coords ? roundCoordinates(coords) : null;
  const start = dates[0];
  const end = dates[dates.length - 1];
  const where = rounded ? `&lat=${rounded.lat}&lng=${rounded.lng}` : "";
  const url = `/api/weather?start=${start}&end=${end}${where}`;

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((resp) => (resp.ok ? resp.json() : { days: NONE }))
      .then(
        (data: { days?: WeatherByDate }) => data.days ?? NONE,
        () => NONE // weather is a nicety; never let it break results
      )
      .then((days) => {
        if (!cancelled) setCache((prev) => ({ ...prev, [url]: days }));
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return cache[url] ?? NONE;
};
