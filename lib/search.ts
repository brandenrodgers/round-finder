import { addDays, diffDays, isIsoDate, weekdayOf } from "./dates.ts";
import type { Holes, Players, SortBy } from "./types.ts";

/** How many days past today the day picker reaches. Most booking sites open 7–14 days out. */
export const HORIZON_DAYS = 13;
/** Each selected day is a full round of requests to every booking site. */
export const MAX_DAYS = 5;
export const EARLIEST_HOUR = 5;
export const LATEST_HOUR = 20;

export const SORT_OPTIONS: Array<{ value: SortBy; label: string }> = [
  { value: "recommended", label: "Recommended" },
  { value: "distance", label: "Nearest" },
  { value: "price", label: "Lowest price" },
  { value: "quality", label: "Top rated" },
  { value: "name", label: "Name" },
];

/** The parts of a search worth remembering between visits. */
export type Preferences = {
  holes: Holes;
  players: Players;
  /** Earliest and latest tee-off hour, 24h. */
  from: number;
  to: number;
  /** Only courses with a driving range. */
  range: boolean;
  sort: SortBy;
};

export type Search = Preferences & {
  /** Sorted, unique YYYY-MM-DD dates. Always at least one. */
  dates: string[];
  /** Narrow multi-day results to one of `dates`. */
  day: string | null;
  view: "list" | "map";
};

export const DEFAULT_PREFERENCES: Preferences = {
  holes: 9,
  players: 1,
  from: 7,
  to: 11,
  range: false,
  sort: "recommended",
};

const isSort = (value: unknown): value is SortBy =>
  SORT_OPTIONS.some((option) => option.value === value);

const toHour = (value: unknown): number | null => {
  const n = Number(value);
  return value !== null && value !== "" && Number.isInteger(n) && n >= EARLIEST_HOUR && n <= LATEST_HOUR
    ? n
    : null;
};

/** Validate anything (stored JSON, query values) into usable preferences. */
export const parsePreferences = (
  raw: unknown,
  fallback: Preferences = DEFAULT_PREFERENCES
): Preferences => {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const holes = Number(input.holes);
  const players = Number(input.players);
  let from = toHour(input.from) ?? fallback.from;
  let to = toHour(input.to) ?? fallback.to;
  if (to <= from) [from, to] = [fallback.from, fallback.to];
  return {
    holes: holes === 9 || holes === 18 ? holes : fallback.holes,
    players: players >= 1 && players <= 4 && Number.isInteger(players) ? (players as Players) : fallback.players,
    from,
    to,
    range:
      input.range === undefined || input.range === null
        ? fallback.range
        : input.range === true || input.range === "1",
    sort: isSort(input.sort) ? input.sort : fallback.sort,
  };
};

/** Keep only real, bookable dates: unique, sorted, within the horizon, capped. */
export const cleanDates = (values: string[], today: string): string[] => {
  const valid = values.filter((value) => {
    if (!isIsoDate(value)) return false;
    const ahead = diffDays(today, value);
    return ahead >= 0 && ahead <= HORIZON_DAYS;
  });
  return [...new Set(valid)].sort().slice(0, MAX_DAYS);
};

/**
 * Read a search out of the URL. Anything missing or invalid falls back to the
 * person's saved preferences, and to today when there are no usable dates, so
 * every URL produces a search that can run.
 */
export const parseSearch = (
  params: URLSearchParams,
  preferences: Preferences,
  today: string
): Search => {
  const dates = cleanDates((params.get("dates") ?? "").split(","), today);
  const day = params.get("day");
  const query: Record<string, string | null> = {};
  (["holes", "players", "from", "to", "range", "sort"] as const).forEach((key) => {
    query[key] = params.get(key);
  });
  const resolvedDates = dates.length ? dates : [today];
  return {
    ...parsePreferences(query, preferences),
    dates: resolvedDates,
    day: day && resolvedDates.length > 1 && resolvedDates.includes(day) ? day : null,
    view: params.get("view") === "map" ? "map" : "list",
  };
};

export const serializeSearch = (search: Search): string => {
  const params = new URLSearchParams();
  params.set("dates", search.dates.join(","));
  params.set("holes", String(search.holes));
  params.set("players", String(search.players));
  params.set("from", String(search.from));
  params.set("to", String(search.to));
  if (search.range) params.set("range", "1");
  if (search.sort !== DEFAULT_PREFERENCES.sort) params.set("sort", search.sort);
  if (search.day) params.set("day", search.day);
  if (search.view === "map") params.set("view", "map");
  // Commas are safe in a query string and keep shared links readable.
  return params.toString().replace(/%2C/g, ",");
};

export const toPreferences = ({ holes, players, from, to, range, sort }: Search): Preferences => ({
  holes,
  players,
  from,
  to,
  range,
  sort,
});

/** The upcoming Saturday and Sunday (or what is left of this weekend). */
export const upcomingWeekend = (today: string): string[] => {
  const weekday = weekdayOf(today);
  if (weekday === 0) return [today];
  const saturday = addDays(today, 6 - weekday);
  return [saturday, addDays(saturday, 1)];
};
