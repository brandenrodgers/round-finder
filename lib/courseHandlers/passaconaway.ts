import { makeForeupsoftwareHandler } from "../foreupsoftwareApi.ts";

const ID = "passaconaway";
const NAME = "Passaconaway Country Club";
const IMAGE =
  "https://passaconawaycc.com/wp-content/uploads/2020/01/Passaconaway_Overhead.jpg";
const RANK = 7;

const BOOKING_CLASS = 14986;
const BOOKING_ID = 20363;
const SCHEDULE_ID = 4577;

export default makeForeupsoftwareHandler({
  bookingClass: BOOKING_CLASS,
  bookingId: BOOKING_ID,
  scheduleId: SCHEDULE_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.8633, lng: -71.4785 },
  location: "Litchfield, NH",
});
