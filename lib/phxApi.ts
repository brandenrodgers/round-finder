import { http } from "./http.ts";
import { parseClockTime } from "./dates.ts";
import type { CourseOptions, Holes, LiveHandler, TeeTime } from "./types.ts";

// PHX / TeeItUp response (only the fields we read)
export type PHXRate = {
  holes: number;
  /** Fees are integer cents. A rate carries a walking fee, a cart fee, or both. */
  greenFeeWalking?: number;
  greenFeeCart?: number;
};

export type PHXTeeTime = {
  /** UTC instant, e.g. "2026-04-18T11:30:00.000Z" */
  teetime: string;
  backNine: boolean;
  rates: PHXRate[];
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

export const formatPHXResponse = (resp: PHXResponse, date: string): TeeTime[] => {
  const result: TeeTime[] = [];
  const teeTimes = Array.isArray(resp) ? resp[0]?.teetimes ?? [] : [];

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
