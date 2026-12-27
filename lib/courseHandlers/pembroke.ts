import { makeManualHandler } from "../manualApi.ts";

// Books through ForeUp, but the course switches online booking off for the
// winter, which hides the schedule and booking-class IDs a live handler needs.
// Once it reopens they can be read from the booking page (see the add-course skill).
export default makeManualHandler({
  id: "pembroke",
  name: "Pembroke Country Club",
  bookLink: "https://foreupsoftware.com/index.php/booking/22650#/teetimes",
  image:
    "https://pembrokegolf.com/wp-content/uploads/2024/07/hero-1024x481.jpg",
  rank: 5,
  coordinates: { lat: 42.0814, lng: -70.8297 },
  location: "Pembroke, MA",
  hasRange: true,
});
