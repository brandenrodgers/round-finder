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

/** Choices offered for the price and distance filters. Any positive whole number is accepted in a URL. */
export const PRICE_OPTIONS = [20, 30, 40, 50, 75];
export const DISTANCE_OPTIONS = [5, 10, 15, 25, 40];
const MAX_LIMIT = 500;

/** The parts of a search worth remembering between visits. */
export type Preferences = {
  holes: Holes;
  players: Players;
  /** Earliest and latest tee-off hour, 24h. */
  from: number;
  to: number;
  /** Only courses with a driving range. */
  range: boolean;
  /** Only tee times at or under this green fee, in dollars. Null means any price. */
  maxPrice: number | null;
  /** Only courses within this many miles, once the person's location is known. */
  within: number | null;
  /** Only courses the person has marked as a favorite. */
  favorites: boolean;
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
  maxPrice: null,
  within: null,
  favorites: false,
  sort: "recommended",
};

/** The optional filters, all switched off. */
export const NO_FILTERS = { range: false, maxPrice: null, within: null, favorites: false } as const;

export const hasFilters = (search: Pick<Preferences, keyof typeof NO_FILTERS>): boolean =>
  search.range || search.favorites || search.maxPrice !== null || search.within !== null;

const isSort = (value: unknown): value is SortBy =>
  SORT_OPTIONS.some((option) => option.value === value);

const toHour = (value: unknown): number | null => {
  const n = Number(value);
  return value !== null && value !== "" && Number.isInteger(n) && n >= EARLIEST_HOUR && n <= LATEST_HOUR
    ? n
    : null;
};

/** A missing value keeps the fallback; anything present but unusable means "no limit". */
const toLimit = (value: unknown, fallback: number | null): number | null => {
  if (value === undefined || value === null) return fallback;
  const n = Number(value);
  return value !== "" && Number.isFinite(n) && n > 0 && n <= MAX_LIMIT ? Math.round(n) : null;
};

const toFlag = (value: unknown, fallback: boolean): boolean =>
  value === undefined || value === null ? fallback : value === true || value === "1";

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
    range: toFlag(input.range, fallback.range),
    maxPrice: toLimit(input.maxPrice, fallback.maxPrice),
    within: toLimit(input.within, fallback.within),
    favorites: toFlag(input.favorites, fallback.favorites),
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

/** The date and hour at the courses: enough to tell which searches can still find something. */
export type Clock = { date: string; hours: number };

/**
 * The day a search starts on when none has been chosen: today, or tomorrow once
 * the latest tee-off hour has gone by and today has nothing left to find.
 */
export const startingDates = ({ date, hours }: Clock): string[] => [
  hours >= LATEST_HOUR ? addDays(date, 1) : date,
];

/**
 * The time window a search starts with when none has been chosen: the saved
 * one, unless the search is for today alone and that window is already over.
 * Nothing could match it then, so it becomes the rest of today.
 */
export const startingWindow = (
  dates: string[],
  saved: Pick<Preferences, "from" | "to">,
  now: Clock
): Pick<Preferences, "from" | "to"> => {
  const over = dates.length === 1 && dates[0] === now.date && now.hours >= saved.to;
  return over
    ? { from: Math.min(now.hours, LATEST_HOUR - 1), to: LATEST_HOUR }
    : { from: saved.from, to: saved.to };
};

/**
 * Read a search out of the URL. Anything missing or invalid falls back to the
 * person's saved preferences, and to today when there are no usable dates, so
 * every URL produces a search that can run.
 *
 * With `hour`, the current hour at the courses, the fallbacks also avoid a
 * search that is already over: see `startingDates` and `startingWindow`. A
 * window written in the URL is always kept as it is.
 */
export const parseSearch = (
  params: URLSearchParams,
  preferences: Preferences,
  today: string,
  hour?: number
): Search => {
  const now = hour === undefined ? null : { date: today, hours: hour };
  const dates = cleanDates((params.get("dates") ?? "").split(","), today);
  const day = params.get("day");
  const query: Record<string, string | null> = {};
  (["holes", "players", "from", "to", "range", "maxPrice", "within", "favorites", "sort"] as const).forEach(
    (key) => {
      query[key] = params.get(key);
    }
  );
  const resolvedDates = dates.length ? dates : now ? startingDates(now) : [today];
  const parsed = parsePreferences(query, preferences);
  const windowChosen = query.from !== null || query.to !== null;
  return {
    ...parsed,
    ...(now && !windowChosen ? startingWindow(resolvedDates, parsed, now) : {}),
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
  if (search.maxPrice !== null) params.set("maxPrice", String(search.maxPrice));
  if (search.within !== null) params.set("within", String(search.within));
  if (search.favorites) params.set("favorites", "1");
  if (search.sort !== DEFAULT_PREFERENCES.sort) params.set("sort", search.sort);
  if (search.day) params.set("day", search.day);
  if (search.view === "map") params.set("view", "map");
  // Commas are safe in a query string and keep shared links readable.
  return params.toString().replace(/%2C/g, ",");
};

export const toPreferences = ({
  holes,
  players,
  from,
  to,
  range,
  maxPrice,
  within,
  favorites,
  sort,
}: Search): Preferences => ({ holes, players, from, to, range, maxPrice, within, favorites, sort });

/** The upcoming Saturday and Sunday (or what is left of this weekend). */
export const upcomingWeekend = (today: string): string[] => {
  const weekday = weekdayOf(today);
  if (weekday === 0) return [today];
  const saturday = addDays(today, 6 - weekday);
  return [saturday, addDays(saturday, 1)];
};
