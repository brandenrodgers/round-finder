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

export const formatForeupResponse = (
  resp: ForeupTeeTime[],
  date: string,
  nineHoleOnly?: boolean
): TeeTime[] => {
  if (!Array.isArray(resp)) return [];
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
      const key = `${minutesOfDay(time)}-${holes}`;
      const existing = slots.get(key);
      if (existing) {
        existing.availablePlayers = Math.max(existing.availablePlayers, availablePlayers);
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
    const { data } = await http.get<ForeupTeeTime[]>(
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
