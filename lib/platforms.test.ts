import { test } from "node:test";
import assert from "node:assert/strict";
import { formatChronogolfResponse } from "./chronogolfApi.ts";
import { formatForeupResponse } from "./foreupsoftwareApi.ts";
import { formatPHXResponse } from "./phxApi.ts";

const DATE = "2026-04-18";

test("TeeItUp: UTC times become course time and cent fees become a dollar range", () => {
  const result = formatPHXResponse(
    [
      {
        teetimes: [
          {
            teetime: "2026-04-18T11:30:00.000Z",
            backNine: false,
            maxPlayers: 4,
            rates: [
              { holes: 9, greenFeeWalking: 2700 },
              { holes: 9, greenFeeWalking: 2200 },
              { holes: 18, greenFeeWalking: 4500 },
              { holes: 18, greenFeeCart: 6500 },
            ],
          },
          { teetime: "2026-04-18T18:00:00.000Z", backNine: true, maxPlayers: 2, rates: [{ holes: 18, greenFeeCart: 6000 }] },
        ],
      },
    ],
    DATE
  );

  assert.deepEqual(result, [
    { date: DATE, time: { hours: 7, minutes: 30 }, holes: 9, availablePlayers: 4, startSide: "front", price: 22, priceMax: 27 },
    // The riding rate is ignored because a walking rate exists.
    { date: DATE, time: { hours: 7, minutes: 30 }, holes: 18, availablePlayers: 4, startSide: "front", price: 45 },
    // Riding-only slots fall back to the riding rate.
    { date: DATE, time: { hours: 14, minutes: 0 }, holes: 18, availablePlayers: 2, startSide: "back", price: 60 },
  ]);
});

test("TeeItUp: empty and malformed responses yield no tee times", () => {
  assert.deepEqual(formatPHXResponse([{ teetimes: [] }], DATE), []);
  assert.deepEqual(formatPHXResponse([], DATE), []);
  assert.deepEqual(formatPHXResponse("<html>blocked</html>" as never, DATE), []);
});

test("ForeUp: a 9/18 slot becomes one tee time per hole count with its own fee", () => {
  const result = formatForeupResponse(
    [
      {
        time: "2026-04-18 08:00",
        holes: "9/18",
        available_spots: 4,
        available_spots_9: 4,
        available_spots_18: 2,
        teesheet_side_name: "Front",
        green_fee: 47,
        green_fee_9: 30,
        green_fee_18: 47,
      },
    ],
    DATE
  );
  assert.deepEqual(result, [
    { date: DATE, time: { hours: 8, minutes: 0 }, holes: 9, availablePlayers: 4, startSide: "front", price: 30 },
    { date: DATE, time: { hours: 8, minutes: 0 }, holes: 18, availablePlayers: 2, startSide: "front", price: 47 },
  ]);
});

test("ForeUp: the same time on several nines merges into one slot", () => {
  const result = formatForeupResponse(
    [
      { time: "2026-04-18 08:00", holes: 18, available_spots: 2, available_spots_9: 0, available_spots_18: 2, teesheet_side_name: "Fox", green_fee: 68, green_fee_9: 0, green_fee_18: 68 },
      { time: "2026-04-18 08:00", holes: "9/18", available_spots: 4, available_spots_9: 4, available_spots_18: 4, teesheet_side_name: "Heron", green_fee: 68, green_fee_9: 37, green_fee_18: 68 },
      { time: "2026-04-18 08:00", holes: 9, available_spots: 3, available_spots_9: 3, available_spots_18: 0, teesheet_side_name: "Back", green_fee: 37, green_fee_9: 37, green_fee_18: 0 },
    ],
    DATE
  );
  assert.equal(result.length, 2);
  assert.deepEqual(result.find((t) => t.holes === 18), {
    date: DATE, time: { hours: 8, minutes: 0 }, holes: 18, availablePlayers: 4, startSide: "front", price: 68,
  });
  assert.equal(result.find((t) => t.holes === 9)?.availablePlayers, 4);
});

test("ForeUp: nine-hole courses never offer 18, and bad payloads are empty", () => {
  const slot = { time: "2026-04-18 15:10", holes: "9/18", available_spots: 3, green_fee: "24.00" };
  assert.deepEqual(
    formatForeupResponse([slot], DATE, true).map((t) => t.holes),
    [9]
  );
  assert.deepEqual(formatForeupResponse({ error: "nope" } as never, DATE), []);
});

test("Chronogolf: skips full and frozen slots; the fee applies to 18 holes", () => {
  const result = formatChronogolfResponse(
    [
      { start_time: "07:12", hole: 10, out_of_capacity: false, frozen: false, green_fees: [{ green_fee: 55 }, { green_fee: 55 }] },
      { start_time: "07:20", hole: 1, out_of_capacity: true, frozen: false },
      { start_time: "07:28", hole: 1, out_of_capacity: false, frozen: true },
    ],
    DATE
  );
  assert.deepEqual(result, [
    { date: DATE, time: { hours: 7, minutes: 12 }, availablePlayers: 4, startSide: "back", holes: 9 },
    { date: DATE, time: { hours: 7, minutes: 12 }, availablePlayers: 4, startSide: "back", holes: 18, price: 55 },
  ]);
});

test("Chronogolf: a nine-hole course lists 9 holes only, with the fee", () => {
  const result = formatChronogolfResponse(
    [{ start_time: "08:00", hole: 1, out_of_capacity: false, frozen: false, green_fees: [{ green_fee: 24 }] }],
    DATE,
    true
  );
  assert.deepEqual(result, [
    { date: DATE, time: { hours: 8, minutes: 0 }, availablePlayers: 4, startSide: "front", holes: 9, price: 24 },
  ]);
});
