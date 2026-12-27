import { makeManualHandler } from "../manualApi.ts";

// CPS Golf sites sit behind a bot challenge, so this course is link-only.
export default makeManualHandler({
  id: "beverly",
  name: "Beverly Golf & Tennis Club",
  bookLink: "https://beverlygolf.cps.golf",
  image:
    "https://beverlygolfandtennis.com/wp-content/uploads/2017/03/DL11.jpg",
  rank: 6,
  coordinates: { lat: 42.5611, lng: -70.897 },
  location: "Beverly, MA",
});
