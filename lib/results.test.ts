import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildResults,
  groupByDate,
  matchesFilter,
  pickStandouts,
  sortListings,
  sortResults,
} from "./results.ts";
import { DEFAULT_PREFERENCES } from "./search.ts";
import type { Search } from "./search.ts";
import type { CourseDay, TeeTime } from "./types.ts";

const SAT = "2026-04-18";
const SUN = "2026-04-19";
const NOW = { date: "2026-04-15", hours: 9, minutes: 0 };

const teeTime = (date: string, hours: number, extra: Partial<TeeTime> = {}): TeeTime => ({
  date,
  time: { hours, minutes: 0 },
  holes: 18,
  availablePlayers: 4,
  startSide: "front",
  ...extra,
});

const course = (id: string, teeTimes: TeeTime[], extra: Partial<CourseDay> = {}): CourseDay => ({
  id,
  name: id,
  type: "live",
  bookLink: `https://example.com/${id}`,
  image: "",
  rank: 5,
  teeTimes,
  ...extra,
});

const search = (extra: Partial<Search> = {}): Search => ({
  ...DEFAULT_PREFERENCES,
  holes: 18,
  players: 2,
  from: 7,
  to: 11,
  dates: [SAT],
  day: null,
  view: "list",
  ...extra,
});

test("matchesFilter checks holes, group size and the time window inclusively", () => {
  const filter = search();
  assert.equal(matchesFilter(teeTime(SAT, 7), filter, NOW), true);
  assert.equal(matchesFilter(teeTime(SAT, 11), filter, NOW), true);
  assert.equal(matchesFilter(teeTime(SAT, 11, { time: { hours: 11, minutes: 10 } }), filter, NOW), false);
  assert.equal(matchesFilter(teeTime(SAT, 6), filter, NOW), false);
  assert.equal(matchesFilter(teeTime(SAT, 8, { holes: 9 }), filter, NOW), false);
  assert.equal(matchesFilter(teeTime(SAT, 8, { availablePlayers: 1 }), filter, NOW), false);
  // A slot that only takes groups is hidden from anyone with fewer players.
  assert.equal(matchesFilter(teeTime(SAT, 8, { minPlayers: 2 }), filter, NOW), true);
  assert.equal(matchesFilter(teeTime(SAT, 8, { minPlayers: 3 }), filter, NOW), false);
  assert.equal(matchesFilter(teeTime(SAT, 8, { minPlayers: 2 }), { ...filter, players: 1 }, NOW), false);
});

test("matchesFilter hides times that have already passed today", () => {
  const today = { date: SAT, hours: 9, minutes: 30 };
  assert.equal(matchesFilter(teeTime(SAT, 9), search(), today), false);
  assert.equal(matchesFilter(teeTime(SAT, 10), search(), today), true);
  assert.equal(matchesFilter(teeTime(SUN, 8), search(), today), true);
});

test("buildResults merges days, counts per day and tracks prices", () => {
  const results = buildResults(
    {
      [SAT]: [
        course("alpha", [teeTime(SAT, 8, { price: 50 }), teeTime(SAT, 15)]),
        course("bravo", [], { failed: true }),
        course("manual", [], { type: "manual" }),
      ],
      [SUN]: [course("alpha", [teeTime(SUN, 9, { price: 42 })]), course("bravo", [teeTime(SUN, 10)])],
    },
    search({ dates: [SAT, SUN] }),
    NOW
  );

  assert.deepEqual(results.countsByDate, { [SAT]: 1, [SUN]: 2 });
  assert.equal(results.totalTeeTimes, 3);
  const alpha = results.courses.find((r) => r.course.id === "alpha")!;
  assert.deepEqual(alpha.teeTimes.map((t) => t.date), [SAT, SUN]);
  assert.equal(alpha.minPrice, 42);
  assert.deepEqual(results.manual.map((c) => c.course.id), ["manual"]);
  assert.deepEqual(results.unreachable.map((c) => c.course.id), ["bravo"]);
  assert.deepEqual(results.unreachableDates, [SAT]);
});

test("buildResults narrows to one day without changing the per-day counts", () => {
  const results = buildResults(
    { [SAT]: [course("alpha", [teeTime(SAT, 8)])], [SUN]: [course("bravo", [teeTime(SUN, 9)])] },
    search({ dates: [SAT, SUN], day: SUN }),
    NOW
  );
  assert.deepEqual(results.courses.map((r) => r.course.id), ["bravo"]);
  assert.deepEqual(results.countsByDate, { [SAT]: 1, [SUN]: 1 });
});

test("buildResults works while days are still loading, and applies the range filter", () => {
  const results = buildResults(
    { [SAT]: [course("alpha", [teeTime(SAT, 8)]), course("bravo", [teeTime(SAT, 8)], { hasRange: true })] },
    search({ dates: [SAT, SUN], range: true }),
    NOW
  );
  assert.deepEqual(results.courses.map((r) => r.course.id), ["bravo"]);
  assert.deepEqual(results.countsByDate, { [SAT]: 1 });
});

test("a price limit hides dearer tee times and ones with no listed price", () => {
  const results = buildResults(
    {
      [SAT]: [
        course("alpha", [teeTime(SAT, 8, { price: 35 }), teeTime(SAT, 9, { price: 60 })]),
        course("bravo", [teeTime(SAT, 8)]),
      ],
    },
    search({ maxPrice: 40 }),
    NOW
  );
  assert.deepEqual(results.courses.map((r) => [r.course.id, r.teeTimes.length]), [["alpha", 1]]);
  assert.deepEqual(results.countsByDate, { [SAT]: 1 });
});

test("favorites-only and distance filters apply to every kind of course", () => {
  const boston = { lat: 42.36, lng: -71.06 };
  const near = { coordinates: { lat: 42.4, lng: -71.1 } }; // about 3 miles
  const far = { coordinates: { lat: 42.9, lng: -71.4 } }; // about 40 miles
  const days = {
    [SAT]: [
      course("alpha", [teeTime(SAT, 8)], near),
      course("bravo", [teeTime(SAT, 8)], far),
      course("charlie", [], { ...far, failed: true }),
      course("delta", [], { ...near, type: "manual" }),
      course("echo", [], { ...far, type: "manual" }),
    ],
  };
  const ids = (results: ReturnType<typeof buildResults>) => ({
    courses: results.courses.map((r) => r.course.id),
    manual: results.manual.map((c) => c.course.id),
    unreachable: results.unreachable.map((c) => c.course.id),
  });

  assert.deepEqual(ids(buildResults(days, search({ within: 10 }), NOW, boston)), {
    courses: ["alpha"],
    manual: ["delta"],
    unreachable: [],
  });
  // Without a location the distance limit can't be applied, so nothing is hidden.
  assert.deepEqual(ids(buildResults(days, search({ within: 10 }), NOW, null)).courses, ["alpha", "bravo"]);

  assert.deepEqual(ids(buildResults(days, search({ favorites: true }), NOW, null, ["bravo", "echo"])), {
    courses: ["bravo"],
    manual: ["echo"],
    unreachable: [],
  });
});

test("buildResults computes distance when location is known", () => {
  const results = buildResults(
    { [SAT]: [course("alpha", [teeTime(SAT, 8)], { coordinates: { lat: 42.36, lng: -71.06 } })] },
    search(),
    NOW,
    { lat: 42.36, lng: -71.06 }
  );
  assert.equal(results.courses[0].distance, 0);
});

test("courses without tee times carry a distance, and a filtered-out failure isn't reported", () => {
  const boston = { lat: 42.36, lng: -71.06 };
  const days = {
    [SAT]: [
      course("alpha", [], { type: "manual", coordinates: boston }),
      course("bravo", [], { failed: true, coordinates: { lat: 42.9, lng: -71.4 } }),
    ],
  };
  const all = buildResults(days, search(), NOW, boston);
  assert.equal(all.manual[0].distance, 0);
  assert.equal(Math.round(all.unreachable[0].distance!), 41);

  const nearby = buildResults(days, search({ within: 10 }), NOW, boston);
  assert.deepEqual(nearby.unreachable, []);
  assert.deepEqual(nearby.unreachableDates, []);
});

test("sortResults", () => {
  const make = (id: string, rank: number, distance?: number, minPrice?: number) => ({
    course: { ...course(id, []), rank: rank as 5 },
    teeTimes: [],
    distance,
    minPrice,
  });
  const list = [make("delta", 5, 3, 40), make("alpha", 9, 20), make("charlie", 9, 5, 60), make("bravo", 3, 1, 25)];
  const ids = (sort: Parameters<typeof sortResults>[1], favorites: string[] = []) =>
    sortResults(list, sort, favorites).map((r) => r.course.id);

  assert.deepEqual(ids("recommended"), ["charlie", "alpha", "delta", "bravo"]);
  assert.deepEqual(ids("recommended", ["bravo"]), ["bravo", "charlie", "alpha", "delta"]);
  assert.deepEqual(ids("distance"), ["bravo", "delta", "charlie", "alpha"]);
  assert.deepEqual(ids("price"), ["bravo", "delta", "charlie", "alpha"]); // no price sorts last
  assert.deepEqual(ids("quality"), ["alpha", "charlie", "delta", "bravo"]);
  assert.deepEqual(ids("name"), ["alpha", "bravo", "charlie", "delta"]);
});

const listing = (id: string, rank: number, distance?: number) => ({
  course: { ...course(id, [], { type: "manual" }), rank: rank as 5 },
  distance,
});
const result = (id: string, rank: number, distance?: number) => ({
  course: { ...course(id, []), rank: rank as 5 },
  teeTimes: [teeTime(SAT, 8)],
  distance,
});

test("sortListings follows the sort menu, treating price as recommended", () => {
  const list = [listing("delta", 5, 3), listing("alpha", 9, 20), listing("charlie", 9, 5), listing("bravo", 3, 1)];
  const ids = (sort: Parameters<typeof sortListings>[1], favorites: string[] = []) =>
    sortListings(list, sort, favorites).map((l) => l.course.id);

  assert.deepEqual(ids("recommended"), ["charlie", "alpha", "delta", "bravo"]);
  assert.deepEqual(ids("price"), ids("recommended"));
  assert.deepEqual(ids("price", ["bravo"]), ["bravo", "charlie", "alpha", "delta"]);
  assert.deepEqual(ids("distance"), ["bravo", "delta", "charlie", "alpha"]);
  assert.deepEqual(ids("name"), ["alpha", "bravo", "charlie", "delta"]);
});

test("pickStandouts promotes well-rated courses that no result matches", () => {
  const pick = (...args: Parameters<typeof pickStandouts>) =>
    pickStandouts(...args).map((s) => [s.course.id, s.reason]);

  // Nothing with tee times is rated as highly.
  assert.deepEqual(pick([listing("alpha", 9, 30)], [result("live", 8, 1)]), [["alpha", "best"]]);
  // An equally rated course with tee times is closer, so there's nothing to add.
  assert.deepEqual(pick([listing("alpha", 9, 30)], [result("live", 9, 10)]), []);
  // The equally rated course with tee times is farther away.
  assert.deepEqual(pick([listing("alpha", 9, 5)], [result("live", 9, 10)]), [["alpha", "closer"]]);
  // Without a location, an equally rated result is taken as a match.
  assert.deepEqual(pick([listing("alpha", 9)], [result("live", 9)]), []);
  assert.deepEqual(pick([listing("alpha", 9, 5)], [result("live", 9)]), []);
  // Middling courses are never promoted on rating, even with no results at all.
  assert.deepEqual(pick([listing("alpha", 6, 1)], []), []);
  assert.deepEqual(pick([listing("alpha", 7, 1)], []), [["alpha", "best"]]);
});

test("pickStandouts always includes favorites, puts them first and keeps to the limit", () => {
  const manual = [listing("alpha", 9, 5), listing("bravo", 4, 50), listing("charlie", 8, 2), listing("delta", 9, 1)];
  const picked = pickStandouts(manual, [result("live", 10, 0)], ["bravo"]);
  assert.deepEqual(picked.map((s) => [s.course.id, s.reason]), [["bravo", "favorite"]]);

  const open = pickStandouts(manual, [], ["bravo"]);
  assert.deepEqual(open.map((s) => s.course.id), ["bravo", "delta"]);
  assert.deepEqual(pickStandouts(manual, [], [], 3).map((s) => s.course.id), ["delta", "alpha", "charlie"]);
});

test("groupByDate keeps order", () => {
  const groups = groupByDate([teeTime(SAT, 8), teeTime(SAT, 9), teeTime(SUN, 7)]);
  assert.deepEqual(groups.map(([date, times]) => [date, times.length]), [[SAT, 2], [SUN, 1]]);
});
