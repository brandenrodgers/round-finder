import { makeManualHandler } from "../manualApi.ts";

// Books through ForeUp, but the course switches online booking off for the
// winter, which hides the schedule and booking-class IDs a live handler needs.
// Once it reopens they can be read from the booking page (see the add-course skill).
export default makeManualHandler({
  id: "hoodkroft",
  name: "Hoodkroft Country Club",
  bookLink: "https://foreupsoftware.com/index.php/booking/18836#/teetimes",
  image:
    "https://hoodkroftcc.com/images/HKCC_Course_pic.JPG",
  rank: 5,
  coordinates: { lat: 42.8866, lng: -71.3146 },
  location: "Derry, NH",
  nineHoleOnly: true,
});
