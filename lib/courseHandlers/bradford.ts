import { makeForeupsoftwareHandler } from "../foreupsoftwareApi.ts";

const ID = "bradford";
const NAME = "Bradford Country Club";
const IMAGE =
  "https://bradfordcc.com/wp-content/uploads/2024/02/2th-with-fescue.webp";
const RANK = 6;

const BOOKING_CLASS = 367;
const BOOKING_ID = 18983;
const SCHEDULE_ID = 782;

export default makeForeupsoftwareHandler({
  bookingClass: BOOKING_CLASS,
  bookingId: BOOKING_ID,
  scheduleId: SCHEDULE_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.7511, lng: -71.0657 },
  location: "Haverhill, MA",
});
