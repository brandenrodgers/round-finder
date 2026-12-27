import { makeManualHandler } from "../manualApi.ts";

// Books through Club Caddie, which the app has no adapter for yet.
export default makeManualHandler({
  id: "pinecrest",
  name: "Pinecrest Golf Club",
  bookLink: "https://pinecrestgolfclub.org/book-a-tee-time/",
  image:
    "https://pinecrestgolfclub.org/wp-content/uploads/2025/10/pinecrest2_1920x450.jpg",
  rank: 5,
  coordinates: { lat: 42.205, lng: -71.4522 },
  location: "Holliston, MA",
});
