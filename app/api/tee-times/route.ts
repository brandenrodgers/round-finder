import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  FRESH_SECONDS,
  PARTIAL_SECONDS,
  getTeeTimes,
  isSearchableDate,
} from "@/lib/teeTimesService";

// Every booking site has an 8s timeout, so this is comfortably enough.
export const maxDuration = 20;

/**
 * GET /api/tee-times?date=YYYY-MM-DD
 *
 * Tee times at every course for one day. Responses are cached at the CDN, so
 * most searches never reach the booking sites.
 */
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");

  if (!isSearchableDate(date)) {
    return NextResponse.json(
      { error: "date must be YYYY-MM-DD, from today up to 30 days ahead" },
      { status: 400 }
    );
  }

  const { response, complete } = await getTeeTimes(date);
  const maxAge = complete ? FRESH_SECONDS : PARTIAL_SECONDS;

  return NextResponse.json(response, {
    headers: {
      "Cache-Control": `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}`,
    },
  });
}
