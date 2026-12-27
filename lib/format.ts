import { formatClock, formatDate, formatHour, formatRelativeDate } from "./dates.ts";
import type { Search } from "./search.ts";
import type { CourseInfo, TeeTime } from "./types.ts";

const dollars = (amount: number): string =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

/** "$45", "$22–27", or null when the booking site gave no price. */
export const formatPrice = ({ price, priceMax }: Pick<TeeTime, "price" | "priceMax">): string | null => {
  if (price === undefined) return null;
  return priceMax !== undefined && priceMax > price
    ? `${dollars(price)}–${dollars(priceMax).slice(1)}`
    : dollars(price);
};

export const formatFromPrice = (minPrice: number | undefined): string | null =>
  minPrice === undefined ? null : `from ${dollars(minPrice)}`;

export const formatDistance = (miles: number | undefined): string | null => {
  if (miles === undefined) return null;
  return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
};

export const formatTimeWindow = (from: number, to: number): string =>
  `${formatHour(from)} – ${formatHour(to)}`;

/** "Sat 18" */
export const formatWeekdayAndDay = (date: string): string =>
  `${formatDate(date, { weekday: "short" })} ${formatDate(date, { day: "numeric" })}`;

export const formatDates = (dates: string[], today?: string): string => {
  if (dates.length === 1) return formatRelativeDate(dates[0], today);
  if (dates.length === 2) {
    return dates.map(formatWeekdayAndDay).join(" & ");
  }
  return `${formatDate(dates[0], { weekday: "short", month: "short", day: "numeric" })} + ${dates.length - 1} more days`;
};

export const describeSearch = (search: Search, today?: string): string =>
  [
    formatDates(search.dates, today),
    `${search.holes} holes`,
    `${search.players} ${search.players === 1 ? "player" : "players"}`,
    formatTimeWindow(search.from, search.to),
  ].join(" · ");

export const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count.toLocaleString("en-US")} ${count === 1 ? singular : pluralForm}`;

/** The course's booking page, opened on the right day where the site supports it. */
export const bookingUrl = (course: Pick<CourseInfo, "bookLink">, date?: string): string => {
  if (!date) return course.bookLink;
  try {
    const url = new URL(course.bookLink);
    url.searchParams.set("date", date);
    return url.toString();
  } catch {
    return course.bookLink;
  }
};

export const shareUrl = (origin: string, course: CourseInfo, teeTime: TeeTime): string => {
  const params = new URLSearchParams({
    courseId: course.id,
    date: teeTime.date,
    time: `${teeTime.time.hours}-${teeTime.time.minutes}`,
    holes: String(teeTime.holes),
    side: teeTime.startSide,
  });
  return `${origin}/share?${params.toString()}`;
};

export const shareText = (course: CourseInfo, teeTime: TeeTime): string =>
  `Want to join a round? ${teeTime.holes} holes at ${course.name} on ${formatDate(teeTime.date, {
    weekday: "long",
    month: "long",
    day: "numeric",
  })} at ${formatClock(teeTime.time)}.`;
