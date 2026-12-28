import { makeManualHandler } from "../manualApi.ts";

// Black Swan books through Chronogolf, whose firewall turns away requests from
// the servers this runs on (a Cloudflare 403), so the course is listed as
// link-only. The Chronogolf adapter this used is in git history
// (lib/chronogolfApi.ts; clubId 7429, courseId 8478, affiliationTypeId 30538)
// if that ever changes.
export default makeManualHandler({
  id: "blackSwan",
  name: "Black Swan Country Club",
  bookLink: "https://www.blackswancountryclub.com/golf/tee-times",
  image:
    "https://static.wixstatic.com/media/059e1c_549c03e3624d483887633b84f3f9482c~mv2.jpg/v1/fill/w_960,h_719,al_c/059e1c_549c03e3624d483887633b84f3f9482c~mv2.jpg",
  rank: 6,
  coordinates: { lat: 42.7180, lng: -71.0112 },
  location: "Georgetown, MA",
  hasRange: true,
});
