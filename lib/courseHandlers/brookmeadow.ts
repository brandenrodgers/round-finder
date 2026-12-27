import { makePHXHandler } from "../phxApi.ts";

const ID = "brookmeadow";
const NAME = "Brookmeadow Country Club";
const IMAGE =
  "https://cdn.prod.website-files.com/68b9c95bffcfd8f7f357916f%2F69668a5e635787b0320299d9_Brookmeadow%20Country%20Club%20Hero%20Video_SM_poster.0000000.jpg";
const RANK = 5;

const FACILITY_ID = 4889;
const FACILITY_ALIAS = "brookmeadow-country-club";

export default makePHXHandler({
  facilityAlias: FACILITY_ALIAS,
  facilityId: FACILITY_ID,
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.167, lng: -71.1325 },
  location: "Canton, MA",
});
