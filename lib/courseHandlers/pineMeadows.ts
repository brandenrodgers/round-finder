import { makeManualHandler } from "../manualApi.ts";

// Books through GolfRev, which the app has no adapter for.
export default makeManualHandler({
  id: "pineMeadows",
  name: "Pine Meadows Golf Club",
  bookLink: "https://www.golfrev.com/go/tee_times/?htc=381&courseid=3855&r=1",
  image:
    "https://cdn.cybergolf.com/images/2292/pmgc_8hole_1920x450.jpg",
  rank: 5,
  coordinates: { lat: 42.4584, lng: -71.254 },
  location: "Lexington, MA",
  nineHoleOnly: true,
});
