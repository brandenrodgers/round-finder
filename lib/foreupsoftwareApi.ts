import { http } from "./http.ts";
import { minutesOfDay, parseClockTime } from "./dates.ts";
import type { CourseOptions, Holes, LiveHandler, TeeTime } from "./types.ts";

// ForeUp response (only the fields we read)
export type ForeupTeeTime = {
  /** Course-local wall-clock time, e.g. "2026-04-18 07:30" */
  time: string;
  /** 9 or 18 for a fixed-length slot, or "9/18" when either can be booked. */
  holes: number | string;
  available_spots: number;
  available_spots_9?: number;
  available_spots_18?: number;
  /** The group sizes that can book the slot, e.g. ["2", "3", "4"]. */
  allowed_group_sizes?: Array<number | string>;
  /** Stays at 1 even on slots that `allowed_group_sizes` closes to singles. */
  minimum_players?: number | string;
  /** "Front"/"Back", or the name of a nine on courses with more than 18 holes. */
  teesheet_side_name?: string;
  /** Fees are dollars; 0 means that hole count isn't offered. */
  green_fee?: number | string;
  green_fee_9?: number | string;
  green_fee_18?: number | string;
};

const positive = (value: unknown): number | undefined => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

const feeFor = (teeTime: ForeupTeeTime, holes: Holes): number | undefined =>
  positive(holes === 9 ? teeTime.green_fee_9 : teeTime.green_fee_18) ??
  // The generic fee only describes this hole count when the slot is fixed to it.
  (teeTime.holes === holes ? positive(teeTime.green_fee) : undefined);

const spotsFor = (teeTime: ForeupTeeTime, holes: Holes): number => {
  const specific = holes === 9 ? teeTime.available_spots_9 : teeTime.available_spots_18;
  return typeof specific === "number" ? specific : teeTime.available_spots;
};

/** The smallest group that can book the slot. One unless the course says otherwise. */
const minGroup = (teeTime: ForeupTeeTime): number => {
  const sizes = (Array.isArray(teeTime.allowed_group_sizes) ? teeTime.allowed_group_sizes : [])
    .map(Number)
    .filter((size) => Number.isInteger(size) && size > 0);
  return sizes.length ? Math.min(...sizes) : positive(teeTime.minimum_players) ?? 1;
};

/**
 * Throws on a reply that isn't a tee sheet (a block page, an error, a changed
 * format), so the course is reported as unreachable. Read as an empty sheet it
 * would look fully booked, and nobody would know to check the course's site.
 */
export const formatForeupResponse = (
  resp: ForeupTeeTime[] | false,
  date: string,
  nineHoleOnly?: boolean
): TeeTime[] => {
  // ForeUp answers some courses with a bare `false` instead of an empty list.
  // The ones seen doing it were closed for the winter, so it means no times.
  if (resp === false) return [];
  if (!Array.isArray(resp)) throw new Error("ForeUp sent something other than a tee sheet");
  // Courses with several nines list the same time once per nine. Merge those
  // into one slot per time and hole count.
  const slots = new Map<string, TeeTime>();

  resp.forEach((teeTime) => {
    const time = parseClockTime(teeTime.time);
    if (!time) return;

    const holeOptions: Holes[] =
      teeTime.holes === 9 || teeTime.holes === 18
        ? [teeTime.holes]
        : nineHoleOnly
          ? [9]
          : [9, 18];

    holeOptions.forEach((holes) => {
      const availablePlayers = spotsFor(teeTime, holes);
      if (availablePlayers <= 0) return;
      const price = feeFor(teeTime, holes);
      const minPlayers = minGroup(teeTime);
      const key = `${minutesOfDay(time)}-${holes}`;
      const existing = slots.get(key);
      if (existing) {
        existing.availablePlayers = Math.max(existing.availablePlayers, availablePlayers);
        // Whichever nine takes the smaller group decides who can book this time.
        const smallest = Math.min(existing.minPlayers ?? 1, minPlayers);
        if (smallest > 1) existing.minPlayers = smallest;
        else delete existing.minPlayers;
        if (price !== undefined && (existing.price === undefined || price < existing.price)) {
          existing.price = price;
        }
        return;
      }
      slots.set(key, {
        date,
        time,
        holes,
        availablePlayers,
        ...(minPlayers > 1 ? { minPlayers } : {}),
        startSide: teeTime.teesheet_side_name?.toLowerCase() === "back" ? "back" : "front",
        price,
      });
    });
  });

  return [...slots.values()];
};

export const makeForeupsoftwareHandler = ({
  bookingClass,
  bookingId,
  scheduleId,
  ...course
}: CourseOptions & {
  bookingClass: number;
  bookingId: number;
  scheduleId: number;
}): LiveHandler => ({
  ...course,
  type: "live",
  bookLink: `https://foreupsoftware.com/index.php/booking/${bookingId}/${scheduleId}#teetimes`,
  fetchTeeTimes: async (date) => {
    const [year, month, day] = date.split("-");
    const { data } = await http.get<ForeupTeeTime[] | false>(
      "https://foreupsoftware.com/index.php/api/booking/times",
      {
        params: {
          booking_class: bookingClass,
          schedule_id: scheduleId,
          "schedule_ids[]": scheduleId,
          specials_only: 0,
          api_key: "no_limits",
          date: `${month}-${day}-${year}`,
          holes: "all",
          time: "all",
        },
      }
    );
    return formatForeupResponse(data, date, course.nineHoleOnly);
  },
});
