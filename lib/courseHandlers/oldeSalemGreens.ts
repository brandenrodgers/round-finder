import { makeManualHandler } from "../manualApi.ts";

// Olde Salem Greens books through Chronogolf, whose firewall turns away
// requests from the servers this runs on (a Cloudflare 403), so the course is
// listed as link-only. The Chronogolf adapter this used is in git history
// (lib/chronogolfApi.ts; clubId 19572, courseId 27539, affiliationTypeId
// 140931) if that ever changes.
export default makeManualHandler({
  id: "oldeSalemGreens",
  name: "Olde Salem Greens Golf Course",
  bookLink: "https://www.chronogolf.com/club/olde-salem-greens-golf-course",
  image: "https://exddilid.cdn.imgeng.in/app/courses/image/preview/42713.jpg",
  rank: 5,
  coordinates: { lat: 42.506, lng: -70.9065 },
  location: "Salem, MA",
  nineHoleOnly: true,
});
