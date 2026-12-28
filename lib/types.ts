export type Coordinates = { lat: number; lng: number };
export type Holes = 9 | 18;
export type Players = 1 | 2 | 3 | 4;
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type ClockTime = { hours: number; minutes: number };

export type TeeTime = {
  /** Course-local calendar date, YYYY-MM-DD. */
  date: string;
  /** Course-local time of day. */
  time: ClockTime;
  holes: Holes;
  availablePlayers: number;
  /**
   * The smallest group the course will book into this slot, set only when it
   * is more than one. Courses often keep singles out of their busiest times.
   */
  minPlayers?: number;
  startSide: "front" | "back";
  /**
   * Green fee per player in USD, when the booking platform reports one. When a
   * slot has several rates (resident, senior, …) this is the lowest.
   */
  price?: number;
  /** The highest rate for the slot, set only when it differs from `price`. */
  priceMax?: number;
};

/** Everything the UI needs to know about a course, with no fetch logic. */
export type CourseInfo = {
  id: string;
  name: string;
  type: "live" | "manual";
  bookLink: string;
  image: string;
  rank: Rank;
  coordinates?: Coordinates;
  location?: string;
  nineHoleOnly?: boolean;
  hasRange?: boolean;
};

/** Shared options every handler factory accepts. */
export type CourseOptions = Omit<CourseInfo, "type" | "bookLink">;

export type LiveHandler = CourseInfo & {
  type: "live";
  /** Fetch and normalize tee times for one course-local date (YYYY-MM-DD). */
  fetchTeeTimes: (date: string) => Promise<TeeTime[]>;
};

export type ManualHandler = CourseInfo & { type: "manual" };

/** One course as returned by /api/tee-times for a single date. */
export type CourseDay = CourseInfo & {
  teeTimes: TeeTime[];
  /** True when the booking site could not be reached for this date. */
  failed?: boolean;
};

export type TeeTimesResponse = {
  date: string;
  courses: CourseDay[];
};

export type SortBy = "recommended" | "distance" | "price" | "quality" | "name";
