import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PREFERENCES,
  cleanDates,
  parsePreferences,
  parseSearch,
  serializeSearch,
  upcomingWeekend,
} from "./search.ts";

const TODAY = "2026-04-15"; // a Wednesday

test("parseSearch reads a full URL", () => {
  const search = parseSearch(
    new URLSearchParams("dates=2026-04-19,2026-04-18&holes=18&players=3&from=6&to=13&range=1&sort=price&day=2026-04-19&view=map"),
    DEFAULT_PREFERENCES,
    TODAY
  );
  assert.deepEqual(search, {
    dates: ["2026-04-18", "2026-04-19"],
    holes: 18,
    players: 3,
    from: 6,
    to: 13,
    range: true,
    sort: "price",
    day: "2026-04-19",
    view: "map",
  });
});

test("parseSearch falls back to preferences and today", () => {
  const prefs = { ...DEFAULT_PREFERENCES, holes: 18 as const, players: 2 as const, sort: "distance" as const };
  const search = parseSearch(new URLSearchParams(""), prefs, TODAY);
  assert.deepEqual(search, { ...prefs, dates: [TODAY], day: null, view: "list" });
});

test("parseSearch ignores junk instead of failing", () => {
  const search = parseSearch(
    new URLSearchParams("dates=yesterday,2020-01-01,2026-04-16&holes=27&players=9&from=11&to=7&sort=vibes&day=2026-05-01"),
    DEFAULT_PREFERENCES,
    TODAY
  );
  assert.deepEqual(search, { ...DEFAULT_PREFERENCES, dates: ["2026-04-16"], day: null, view: "list" });
});

test("cleanDates drops past, far-future, duplicate and excess dates", () => {
  assert.deepEqual(
    cleanDates(
      ["2026-04-14", "2026-04-15", "2026-04-15", "2026-04-29", "2026-04-30", "2026-04-16", "2026-04-17", "2026-04-18", "2026-04-19"],
      TODAY
    ),
    ["2026-04-15", "2026-04-16", "2026-04-17", "2026-04-18", "2026-04-19"]
  );
});

test("serializeSearch round-trips and keeps URLs short", () => {
  const search = parseSearch(
    new URLSearchParams("dates=2026-04-18,2026-04-19&holes=18&players=2&from=7&to=11"),
    DEFAULT_PREFERENCES,
    TODAY
  );
  const query = serializeSearch(search);
  assert.equal(query, "dates=2026-04-18,2026-04-19&holes=18&players=2&from=7&to=11");
  assert.deepEqual(parseSearch(new URLSearchParams(query), DEFAULT_PREFERENCES, TODAY), search);
});

test("parsePreferences validates stored values", () => {
  assert.deepEqual(parsePreferences(null), DEFAULT_PREFERENCES);
  assert.deepEqual(parsePreferences({ holes: 18, players: 4, from: 12, to: 18, range: true, sort: "name" }), {
    holes: 18,
    players: 4,
    from: 12,
    to: 18,
    range: true,
    sort: "name",
  });
  assert.deepEqual(parsePreferences({ holes: "eighteen", from: 2, to: 99 }), DEFAULT_PREFERENCES);
});

test("upcomingWeekend", () => {
  assert.deepEqual(upcomingWeekend("2026-04-15"), ["2026-04-18", "2026-04-19"]); // Wed
  assert.deepEqual(upcomingWeekend("2026-04-18"), ["2026-04-18", "2026-04-19"]); // Sat
  assert.deepEqual(upcomingWeekend("2026-04-19"), ["2026-04-19"]); // Sun
});
