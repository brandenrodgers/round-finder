import { liveHandlers, manualHandlers, toCourseInfo } from "./courses.ts";
import { diffDays, isIsoDate, todayIso } from "./dates.ts";
import type { CourseDay, LiveHandler, TeeTimesResponse } from "./types.ts";

/** Booking sites rarely open further out than this, so refuse to ask. */
export const MAX_DAYS_AHEAD = 30;

export const FRESH_SECONDS = 300;
/** Results with a failed course are kept only briefly so it gets retried soon. */
export const PARTIAL_SECONDS = 60;

export type TeeTimesResult = {
  response: TeeTimesResponse;
  /** False when at least one booking site could not be reached. */
  complete: boolean;
};

export const isSearchableDate = (value: unknown, today: string = todayIso()): value is string => {
  if (!isIsoDate(value)) return false;
  const ahead = diffDays(today, value);
  return ahead >= 0 && ahead <= MAX_DAYS_AHEAD;
};

const fetchCourse = async (handler: LiveHandler, date: string): Promise<CourseDay> => {
  try {
    return { ...toCourseInfo(handler), teeTimes: await handler.fetchTeeTimes(date) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[tee-times] ${handler.id} failed for ${date}: ${reason}`);
    return { ...toCourseInfo(handler), teeTimes: [], failed: true };
  }
};

const fetchAll = async (date: string): Promise<TeeTimesResult> => {
  const live = await Promise.all(liveHandlers.map((handler) => fetchCourse(handler, date)));
  const manual: CourseDay[] = manualHandlers.map((handler) => ({
    ...toCourseInfo(handler),
    teeTimes: [],
  }));
  return {
    response: { date, courses: [...live, ...manual] },
    complete: live.every((course) => !course.failed),
  };
};

// A small per-instance cache. The CDN cache headers set by the API route do
// most of the work in production; this covers local development and bursts
// that land on one warm instance, and collapses concurrent identical requests.
type Entry = { expires: number; result: Promise<TeeTimesResult> };
const cache = new Map<string, Entry>();

export const getTeeTimes = (date: string, now: number = Date.now()): Promise<TeeTimesResult> => {
  const cached = cache.get(date);
  if (cached && cached.expires > now) return cached.result;

  // Dates are validated before they get here, but never let the map grow unbounded.
  if (cache.size > MAX_DAYS_AHEAD * 2) cache.clear();

  const result = fetchAll(date);
  const entry: Entry = { expires: now + FRESH_SECONDS * 1000, result };
  cache.set(date, entry);
  result.then(
    ({ complete }) => {
      if (!complete) entry.expires = Date.now() + PARTIAL_SECONDS * 1000;
    },
    () => cache.delete(date)
  );
  return result;
};
