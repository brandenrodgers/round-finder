import type { ClockTime } from "./types.ts";

/**
 * Every course is in Massachusetts or southern New Hampshire, so all dates and
 * times in the app are expressed in this zone no matter where the server or
 * the browser happens to be.
 */
export const COURSE_TIME_ZONE = "America/New_York";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

export const isIsoDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const addDays = (iso: string, days: number): string =>
  new Date(toUtc(iso).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const diffDays = (from: string, to: string): number =>
  Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);

/** 0 = Sunday … 6 = Saturday. */
export const weekdayOf = (iso: string): number => toUtc(iso).getUTCDay();

/** The current date and time of day at the courses. */
export const zonedNow = (
  now: Date = new Date(),
  timeZone: string = COURSE_TIME_ZONE
): { date: string } & ClockTime => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hours: Number(get("hour")),
    minutes: Number(get("minute")),
  };
};

/**
 * The instant at which a course-local date and time of day occurs, wherever
 * this code happens to run.
 */
export const zonedTimeToInstant = (
  date: string,
  { hours, minutes }: ClockTime,
  timeZone: string = COURSE_TIME_ZONE
): Date => {
  const [year, month, day] = date.split("-").map(Number);
  const wanted = Date.UTC(year, month - 1, day, hours, minutes);
  // How far the zone's clock is from UTC at a given instant.
  const offsetAt = (instant: number): number => {
    const local = zonedNow(new Date(instant), timeZone);
    const [y, m, d] = local.date.split("-").map(Number);
    return Date.UTC(y, m - 1, d, local.hours, local.minutes) - instant;
  };
  // Two passes, so the answer is right on the days the clocks change.
  const firstGuess = wanted - offsetAt(wanted);
  return new Date(wanted - offsetAt(firstGuess));
};

export const todayIso = (now: Date = new Date()): string => zonedNow(now).date;

/** Format a YYYY-MM-DD date, e.g. formatDate(d, { weekday: "short", month: "short", day: "numeric" }). */
export const formatDate = (
  iso: string,
  options: Intl.DateTimeFormatOptions
): string =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(toUtc(iso));

/** "Today", "Tomorrow", or "Sat, Apr 18". */
export const formatRelativeDate = (iso: string, today: string = todayIso()): string => {
  const delta = diffDays(today, iso);
  if (delta === 0) return "Today";
  if (delta === 1) return "Tomorrow";
  return formatDate(iso, { weekday: "short", month: "short", day: "numeric" });
};

/** "7:05 am" */
export const formatClock = ({ hours, minutes }: ClockTime): string => {
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
};

/** "7 am" */
export const formatHour = (hour: number): string => {
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12} ${hour % 24 < 12 ? "am" : "pm"}`;
};

export const minutesOfDay = ({ hours, minutes }: ClockTime): number =>
  hours * 60 + minutes;

const HAS_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/;
const WALL_CLOCK = /(?:^|[T\s])(\d{1,2}):(\d{2})/;

/**
 * Read the course-local time of day out of a booking platform's timestamp.
 *
 * Platforms disagree on format: some send an instant with a zone
 * ("2026-04-18T11:30:00.000Z"), others send course-local wall-clock time
 * ("2026-04-18 07:30", "07:30:00"). Instants are converted to the course time
 * zone; wall-clock strings are read as written. Neither path depends on the
 * time zone of the machine running the code.
 */
export const parseClockTime = (
  value: string,
  timeZone: string = COURSE_TIME_ZONE
): ClockTime | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();

  if (trimmed.includes("T") && HAS_ZONE.test(trimmed)) {
    const instant = new Date(trimmed);
    if (Number.isNaN(instant.getTime())) return null;
    const { hours, minutes } = zonedNow(instant, timeZone);
    return { hours, minutes };
  }

  const match = WALL_CLOCK.exec(trimmed);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
};

/** Accepts YYYY-MM-DD or the MM/DD/YYYY format used by older share links. */
export const normalizeDate = (value: string | undefined | null): string | null => {
  if (!value) return null;
  if (isIsoDate(value)) return value;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const iso = `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
};
