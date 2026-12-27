import { makeForeupsoftwareHandler } from "../foreupsoftwareApi.ts";

const ID = "widowsWalk";
const NAME = "Widow's Walk Golf Course";
const IMAGE =
  "https://golf-pass.brightspotcdn.com/e9/12/baa6369b0060e0dbf1c64b7ac941/105489.jpg";
const RANK = 7;

const BOOKING_CLASS = 5931;
const BOOKING_ID = 20615;
const SCHEDULE_ID = 5425;

export default makeForeupsoftwareHandler({
  bookingClass: BOOKING_CLASS,
  bookingId: BOOKING_ID,
  scheduleId: SCHEDULE_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.1797, lng: -70.7314 },
  location: "Scituate, MA",
});
