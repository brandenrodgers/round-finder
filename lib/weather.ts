import { COURSE_TIME_ZONE, minutesOfDay, parseClockTime } from "./dates.ts";
import type { ClockTime, Coordinates, Holes, TeeTime } from "./types.ts";

export type WeatherData = {
  high: number;
  low: number;
  condition: string;
  precipChance: number;
  windSpeed: number;
  wmoCode: number;
  /** Course-local times of day. */
  sunrise?: ClockTime;
  sunset?: ClockTime;
};

/** Forecasts keyed by YYYY-MM-DD. Dates beyond the forecast range are absent. */
export type WeatherByDate = Record<string, WeatherData>;

/** The forecast for one hour of one day. */
export type HourWeather = {
  temp: number;
  precipChance: number;
  windSpeed: number;
  wmoCode: number;
};

/** Hourly forecasts keyed by YYYY-MM-DD, then by hour of the day (0–23). */
export type HourlyByDate = Record<string, Record<number, HourWeather>>;

export type Forecast = { days: WeatherByDate; hours: HourlyByDate };

/** Golf happens in daylight, so the hours outside this range aren't worth sending. */
const FIRST_HOUR = 5;
const LAST_HOUR = 21;

/** Roughly how long a round takes, used to tell whether it will finish in daylight. */
export const ROUND_MINUTES: Record<Holes, number> = { 9: 135, 18: 270 };

/** The forecast for the hour a tee time starts in. */
export const weatherAt = (
  hours: HourlyByDate | undefined,
  teeTime: Pick<TeeTime, "date" | "time">
): HourWeather | undefined => hours?.[teeTime.date]?.[teeTime.time.hours];

/** True when a round starting at this tee time would still be going at sunset. */
export const finishesAfterSunset = (
  teeTime: Pick<TeeTime, "time" | "holes">,
  sunset: ClockTime | undefined
): boolean =>
  sunset !== undefined &&
  minutesOfDay(teeTime.time) + ROUND_MINUTES[teeTime.holes] > minutesOfDay(sunset);

/** Downtown Boston, used until we know where the person is. */
export const DEFAULT_LOCATION: Coordinates = { lat: 42.36, lng: -71.06 };

export function wmoToCondition(code: number): string {
  if (code === 0) return "Clear";
  if (code <= 2) return "Mostly clear";
  if (code === 3) return "Overcast";
  if (code <= 48) return "Foggy";
  if (code <= 55) return "Drizzle";
  if (code <= 65) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorms";
}

export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export function wmoToKind(code: number): WeatherKind {
  if (code === 0) return "clear";
  if (code <= 2) return "partly";
  if (code === 3) return "cloudy";
  if (code <= 48) return "fog";
  if (code <= 65) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain";
  if (code <= 86) return "snow";
  return "storm";
}

/** Round to about a mile so forecasts cache well and precise locations aren't sent on. */
export const roundCoordinates = ({ lat, lng }: Coordinates): Coordinates => ({
  lat: Math.round(lat * 50) / 50,
  lng: Math.round(lng * 50) / 50,
});

type OpenMeteoDaily = {
  time?: string[];
  temperature_2m_max?: Array<number | null>;
  temperature_2m_min?: Array<number | null>;
  weathercode?: Array<number | null>;
  precipitation_probability_max?: Array<number | null>;
  windspeed_10m_max?: Array<number | null>;
  /** Course-local wall-clock times, e.g. "2026-04-18T05:58". */
  sunrise?: Array<string | null>;
  sunset?: Array<string | null>;
};

type OpenMeteoHourly = {
  /** Course-local wall-clock times, e.g. "2026-04-18T07:00". */
  time?: string[];
  temperature_2m?: Array<number | null>;
  precipitation_probability?: Array<number | null>;
  windspeed_10m?: Array<number | null>;
  weathercode?: Array<number | null>;
};

const clockOrUndefined = (value: string | null | undefined): ClockTime | undefined =>
  (value ? parseClockTime(value) : null) ?? undefined;

export const parseOpenMeteo = (daily: OpenMeteoDaily | undefined): WeatherByDate => {
  const result: WeatherByDate = {};
  (daily?.time ?? []).forEach((date, i) => {
    const high = daily?.temperature_2m_max?.[i];
    const low = daily?.temperature_2m_min?.[i];
    const code = daily?.weathercode?.[i];
    if (typeof high !== "number" || typeof low !== "number" || typeof code !== "number") return;
    result[date] = {
      high: Math.round(high),
      low: Math.round(low),
      wmoCode: code,
      condition: wmoToCondition(code),
      precipChance: daily?.precipitation_probability_max?.[i] ?? 0,
      windSpeed: Math.round(daily?.windspeed_10m_max?.[i] ?? 0),
      sunrise: clockOrUndefined(daily?.sunrise?.[i]),
      sunset: clockOrUndefined(daily?.sunset?.[i]),
    };
  });
  return result;
};

export const parseOpenMeteoHourly = (hourly: OpenMeteoHourly | undefined): HourlyByDate => {
  const result: HourlyByDate = {};
  (hourly?.time ?? []).forEach((stamp, i) => {
    const [date] = stamp.split("T");
    const hour = parseClockTime(stamp)?.hours;
    const temp = hourly?.temperature_2m?.[i];
    const code = hourly?.weathercode?.[i];
    if (hour === undefined || hour < FIRST_HOUR || hour > LAST_HOUR) return;
    if (typeof temp !== "number" || typeof code !== "number") return;
    (result[date] ??= {})[hour] = {
      temp: Math.round(temp),
      wmoCode: code,
      precipChance: hourly?.precipitation_probability?.[i] ?? 0,
      windSpeed: Math.round(hourly?.windspeed_10m?.[i] ?? 0),
    };
  });
  return result;
};

/**
 * Server-side: forecasts from Open-Meteo for an inclusive date range. Daily
 * always; hour by hour as well when asked for.
 */
export const fetchWeather = async (
  location: Coordinates,
  start: string,
  end: string,
  { hourly = false }: { hourly?: boolean } = {}
): Promise<Forecast> => {
  const { lat, lng } = roundCoordinates(location);
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max,windspeed_10m_max,sunrise,sunset"
  );
  if (hourly) {
    url.searchParams.set("hourly", "temperature_2m,precipitation_probability,windspeed_10m,weathercode");
  }
  url.searchParams.set("temperature_unit", "fahrenheit");
  url.searchParams.set("windspeed_unit", "mph");
  url.searchParams.set("timezone", COURSE_TIME_ZONE);
  url.searchParams.set("start_date", start);
  url.searchParams.set("end_date", end);

  const resp = await fetch(url, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(6000),
  });
  if (!resp.ok) throw new Error(`Open-Meteo responded ${resp.status}`);
  const data = (await resp.json()) as { daily?: OpenMeteoDaily; hourly?: OpenMeteoHourly };
  return { days: parseOpenMeteo(data.daily), hours: parseOpenMeteoHourly(data.hourly) };
};
