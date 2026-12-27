import { makeForeupsoftwareHandler } from "../foreupsoftwareApi.ts";

const ID = "furnaceBrook";
const NAME = "Furnace Brook Golf Club";
const IMAGE =
  "https://furnacebrookgolfclub.com/images/slideshows/thumbnail_IMG_1528.jpg";
const RANK = 5;

const BOOKING_CLASS = 12220;
const BOOKING_ID = 21810;
const SCHEDULE_ID = 8949;

export default makeForeupsoftwareHandler({
  bookingClass: BOOKING_CLASS,
  bookingId: BOOKING_ID,
  scheduleId: SCHEDULE_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.2567, lng: -71.024 },
  location: "Quincy, MA",
  nineHoleOnly: true,
});
