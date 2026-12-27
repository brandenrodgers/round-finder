import { http } from "./http.ts";
import { parseClockTime } from "./dates.ts";
import type { CourseOptions, LiveHandler, TeeTime } from "./types.ts";

// Chronogolf response (only the fields we read)
export type ChronogolfTeeTime = {
  /** Course-local wall-clock time, "HH:MM" */
  start_time: string;
  /** 1 = front, 10 = back */
  hole: number;
  out_of_capacity: boolean;
  frozen: boolean;
  /** One entry per bookable player; fees are dollars. */
  green_fees?: Array<{ green_fee?: number | string | null }>;
};

const lowestFee = (teeTime: ChronogolfTeeTime): number | undefined => {
  const fees = (teeTime.green_fees ?? [])
    .map((fee) => Number(fee?.green_fee))
    .filter((fee) => Number.isFinite(fee) && fee > 0);
  return fees.length ? Math.min(...fees) : undefined;
};

export const formatChronogolfResponse = (
  resp: ChronogolfTeeTime[],
  date: string
): TeeTime[] => {
  if (!Array.isArray(resp)) return [];
  const result: TeeTime[] = [];

  resp
    .filter((teeTime) => !teeTime.out_of_capacity && !teeTime.frozen)
    .forEach((teeTime) => {
      const time = parseClockTime(teeTime.start_time);
      if (!time) return;
      const base = {
        date,
        time,
        // Chronogolf doesn't report open spots; an unfrozen slot can take a foursome.
        availablePlayers: 4,
        startSide: teeTime.hole === 10 ? ("back" as const) : ("front" as const),
      };
      // The request asks for 18-hole rates, so the fee only applies to 18.
      result.push({ ...base, holes: 9 });
      result.push({ ...base, holes: 18, price: lowestFee(teeTime) });
    });

  return result;
};

export const makeChronogolfHandler = ({
  clubId,
  courseId,
  affiliationTypeId,
  bookLink,
  ...course
}: CourseOptions & {
  clubId: number;
  courseId: number;
  affiliationTypeId: number;
  bookLink?: string;
}): LiveHandler => ({
  ...course,
  type: "live",
  bookLink: bookLink ?? `https://www.chronogolf.com/club/${clubId}#!`,
  fetchTeeTimes: async (date) => {
    const { data } = await http.get<ChronogolfTeeTime[]>(
      `https://www.chronogolf.com/marketplace/clubs/${clubId}/teetimes`,
      {
        params: {
          date,
          course_id: courseId,
          "affiliation_type_ids[]": affiliationTypeId,
          nb_holes: 18,
        },
      }
    );
    return formatChronogolfResponse(data, date);
  },
});
