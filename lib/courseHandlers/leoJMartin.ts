import { makePHXHandler } from "../phxApi.ts";

const ID = "leoJMartin";
const NAME = "Leo J. Martin Memorial Golf Course";
const IMAGE =
  "https://golf-pass.brightspotcdn.com/5d/34/aa22617c78f58f4cf798a482b8a3/126726.jpg";
const RANK = 4;

const FACILITY_ID = 17926;
const FACILITY_ALIAS = "leo-j-martin-memorial-golf-course";

export default makePHXHandler({
  facilityAlias: FACILITY_ALIAS,
  facilityId: FACILITY_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.3354, lng: -71.267 },
  location: "Weston, MA",
  hasRange: true,
});
