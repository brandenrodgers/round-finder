import { makeManualHandler } from "../manualApi.ts";

// Books through ForeUp, but the course switches online booking off for the
// winter, which hides the schedule and booking-class IDs a live handler needs.
// Once it reopens they can be read from the booking page (see the add-course skill).
export default makeManualHandler({
  id: "ouldNewbury",
  name: "Ould Newbury Golf Club",
  bookLink: "https://foreupsoftware.com/index.php/booking/19969#/teetimes",
  image:
    "https://ouldnewbury.com/wp-content/uploads/2025/03/Home-9-Hole-Gem-1024x570.jpg",
  rank: 6,
  coordinates: { lat: 42.7529, lng: -70.8923 },
  location: "Newbury, MA",
  nineHoleOnly: true,
});
