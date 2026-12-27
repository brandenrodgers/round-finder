import { COURSE_TIME_ZONE } from "./dates.ts";
import type { Coordinates } from "./types.ts";

export type WeatherData = {
  high: number;
  low: number;
  condition: string;
  precipChance: number;
  windSpeed: number;
  wmoCode: number;
};

/** Forecasts keyed by YYYY-MM-DD. Dates beyond the forecast range are absent. */
export type WeatherByDate = Record<string, WeatherData>;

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
};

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
    };
  });
  return result;
};

/** Server-side: daily forecasts from Open-Meteo for an inclusive date range. */
export const fetchWeather = async (
  location: Coordinates,
  start: string,
  end: string
): Promise<WeatherByDate> => {
  const { lat, lng } = roundCoordinates(location);
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max,windspeed_10m_max"
  );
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
  const data = (await resp.json()) as { daily?: OpenMeteoDaily };
  return parseOpenMeteo(data.daily);
};
