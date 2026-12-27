import { makeManualHandler } from "../manualApi.ts";

export default makeManualHandler({
  id: "fourOaks",
  name: "Four Oaks Country Club",
  bookLink:
    "https://fouroaks.cps.golf/onlineresweb/m/search-teetime/default",
  image: "https://www.fouroakscountryclub.com/Images/Library/website_photo_1.PNG",
  rank: 7,
  coordinates: { lat: 42.6889, lng: -71.2915 }, // Dracut, MA
  location: "Dracut, MA",
});
