import { makeManualHandler } from "../manualApi.ts";

export default makeManualHandler({
  id: "graniteFields",
  name: "Granite Fields Golf Club",
  bookLink: "https://app.easyteegolf.com/course/granite-fields-golf-club/",
  image:
    "https://granitefields.com/assets/img/granite_fields_18.png",
  rank: 3,
  coordinates: { lat: 42.863, lng: -71.0832 }, // Kingston, NH
  location: "Kingston, NH",
});
