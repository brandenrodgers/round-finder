import { http } from "./http.ts";
import { parseClockTime } from "./dates.ts";
import type { CourseOptions, Holes, LiveHandler, TeeTime } from "./types.ts";

// PHX / TeeItUp response (only the fields we read)
export type PHXRate = {
  holes: number;
  /** The group sizes this rate can be booked for, e.g. [2, 3, 4]. */
  allowedPlayers?: number[];
  /** Fees are integer cents. A rate carries a walking fee, a cart fee, or both. */
  greenFeeWalking?: number;
  greenFeeCart?: number;
};

export type PHXTeeTime = {
  /** UTC instant, e.g. "2026-04-18T11:30:00.000Z" */
  teetime: string;
  backNine: boolean;
  rates: PHXRate[];
  /** The smallest group the slot can be booked for. */
  minPlayers?: number;
  maxPlayers: number;
};

export type PHXResponse = Array<{ teetimes?: PHXTeeTime[] }>;

/**
 * A slot usually lists several rates for the same round (resident, senior, …),
 * so report the range. Walking rates are preferred; riding rates are only used
 * when a slot has no walking rate, since they bundle the cart.
 */
const feeRange = (
  rates: PHXRate[],
  holes: Holes
): Pick<TeeTime, "price" | "priceMax"> => {
  const forHoles = rates.filter((rate) => rate.holes === holes);
  const valid = (fee: unknown): fee is number => typeof fee === "number" && fee > 0;
  const walking = forHoles.map((rate) => rate.greenFeeWalking).filter(valid);
  const fees = walking.length ? walking : forHoles.map((rate) => rate.greenFeeCart).filter(valid);
  if (!fees.length) return {};
  const min = Math.min(...fees) / 100;
  const max = Math.max(...fees) / 100;
  return max > min ? { price: min, priceMax: max } : { price: min };
};

/**
 * The smallest group that can book a slot for this many holes, when it is more
 * than one. The rates say so for each hole count; the slot's own figure covers
 * a rate that doesn't.
 */
const minGroup = (teeTime: PHXTeeTime, holes: Holes): Pick<TeeTime, "minPlayers"> => {
  const sizes = (teeTime.rates ?? [])
    .filter((rate) => rate.holes === holes)
    .flatMap((rate) => (Array.isArray(rate.allowedPlayers) ? rate.allowedPlayers : []))
    .filter((size) => Number.isInteger(size) && size > 0);
  const min = sizes.length ? Math.min(...sizes) : teeTime.minPlayers;
  return typeof min === "number" && min > 1 ? { minPlayers: min } : {};
};

/**
 * Throws on a reply that isn't a tee sheet (a block page, an error, a changed
 * format), so the course is reported as unreachable. Read as an empty sheet it
 * would look fully booked, and nobody would know to check the course's site.
 */
export const formatPHXResponse = (resp: PHXResponse, date: string): TeeTime[] => {
  const result: TeeTime[] = [];
  // A closed course still answers with one entry holding an empty list.
  const unreadable =
    !Array.isArray(resp) || (resp.length > 0 && !Array.isArray(resp[0]?.teetimes));
  if (unreadable) throw new Error("TeeItUp sent something other than a tee sheet");
  const teeTimes = resp[0]?.teetimes ?? [];

  teeTimes.forEach((teeTime) => {
    const time = parseClockTime(teeTime.teetime);
    if (!time) return;
    const rates = teeTime.rates ?? [];
    ([9, 18] as const).forEach((holes) => {
      if (!rates.some((rate) => rate.holes === holes)) return;
      result.push({
        date,
        time,
        holes,
        availablePlayers: teeTime.maxPlayers,
        ...minGroup(teeTime, holes),
        startSide: teeTime.backNine ? "back" : "front",
        ...feeRange(rates, holes),
      });
    });
  });

  return result;
};

export const makePHXHandler = ({
  facilityAlias,
  facilityId,
  ...course
}: CourseOptions & { facilityAlias: string; facilityId: number }): LiveHandler => ({
  ...course,
  type: "live",
  bookLink: `https://${facilityAlias}.book.teeitup.golf/?course=${facilityId}`,
  fetchTeeTimes: async (date) => {
    const { data } = await http.get<PHXResponse>(
      "https://phx-api-be-east-1b.kenna.io/v2/tee-times",
      {
        headers: { "X-Be-Alias": facilityAlias },
        params: { facilityIds: facilityId, date },
      }
    );
    return formatPHXResponse(data, date);
  },
});
