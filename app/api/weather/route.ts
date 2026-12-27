import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { diffDays, isIsoDate } from "@/lib/dates";
import { DEFAULT_LOCATION, fetchWeather } from "@/lib/weather";

/**
 * GET /api/weather?start=YYYY-MM-DD&end=YYYY-MM-DD[&lat=..&lng=..]
 *
 * Daily forecasts keyed by date. Days beyond the forecast range are omitted.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const start = params.get("start");
  const end = params.get("end") ?? start;

  if (!isIsoDate(start) || !isIsoDate(end) || diffDays(start, end) < 0 || diffDays(start, end) > 16) {
    return NextResponse.json(
      { error: "start and end must be YYYY-MM-DD, at most 16 days apart" },
      { status: 400 }
    );
  }

  const lat = Number(params.get("lat") ?? NaN);
  const lng = Number(params.get("lng") ?? NaN);
  const hasLocation =
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  try {
    const days = await fetchWeather(hasLocation ? { lat, lng } : DEFAULT_LOCATION, start, end);
    return NextResponse.json(
      { days },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=1800, stale-while-revalidate=1800" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch weather" }, { status: 502 });
  }
}
