import { makeManualHandler } from "../manualApi.ts";

// Whip-Poor-Will books through Chronogolf, whose firewall turns away requests
// from the servers this runs on (a Cloudflare 403), so the course is listed as
// link-only. The Chronogolf adapter this used is in git history
// (lib/chronogolfApi.ts; clubId 9834, courseId 11274, affiliationTypeId 40158)
// if that ever changes.
export default makeManualHandler({
  id: "whipPoorWill",
  name: "Whip-Poor-Will Golf Club",
  bookLink: "https://www.chronogolf.com/club/whip-poor-will-golf-course",
  image: "https://cdn2.chronogolf.com/v03m7e1k48cj5fyrybmmziwuoogt",
  rank: 5,
  coordinates: { lat: 42.7897, lng: -71.4291 },
  location: "Hudson, NH",
  nineHoleOnly: true,
});
