import { makeManualHandler } from "../manualApi.ts";

// Books through Teesnap, which the app has no adapter for yet.
export default makeManualHandler({
  id: "greenHarbor",
  name: "Green Harbor Golf Club",
  bookLink: "https://greenharborgc.teesnap.net/",
  image:
    "https://images.squarespace-cdn.com/content/v1/67eed237d9088a1a98d63752/4f138433-4d66-4d94-8e3e-bbcd5e163cb8/GH+drone.jpg?format=1000w",
  rank: 6,
  coordinates: { lat: 42.0864, lng: -70.6888 },
  location: "Marshfield, MA",
});
