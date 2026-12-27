import { makeManualHandler } from "../manualApi.ts";

// Books through Quick18, which the app has no adapter for.
export default makeManualHandler({
  id: "capeAnn",
  name: "Cape Ann Golf Course",
  bookLink: "https://capeann.quick18.com",
  image:
    "https://images.squarespace-cdn.com/content/v1/583c6796725e25dc11527299/9ef16b14-9625-4e2f-b5da-2c13ea5c839f/2024Q2_2C_Money2ndHoleDSC_0020.jpg?format=1000w",
  rank: 6,
  coordinates: { lat: 42.6496, lng: -70.7781 },
  location: "Essex, MA",
  nineHoleOnly: true,
});
