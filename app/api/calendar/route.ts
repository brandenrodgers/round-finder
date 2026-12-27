import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildCalendarEvent, parseLinkTime } from "@/lib/calendar";
import { findHandler } from "@/lib/courses";
import { isIsoDate } from "@/lib/dates";

/**
 * GET /api/calendar?courseId=..&date=YYYY-MM-DD&time=H-M&holes=9|18
 *
 * A calendar entry (.ics) for one tee time. It is served rather than built in
 * the browser because phones only offer "Add to Calendar" for a real URL.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const course = findHandler(params.get("courseId") ?? "");
  const date = params.get("date");
  const time = parseLinkTime(params.get("time"));
  const holes = Number(params.get("holes"));

  if (!course || !isIsoDate(date) || !time || (holes !== 9 && holes !== 18)) {
    return NextResponse.json({ error: "Unknown course, date, time or holes" }, { status: 400 });
  }

  return new NextResponse(buildCalendarEvent({ course, date, time, holes }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="tee-time-${course.id}-${date}.ics"`,
      "Cache-Control": "public, max-age=0, s-maxage=86400",
    },
  });
}
