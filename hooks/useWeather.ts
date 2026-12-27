"use client";

import { useEffect, useState } from "react";
import { roundCoordinates } from "@/lib/weather";
import type { Forecast } from "@/lib/weather";
import type { Coordinates } from "@/lib/types";

const NONE: Forecast = { days: {}, hours: {} };

/**
 * Forecasts for the searched dates at a place: a course, the person's location
 * once it is known, or Boston when `coords` is null. Daily by default, and hour
 * by hour as well with `hourly`.
 */
export const useWeather = (
  dates: string[],
  coords: Coordinates | null,
  { hourly = false }: { hourly?: boolean } = {}
): Forecast => {
  const [cache, setCache] = useState<Record<string, Forecast>>({});
  const rounded = coords ? roundCoordinates(coords) : null;
  const start = dates[0];
  const end = dates[dates.length - 1];
  const where = rounded ? `&lat=${rounded.lat}&lng=${rounded.lng}` : "";
  const url = `/api/weather?start=${start}&end=${end}${where}${hourly ? "&hourly=1" : ""}`;

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((resp) => (resp.ok ? resp.json() : NONE))
      .then(
        (data: Partial<Forecast>) => ({ days: data.days ?? {}, hours: data.hours ?? {} }),
        () => NONE // weather is a nicety; never let it break results
      )
      .then((forecast) => {
        if (!cancelled) setCache((prev) => ({ ...prev, [url]: forecast }));
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return cache[url] ?? NONE;
};
