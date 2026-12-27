import { makeManualHandler } from "../manualApi.ts";

export default makeManualHandler({
  id: "butterBrook",
  name: "Butter Brook Golf Club",
  bookLink:
    "https://butterbrook.cps.golf/onlineresweb/m/search-teetime/default",
  image:
    "https://www.butterbrookgc.com/images/stories/galleries/gallery/gal020.jpg",
  rank: 7,
  coordinates: { lat: 42.5742, lng: -71.4525 }, // Westford, MA
  location: "Westford, MA",
  hasRange: true,
});
