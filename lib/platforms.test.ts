import { test } from "node:test";
import assert from "node:assert/strict";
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

test("TeeItUp: a slot closed to singles carries its smallest group", () => {
  const slot = (extra: object) => ({ teetime: "2026-04-18T11:30:00.000Z", backNine: false, maxPlayers: 4, ...extra });
  const min = (extra: object) => formatPHXResponse([{ teetimes: [slot(extra) as never] }], DATE).map((t) => [t.holes, t.minPlayers]);

  // The rates say who can book, separately for each hole count.
  assert.deepEqual(
    min({
      minPlayers: 1,
      rates: [
        { holes: 9, greenFeeWalking: 1200, allowedPlayers: [2, 3, 4] },
        { holes: 18, greenFeeWalking: 2400, allowedPlayers: [2, 3, 4] },
        { holes: 18, greenFeeWalking: 3000, allowedPlayers: [1, 2, 3, 4] },
      ],
    }),
    [[9, 2], [18, undefined]]
  );
  // Without them, the slot's own figure is used.
  assert.deepEqual(min({ minPlayers: 2, rates: [{ holes: 18, greenFeeWalking: 2400 }] }), [[18, 2]]);
  // Open to singles: nothing is recorded.
  const open = formatPHXResponse(
    [{ teetimes: [slot({ minPlayers: 1, rates: [{ holes: 18, allowedPlayers: [1, 2, 3, 4] }] }) as never] }],
    DATE
  );
  assert.equal("minPlayers" in open[0], false);
});

test("TeeItUp: an empty tee sheet has no tee times, and anything else is a failure", () => {
  assert.deepEqual(formatPHXResponse([{ teetimes: [] }], DATE), []);
  assert.deepEqual(formatPHXResponse([], DATE), []);
  // Read as "no tee times", these would make a course we couldn't read look fully booked.
  assert.throws(() => formatPHXResponse("<html>blocked</html>" as never, DATE));
  assert.throws(() => formatPHXResponse({ error: "nope" } as never, DATE));
  assert.throws(() => formatPHXResponse([{ times: [] }] as never, DATE));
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

test("ForeUp: a slot closed to singles carries its smallest group", () => {
  const slot = { time: "2026-04-18 09:04", holes: 9, available_spots: 4, green_fee: 25 };
  const min = (...slots: object[]) => formatForeupResponse(slots as never, DATE).map((t) => t.minPlayers);

  // `minimum_players` stays at 1 on these, so the allowed sizes are what counts.
  assert.deepEqual(min({ ...slot, minimum_players: 1, allowed_group_sizes: ["2", "3", "4"] }), [2]);
  assert.deepEqual(min({ ...slot, minimum_players: 1, allowed_group_sizes: ["1", "2", "3", "4"] }), [undefined]);
  assert.deepEqual(min({ ...slot, minimum_players: "2" }), [2]);
  assert.deepEqual(min(slot), [undefined]);
  // The same time on two nines: a single can book if either nine takes one.
  assert.deepEqual(
    min(
      { ...slot, teesheet_side_name: "Fox", allowed_group_sizes: ["2", "3", "4"] },
      { ...slot, teesheet_side_name: "Heron", allowed_group_sizes: ["1", "2"] }
    ),
    [undefined]
  );
  assert.deepEqual(
    min(
      { ...slot, teesheet_side_name: "Fox", allowed_group_sizes: ["3", "4"] },
      { ...slot, teesheet_side_name: "Heron", allowed_group_sizes: ["2", "3", "4"] }
    ),
    [2]
  );
});

test("ForeUp: nine-hole courses never offer 18", () => {
  const slot = { time: "2026-04-18 15:10", holes: "9/18", available_spots: 3, green_fee: "24.00" };
  assert.deepEqual(
    formatForeupResponse([slot], DATE, true).map((t) => t.holes),
    [9]
  );
});

test("ForeUp: a closed course has no tee times, and anything else is a failure", () => {
  assert.deepEqual(formatForeupResponse([], DATE), []);
  // What ForeUp sends for a course that isn't taking bookings online.
  assert.deepEqual(formatForeupResponse(false, DATE), []);
  assert.throws(() => formatForeupResponse({ error: "nope" } as never, DATE));
  assert.throws(() => formatForeupResponse("<html>blocked</html>" as never, DATE));
});
