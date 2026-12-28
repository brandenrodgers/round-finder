import { makeManualHandler } from "../manualApi.ts";

// Sassamon Trace books through Chronogolf, whose firewall turns away requests
// from the servers this runs on (a Cloudflare 403), so the course is listed as
// link-only. The Chronogolf adapter this used is in git history
// (lib/chronogolfApi.ts; clubId 7397, courseId 8444, affiliationTypeId 30410)
// if that ever changes.
export default makeManualHandler({
  id: "sassamonTrace",
  name: "Sassamon Trace Golf Course",
  bookLink: "https://www.chronogolf.com/club/sassamon-trace",
  image: "https://sassamontrace.com/wp-content/uploads/2021/01/1.Green_-1280x759.jpg",
  rank: 5,
  coordinates: { lat: 42.2664, lng: -71.363 },
  location: "Natick, MA",
  nineHoleOnly: true,
});
