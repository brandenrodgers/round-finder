import { makePHXHandler } from "../phxApi.ts";

const ID = "halifax";
const NAME = "Country Club of Halifax";
const IMAGE =
  "https://www.halifaxcc.com/wp-content/uploads/sites/9603/2025/05/header-golf-course.jpg";
const RANK = 6;

const FACILITY_ID = 5269;
const FACILITY_ALIAS = "country-club-of-halifax";

export default makePHXHandler({
  facilityAlias: FACILITY_ALIAS,
  facilityId: FACILITY_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 41.9995, lng: -70.8498 },
  location: "Halifax, MA",
  hasRange: true,
});
