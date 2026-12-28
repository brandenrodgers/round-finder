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

/** A course and how far away it is: all we know about one we have no times for. */
export type CourseListing = {
  course: CourseInfo;
  /** Miles from the person, when their location is known. */
  distance?: number;
};

export type CourseResult = CourseListing & {
  /** Matching tee times, ordered by date then time. */
  teeTimes: TeeTime[];
  /** Lowest green fee among the matching tee times. */
  minPrice?: number;
};

export type Results = {
  /** Courses with at least one matching tee time. */
  courses: CourseResult[];
  /** Courses whose booking sites can't be read. */
  manual: CourseListing[];
  /** Live courses whose booking site failed for at least one searched date. */
  unreachable: CourseListing[];
  /** The searched dates on which one of those sites failed, for trying again. */
  unreachableDates: string[];
  /** Matching tee times per searched date, ignoring the single-day filter. */
  countsByDate: Record<string, number>;
  totalTeeTimes: number;
};

export type Now = { date: string } & ClockTime;

type Filter = Pick<Search, "holes" | "players" | "from" | "to"> & { maxPrice?: number | null };

export const matchesFilter = (teeTime: TeeTime, filter: Filter, now: Now): boolean => {
  if (teeTime.holes !== filter.holes) return false;
  if (teeTime.availablePlayers < filter.players) return false;
  // Some slots only take groups, so a smaller party can't book them.
  if (filter.players < (teeTime.minPlayers ?? 1)) return false;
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
  const failedDates = new Set<string>();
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
      if (!wanted(course)) return;
      if (course.failed) {
        failedIds.add(course.id);
        failedDates.add(date);
      }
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
  const all = [...info.values()].filter(wanted).sort(byName);
  const toListing = (course: CourseInfo): CourseListing => ({ course, distance: distanceTo(course) });

  return {
    courses,
    manual: all.filter((course) => course.type === "manual").map(toListing),
    unreachable: all.filter((course) => failedIds.has(course.id)).map(toListing),
    unreachableDates: search.dates.filter((date) => failedDates.has(date)),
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

type Sortable = CourseListing & { minPrice?: number };

/** Order courses, with or without tee times, the way the sort menu asks. */
export const sortResults = <T extends Sortable>(
  results: T[],
  sort: SortBy,
  favoriteIds: string[] = []
): T[] => {
  const favorites = new Set(favoriteIds);
  const byName = (a: T, b: T) => a.course.name.localeCompare(b.course.name);
  const byRank = (a: T, b: T) => b.course.rank - a.course.rank;
  const byDistance = (a: T, b: T) => ascending(a.distance, b.distance);
  // Favorites first, then the best courses, nearest first among equals.
  const recommended = [
    (a: T, b: T) => Number(favorites.has(b.course.id)) - Number(favorites.has(a.course.id)),
    byRank,
    byDistance,
    byName,
  ];

  const comparators: Record<SortBy, Array<(a: T, b: T) => number>> = {
    recommended,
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

/** Order courses we have no tee times for. They have no prices, so that sort means recommended. */
export const sortListings = (
  listings: CourseListing[],
  sort: SortBy,
  favoriteIds: string[] = []
): CourseListing[] => sortResults(listings, sort === "price" ? "recommended" : sort, favoriteIds);

/** Why a course we can't read is worth pointing out. */
export type StandoutReason = "favorite" | "best" | "closer";
export type Standout = CourseListing & { reason: StandoutReason };

/** "Great" and up, the same line the rank badge draws. */
const STANDOUT_RANK = 7;

/**
 * The few unreadable courses worth a mention next to the real results: someone's
 * favorites, and well-rated courses that no course with tee times matches. A
 * course with times matches one without when it is rated at least as highly and,
 * where we know both distances, is no farther away.
 */
export const pickStandouts = (
  manual: CourseListing[],
  courses: CourseResult[],
  favoriteIds: string[] = [],
  limit = 2
): Standout[] => {
  const favorites = new Set(favoriteIds);

  const reasonFor = (listing: CourseListing): StandoutReason | null => {
    if (favorites.has(listing.course.id)) return "favorite";
    if (listing.course.rank < STANDOUT_RANK) return null;
    const asGood = courses.filter((result) => result.course.rank >= listing.course.rank);
    if (!asGood.length) return "best";
    const { distance } = listing;
    if (distance === undefined) return null;
    const matched = asGood.some((result) => result.distance === undefined || result.distance <= distance);
    return matched ? null : "closer";
  };

  const standouts = manual.flatMap((listing) => {
    const reason = reasonFor(listing);
    return reason ? [{ ...listing, reason }] : [];
  });
  return sortResults(standouts, "recommended", favoriteIds).slice(0, limit);
};

/** Group tee times by date, preserving order. */
export const groupByDate = (teeTimes: TeeTime[]): Array<[string, TeeTime[]]> => {
  const groups = new Map<string, TeeTime[]>();
  teeTimes.forEach((teeTime) => {
    groups.set(teeTime.date, [...(groups.get(teeTime.date) ?? []), teeTime]);
  });
  return [...groups.entries()];
};
