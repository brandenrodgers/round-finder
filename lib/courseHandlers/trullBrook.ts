import { makeManualHandler } from "../manualApi.ts";

// Books through Club Caddie, which the app has no adapter for yet.
export default makeManualHandler({
  id: "trullBrook",
  name: "Trull Brook Golf Course",
  bookLink: "https://trullbrook.com/book-a-tee-time/",
  image:
    "https://trullbrook.com/wp-content/uploads/2024/11/4-4.jpg",
  rank: 7,
  coordinates: { lat: 42.653, lng: -71.2601 },
  location: "Tewksbury, MA",
});
