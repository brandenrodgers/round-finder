"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CourseDay, TeeTimesResponse } from "@/lib/types";

type DayState =
  | { status: "ready"; courses: CourseDay[]; fetchedAt: number }
  | { status: "error" };

type TeeTimesContext = {
  days: Record<string, DayState | undefined>;
  /** Settles once the date's answer (or failure) is in. */
  load: (date: string, force?: boolean) => Promise<void>;
};

const Context = createContext<TeeTimesContext | null>(null);

/** Matches the server's cache lifetime; older data is refreshed in the background. */
const STALE_MS = 5 * 60_000;

/**
 * Holds fetched tee times per date for as long as someone stays in the results
 * pages, so moving between the course list and a course doesn't refetch.
 */
export function TeeTimesProvider({ children }: { children: React.ReactNode }) {
  const [days, setDays] = useState<Record<string, DayState | undefined>>({});
  const daysRef = useRef(days);
  const inFlight = useRef(new Map<string, Promise<void>>());

  useEffect(() => {
    daysRef.current = days;
  }, [days]);

  const load = useCallback((date: string, force = false) => {
    const pending = inFlight.current.get(date);
    if (pending) return pending;
    const existing = daysRef.current[date];
    const fresh = existing?.status === "ready" && Date.now() - existing.fetchedAt < STALE_MS;
    if (fresh && !force) return Promise.resolve();

    const request = fetch(`/api/tee-times?date=${date}`)
      .then((resp) => {
        if (!resp.ok) throw new Error(`Tee times request failed: ${resp.status}`);
        return resp.json() as Promise<TeeTimesResponse>;
      })
      .then(
        ({ courses }): DayState => ({ status: "ready", courses, fetchedAt: Date.now() }),
        (): DayState => ({ status: "error" })
      )
      .then((next) => {
        inFlight.current.delete(date);
        // A transition, so the results can animate in rather than snap into place.
        startTransition(() => {
          // Keep showing what we have if a background refresh fails.
          setDays((prev) =>
            next.status === "error" && prev[date]?.status === "ready" ? prev : { ...prev, [date]: next }
          );
        });
      });
    inFlight.current.set(date, request);
    return request;
  }, []);

  const value = useMemo(() => ({ days, load }), [days, load]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useTeeTimes = (dates: string[]) => {
  const context = useContext(Context);
  if (!context) throw new Error("useTeeTimes must be used inside TeeTimesProvider");
  const { days, load } = context;
  const key = dates.join(",");

  useEffect(() => {
    const loadAll = () => key.split(",").forEach((date) => void load(date));
    loadAll();
    // Tee times get taken while someone is away, most often booking one in
    // another tab. Check again when they come back; `load` skips what is fresh.
    const onVisible = () => {
      if (document.visibilityState === "visible") loadAll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [key, load]);

  return useMemo(() => {
    const loaded: Record<string, CourseDay[] | undefined> = {};
    const loadingDates: string[] = [];
    const errorDates: string[] = [];
    key.split(",").forEach((date) => {
      const day = days[date];
      if (!day) loadingDates.push(date);
      else if (day.status === "error") errorDates.push(date);
      else loaded[date] = day.courses;
    });
    return {
      /** Courses per date, for the dates that have arrived. */
      loaded,
      loadingDates,
      errorDates,
      retry: (date: string) => load(date, true),
    };
  }, [days, key, load]);
};
