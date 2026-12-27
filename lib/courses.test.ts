import { test } from "node:test";
import assert from "node:assert/strict";
import { findHandler, liveHandlers, manualHandlers, toCourseInfo } from "./courses.ts";
import { formatPrice, bookingUrl, describeSearch } from "./format.ts";
import { isSearchableDate } from "./teeTimesService.ts";
import { DEFAULT_PREFERENCES } from "./search.ts";

test("every course is well formed and ids are unique", () => {
  const all = [...liveHandlers, ...manualHandlers];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length);
  all.forEach((c) => {
    assert.ok(c.name, `${c.id} needs a name`);
    assert.ok(c.rank >= 1 && c.rank <= 10, `${c.id} rank must be 1–10`);
    assert.doesNotThrow(() => new URL(c.bookLink), `${c.id} bookLink must be a URL`);
    assert.doesNotThrow(() => new URL(c.image), `${c.id} image must be a URL`);
    assert.ok(c.coordinates, `${c.id} needs coordinates for distance and the map`);
  });
});

test("toCourseInfo carries no functions to the browser", () => {
  const info = toCourseInfo(liveHandlers[0]);
  assert.equal(Object.values(info).some((value) => typeof value === "function"), false);
  assert.equal(findHandler(info.id)?.name, info.name);
  assert.equal(findHandler("nope"), undefined);
});

test("isSearchableDate bounds what the API will fetch", () => {
  assert.equal(isSearchableDate("2026-04-15", "2026-04-15"), true);
  assert.equal(isSearchableDate("2026-05-15", "2026-04-15"), true);
  assert.equal(isSearchableDate("2026-05-16", "2026-04-15"), false);
  assert.equal(isSearchableDate("2026-04-14", "2026-04-15"), false);
  assert.equal(isSearchableDate("04/15/2026", "2026-04-15"), false);
  assert.equal(isSearchableDate(null, "2026-04-15"), false);
});

test("formatting helpers", () => {
  assert.equal(formatPrice({ price: 45 }), "$45");
  assert.equal(formatPrice({ price: 22, priceMax: 27 }), "$22–27");
  assert.equal(formatPrice({ price: 24.5 }), "$24.50");
  assert.equal(formatPrice({}), null);
  assert.equal(
    bookingUrl({ bookLink: "https://foreupsoftware.com/index.php/booking/1/2#teetimes" }, "2026-04-18"),
    "https://foreupsoftware.com/index.php/booking/1/2?date=2026-04-18#teetimes"
  );
  assert.equal(
    describeSearch(
      { ...DEFAULT_PREFERENCES, dates: ["2026-04-18", "2026-04-19"], day: null, view: "list" },
      "2026-04-15"
    ),
    "Sat 18 & Sun 19 · 9 holes · 1 player · 7 am – 11 am"
  );
});
