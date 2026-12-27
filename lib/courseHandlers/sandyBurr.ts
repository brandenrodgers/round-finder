import { makeManualHandler } from "../manualApi.ts";

// Books through Teesnap, which the app has no adapter for yet.
export default makeManualHandler({
  id: "sandyBurr",
  name: "Sandy Burr Country Club",
  bookLink: "https://sandyburr.teesnap.net/",
  image:
    "https://sandyburr.com/wp-content/uploads/2026/10/sandyburrcountryclub_coursephotos_2026-6-1024x768.webp",
  rank: 6,
  coordinates: { lat: 42.3564, lng: -71.3622 },
  location: "Wayland, MA",
});
