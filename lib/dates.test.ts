import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  diffDays,
  formatClock,
  formatHour,
  formatRelativeDate,
  isIsoDate,
  normalizeDate,
  parseClockTime,
  weekdayOf,
  zonedNow,
} from "./dates.ts";

test("isIsoDate accepts real dates only", () => {
  assert.equal(isIsoDate("2026-04-18"), true);
  assert.equal(isIsoDate("2026-02-30"), false);
  assert.equal(isIsoDate("04/18/2026"), false);
  assert.equal(isIsoDate("2026-4-18"), false);
  assert.equal(isIsoDate(null), false);
});

test("date arithmetic crosses months, years and DST changes", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2026-03-07", 2), "2026-03-09"); // spring forward
  assert.equal(diffDays("2026-10-31", "2026-11-02"), 2); // fall back
  assert.equal(diffDays("2026-04-18", "2026-04-17"), -1);
  assert.equal(weekdayOf("2026-04-18"), 6);
});

test("zonedNow reports the course-local date and time", () => {
  // 02:30 UTC on Apr 19 is still the evening of Apr 18 in Boston (EDT, UTC-4).
  assert.deepEqual(zonedNow(new Date("2026-04-19T02:30:00Z")), {
    date: "2026-04-18",
    hours: 22,
    minutes: 30,
  });
  // Midnight must be hour 0, not 24.
  assert.equal(zonedNow(new Date("2026-04-18T04:05:00Z")).hours, 0);
});

test("parseClockTime converts instants to course time", () => {
  // TeeItUp sends UTC. 11:30Z is 7:30 am during daylight time…
  assert.deepEqual(parseClockTime("2026-04-18T11:30:00.000Z"), { hours: 7, minutes: 30 });
  // …and 6:30 am during standard time.
  assert.deepEqual(parseClockTime("2026-12-30T11:30:00.000Z"), { hours: 6, minutes: 30 });
  assert.deepEqual(parseClockTime("2026-04-18T07:30:00-04:00"), { hours: 7, minutes: 30 });
});

test("parseClockTime reads wall-clock strings as written", () => {
  assert.deepEqual(parseClockTime("2026-04-18 07:30"), { hours: 7, minutes: 30 });
  assert.deepEqual(parseClockTime("2026-04-18T16:05:00"), { hours: 16, minutes: 5 });
  assert.deepEqual(parseClockTime("07:30:00"), { hours: 7, minutes: 30 });
  assert.deepEqual(parseClockTime("9:05"), { hours: 9, minutes: 5 });
});

test("parseClockTime rejects junk", () => {
  assert.equal(parseClockTime("soon"), null);
  assert.equal(parseClockTime("25:00"), null);
  assert.equal(parseClockTime("not-a-dateTZ"), null);
});

test("formatting", () => {
  assert.equal(formatClock({ hours: 7, minutes: 5 }), "7:05 am");
  assert.equal(formatClock({ hours: 12, minutes: 0 }), "12:00 pm");
  assert.equal(formatClock({ hours: 0, minutes: 30 }), "12:30 am");
  assert.equal(formatHour(18), "6 pm");
  assert.equal(formatRelativeDate("2026-04-18", "2026-04-18"), "Today");
  assert.equal(formatRelativeDate("2026-04-19", "2026-04-18"), "Tomorrow");
  assert.equal(formatRelativeDate("2026-04-25", "2026-04-18"), "Sat, Apr 25");
});

test("normalizeDate accepts ISO and legacy share-link dates", () => {
  assert.equal(normalizeDate("2026-04-18"), "2026-04-18");
  assert.equal(normalizeDate("04/18/2026"), "2026-04-18");
  assert.equal(normalizeDate("4/8/2026"), "2026-04-08");
  assert.equal(normalizeDate("13/40/2026"), null);
  assert.equal(normalizeDate(undefined), null);
});
