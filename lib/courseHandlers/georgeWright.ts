import { makeManualHandler } from "../manualApi.ts";

export default makeManualHandler({
  id: "georgeWright",
  name: "George Wright Golf Course",
  bookLink:
    "https://georgewright.cps.golf/onlineresweb/search-teetime",
  image: "https://cityofbostongolf.com/wp-content/uploads/2026/03/gw1.jpg",
  rank: 9,
  coordinates: { lat: 42.2677, lng: -71.1351 }, // Hyde Park, Boston, MA
  location: "Hyde Park, Boston, MA",
});
