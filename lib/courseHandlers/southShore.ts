import { makePHXHandler } from "../phxApi.ts";

const ID = "southShore";
const NAME = "South Shore Country Club";
const IMAGE =
  "https://golf-pass.brightspotcdn.com/84/e8/13acb5fab9fbc9188aa8d8c4dde0/74070.jpg";
const RANK = 6;

const FACILITY_ID = 4926;
const FACILITY_ALIAS = "south-shore-country-club";

export default makePHXHandler({
  facilityAlias: FACILITY_ALIAS,
  facilityId: FACILITY_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.2257, lng: -70.8888 },
  location: "Hingham, MA",
});
