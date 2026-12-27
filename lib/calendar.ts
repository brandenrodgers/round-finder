import { formatClock, zonedTimeToInstant } from "./dates.ts";
import { bookingUrl } from "./format.ts";
import type { ClockTime, CourseInfo, Holes, TeeTime } from "./types.ts";
import { ROUND_MINUTES } from "./weather.ts";

/** Where the browser can download a calendar entry for a tee time. */
export const calendarUrl = (course: Pick<CourseInfo, "id">, teeTime: Pick<TeeTime, "date" | "time" | "holes">): string => {
  const params = new URLSearchParams({
    courseId: course.id,
    date: teeTime.date,
    time: `${teeTime.time.hours}-${teeTime.time.minutes}`,
    holes: String(teeTime.holes),
  });
  return `/api/calendar?${params.toString()}`;
};

/** Read "8-5" (hours-minutes), the time format used in share and calendar links. */
export const parseLinkTime = (value: string | null | undefined): ClockTime | null => {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(value ?? "");
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours <= 23 && minutes <= 59 ? { hours, minutes } : null;
};

/** 2026-04-18T11:30:00.000Z → 20260418T113000Z */
const stamp = (instant: Date): string => instant.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const escapeText = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines longer than 75 characters must be folded onto continuation lines. */
const fold = (line: string): string => {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  parts.push(rest);
  return parts.join("\r\n");
};

/**
 * An iCalendar file with one event for a round of golf. Times are written as
 * UTC instants so every calendar app places the event correctly.
 */
export const buildCalendarEvent = ({
  course,
  date,
  time,
  holes,
  createdAt = new Date(),
}: {
  course: Pick<CourseInfo, "id" | "name" | "location" | "bookLink">;
  date: string;
  time: ClockTime;
  holes: Holes;
  createdAt?: Date;
}): string => {
  const start = zonedTimeToInstant(date, time);
  const end = new Date(start.getTime() + ROUND_MINUTES[holes] * 60_000);
  const link = bookingUrl(course, date);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Round Finder//Tee times//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${course.id}-${date}-${time.hours}-${time.minutes}-${holes}@round-finder.com`,
    `DTSTAMP:${stamp(createdAt)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(`Golf at ${course.name}`)}`,
    `LOCATION:${escapeText([course.name, course.location].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${escapeText(
      `${holes} holes, ${formatClock(time)} tee time.\nAdding this to your calendar does not book it. Book with the course: ${link}`
    )}`,
    `URL:${link}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
};
