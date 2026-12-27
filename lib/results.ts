import { minutesOfDay } from "./dates.ts";
import { haversineDistance } from "./distance.ts";
import type { Search } from "./search.ts";
import type {
  ClockTime,
  Coordinates,
  CourseDay,
  CourseInfo,
  SortBy,
  TeeTime,
} from "./types.ts";

export type CourseResult = {
  course: CourseInfo;
  /** Matching tee times, ordered by date then time. */
  teeTimes: TeeTime[];
  /** Lowest green fee among the matching tee times. */
  minPrice?: number;
  /** Miles from the person, when their location is known. */
  distance?: number;
};

export type Results = {
  /** Courses with at least one matching tee time. */
  courses: CourseResult[];
  /** Courses whose booking sites can't be read. */
  manual: CourseInfo[];
  /** Live courses whose booking site failed for at least one searched date. */
  unreachable: CourseInfo[];
  /** Matching tee times per searched date, ignoring the single-day filter. */
  countsByDate: Record<string, number>;
  totalTeeTimes: number;
};

export type Now = { date: string } & ClockTime;

type Filter = Pick<Search, "holes" | "players" | "from" | "to"> & { maxPrice?: number | null };

export const matchesFilter = (teeTime: TeeTime, filter: Filter, now: Now): boolean => {
  if (teeTime.holes !== filter.holes) return false;
  if (teeTime.availablePlayers < filter.players) return false;
  // A price limit also hides times with no listed price: we can't say they fit.
  if (filter.maxPrice != null && (teeTime.price === undefined || teeTime.price > filter.maxPrice)) {
    return false;
  }
  const minutes = minutesOfDay(teeTime.time);
  if (minutes < filter.from * 60 || minutes > filter.to * 60) return false;
  // Hide times that have already gone by.
  if (teeTime.date < now.date) return false;
  if (teeTime.date === now.date && minutes < minutesOfDay(now)) return false;
  return true;
};

const byDateThenTime = (a: TeeTime, b: TeeTime): number =>
  a.date.localeCompare(b.date) || minutesOfDay(a.time) - minutesOfDay(b.time);

const toInfo = ({ teeTimes: _teeTimes, failed: _failed, ...info }: CourseDay): CourseInfo => info;

/**
 * Combine the per-date API responses into what the results pages show.
 * `days` holds whatever has loaded so far, so this also works mid-load.
 */
export const buildResults = (
  days: Record<string, CourseDay[] | undefined>,
  search: Search,
  now: Now,
  location?: Coordinates | null,
  favoriteIds: string[] = []
): Results => {
  const info = new Map<string, CourseInfo>();
  const matches = new Map<string, TeeTime[]>();
  const failedIds = new Set<string>();
  const countsByDate: Record<string, number> = {};
  const favorites = new Set(favoriteIds);

  const distanceTo = (course: CourseInfo): number | undefined =>
    location && course.coordinates
      ? haversineDistance(location, course.coordinates)
      : undefined;

  /** The filters that rule a whole course in or out. */
  const wanted = (course: CourseInfo): boolean => {
    if (search.range && !course.hasRange) return false;
    if (search.favorites && !favorites.has(course.id)) return false;
    // Until we know where the person is, a distance limit can't rule anything out.
    if (search.within !== null && location) {
      const distance = distanceTo(course);
      if (distance === undefined || distance > search.within) return false;
    }
    return true;
  };

  search.dates.forEach((date) => {
    const courses = days[date];
    if (!courses) return;
    countsByDate[date] = 0;
    courses.forEach((course) => {
      info.set(course.id, toInfo(course));
      if (course.type !== "live") return;
      if (course.failed) failedIds.add(course.id);
      if (!wanted(course)) return;
      const matching = course.teeTimes.filter((teeTime) => matchesFilter(teeTime, search, now));
      countsByDate[date] += matching.length;
      if (search.day && search.day !== date) return;
      if (matching.length) matches.set(course.id, [...(matches.get(course.id) ?? []), ...matching]);
    });
  });

  const courses: CourseResult[] = [...matches.entries()].map(([id, teeTimes]) => {
    const course = info.get(id)!;
    const prices = teeTimes
      .map((teeTime) => teeTime.price)
      .filter((price): price is number => price !== undefined);
    return {
      course,
      teeTimes: [...teeTimes].sort(byDateThenTime),
      minPrice: prices.length ? Math.min(...prices) : undefined,
      distance: distanceTo(course),
    };
  });

  const byName = (a: CourseInfo, b: CourseInfo) => a.name.localeCompare(b.name);
  const all = [...info.values()].filter(wanted);

  return {
    courses,
    manual: all.filter((course) => course.type === "manual").sort(byName),
    unreachable: all.filter((course) => failedIds.has(course.id)).sort(byName),
    countsByDate,
    totalTeeTimes: courses.reduce((sum, result) => sum + result.teeTimes.length, 0),
  };
};

/** Compare optional numbers so that missing values always sort last. */
const ascending = (a: number | undefined, b: number | undefined): number => {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return a - b;
};

export const sortResults = (
  results: CourseResult[],
  sort: SortBy,
  favoriteIds: string[] = []
): CourseResult[] => {
  const favorites = new Set(favoriteIds);
  const byName = (a: CourseResult, b: CourseResult) =>
    a.course.name.localeCompare(b.course.name);
  const byRank = (a: CourseResult, b: CourseResult) => b.course.rank - a.course.rank;
  const byDistance = (a: CourseResult, b: CourseResult) => ascending(a.distance, b.distance);

  const comparators: Record<SortBy, Array<(a: CourseResult, b: CourseResult) => number>> = {
    // Favorites first, then the best courses, nearest first among equals.
    recommended: [
      (a, b) => Number(favorites.has(b.course.id)) - Number(favorites.has(a.course.id)),
      byRank,
      byDistance,
      byName,
    ],
    distance: [byDistance, byName],
    price: [(a, b) => ascending(a.minPrice, b.minPrice), byName],
    quality: [byRank, byName],
    name: [byName],
  };

  return [...results].sort((a, b) => {
    for (const compare of comparators[sort]) {
      const order = compare(a, b);
      if (order !== 0) return order;
    }
    return 0;
  });
};

/** Group tee times by date, preserving order. */
export const groupByDate = (teeTimes: TeeTime[]): Array<[string, TeeTime[]]> => {
  const groups = new Map<string, TeeTime[]>();
  teeTimes.forEach((teeTime) => {
    groups.set(teeTime.date, [...(groups.get(teeTime.date) ?? []), teeTime]);
  });
  return [...groups.entries()];
};
