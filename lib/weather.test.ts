import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCalendarEvent, calendarUrl, parseLinkTime } from "./calendar.ts";
import { zonedTimeToInstant } from "./dates.ts";
import { finishesAfterSunset, parseOpenMeteo, parseOpenMeteoHourly, weatherAt } from "./weather.ts";

test("daily forecasts carry sunrise and sunset as course-local times", () => {
  const days = parseOpenMeteo({
    time: ["2026-12-29", "2026-12-30"],
    temperature_2m_max: [41.4, null],
    temperature_2m_min: [28.6, 20],
    weathercode: [3, 0],
    precipitation_probability_max: [20, 0],
    windspeed_10m_max: [11.7, 5],
    sunrise: ["2026-12-29T07:13", "2026-12-30T07:13"],
    sunset: ["2026-12-29T16:19", "2026-12-30T16:20"],
  });
  assert.deepEqual(days, {
    "2026-12-29": {
      high: 41,
      low: 29,
      wmoCode: 3,
      condition: "Overcast",
      precipChance: 20,
      windSpeed: 12,
      sunrise: { hours: 7, minutes: 13 },
      sunset: { hours: 16, minutes: 19 },
    },
  });
});

test("hourly forecasts are keyed by date and hour, daylight hours only", () => {
  const hours = parseOpenMeteoHourly({
    time: ["2026-12-29T03:00", "2026-12-29T08:00", "2026-12-29T09:00", "2026-12-30T08:00"],
    temperature_2m: [30, 33.6, null, 25],
    precipitation_probability: [0, 15, 20, null],
    windspeed_10m: [4, 8.4, 9, 12],
    weathercode: [0, 2, 3, 71],
  });
  assert.deepEqual(hours, {
    "2026-12-29": { 8: { temp: 34, precipChance: 15, windSpeed: 8, wmoCode: 2 } },
    "2026-12-30": { 8: { temp: 25, precipChance: 0, windSpeed: 12, wmoCode: 71 } },
  });
  assert.equal(weatherAt(hours, { date: "2026-12-29", time: { hours: 8, minutes: 40 } })?.temp, 34);
  assert.equal(weatherAt(hours, { date: "2026-12-29", time: { hours: 9, minutes: 0 } }), undefined);
  assert.equal(weatherAt(undefined, { date: "2026-12-29", time: { hours: 8, minutes: 0 } }), undefined);
});

test("finishesAfterSunset allows about 4½ hours for 18 holes and 2¼ for 9", () => {
  const sunset = { hours: 16, minutes: 19 };
  assert.equal(finishesAfterSunset({ time: { hours: 11, minutes: 40 }, holes: 18 }, sunset), false);
  assert.equal(finishesAfterSunset({ time: { hours: 12, minutes: 0 }, holes: 18 }, sunset), true);
  assert.equal(finishesAfterSunset({ time: { hours: 14, minutes: 0 }, holes: 9 }, sunset), false);
  assert.equal(finishesAfterSunset({ time: { hours: 14, minutes: 10 }, holes: 9 }, sunset), true);
  assert.equal(finishesAfterSunset({ time: { hours: 15, minutes: 0 }, holes: 18 }, undefined), false);
});

test("zonedTimeToInstant handles standard time, daylight time and the changeover", () => {
  const at = (date: string, hours: number, minutes = 0) =>
    zonedTimeToInstant(date, { hours, minutes }).toISOString();
  assert.equal(at("2026-12-29", 8, 10), "2026-12-29T13:10:00.000Z"); // EST, UTC-5
  assert.equal(at("2026-07-04", 7, 30), "2026-07-04T11:30:00.000Z"); // EDT, UTC-4
  assert.equal(at("2026-03-08", 9), "2026-03-08T13:00:00.000Z"); // clocks went forward at 2 am
  assert.equal(at("2026-11-01", 9), "2026-11-01T14:00:00.000Z"); // clocks went back at 2 am
});

test("calendar links and events", () => {
  const course = {
    id: "widowsWalk",
    name: "Widow's Walk Golf Course",
    location: "Scituate, MA",
    bookLink: "https://foreupsoftware.com/index.php/booking/20615/5425#teetimes",
  };
  const teeTime = { date: "2026-07-04", time: { hours: 7, minutes: 30 }, holes: 18 as const };
  assert.equal(calendarUrl(course, teeTime), "/api/calendar?courseId=widowsWalk&date=2026-07-04&time=7-30&holes=18");
  assert.deepEqual(parseLinkTime("7-30"), { hours: 7, minutes: 30 });
  assert.equal(parseLinkTime("25-00"), null);
  assert.equal(parseLinkTime("7:30"), null);
  assert.equal(parseLinkTime(undefined), null);

  const ics = buildCalendarEvent({ course, ...teeTime, createdAt: new Date("2026-07-01T12:00:00Z") });
  const lines = ics.split("\r\n");
  assert.equal(lines[0], "BEGIN:VCALENDAR");
  assert.equal(lines.at(-2), "END:VCALENDAR");
  assert.ok(lines.includes("DTSTART:20260704T113000Z"));
  assert.ok(lines.includes("DTEND:20260704T160000Z")); // 4½ hours later
  assert.ok(lines.includes("DTSTAMP:20260701T120000Z"));
  assert.ok(lines.includes("SUMMARY:Golf at Widow's Walk Golf Course"));
  assert.ok(lines.includes("LOCATION:Widow's Walk Golf Course\\, Scituate\\, MA"));
  assert.ok(lines.every((line) => line.length <= 75), "long lines are folded");
  assert.match(ics.replace(/\r\n /g, ""), /does not book it\. Book with the course: https:\/\/foreupsoftware\.com/);
});
