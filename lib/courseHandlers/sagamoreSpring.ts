import { makeManualHandler } from "../manualApi.ts";

// Sagamore Spring books through Tenfore (fox.tenfore.golf). Its booking-times
// API now rejects requests that don't come from its own web app ("Request could
// not be verified"), so the course is listed as link-only. The Tenfore adapter
// this used is in git history (lib/tenforeApi.ts; golfCourseId 16524, appId 23)
// if that ever changes.
export default makeManualHandler({
  id: "sagamoreSpring",
  name: "Sagamore Spring Golf Club",
  bookLink: "https://fox.tenfore.golf/sagamorespring",
  image:
    "https://www.sagamoregolf.com/images/Sagamore-SPRING/images/photo-gallery-sagamore-SPRING/SAGAMORE%20SPRING-22.jpg",
  rank: 6,
  coordinates: { lat: 42.5593, lng: -71.0419 }, // Lynnfield, MA
  location: "Lynnfield, MA",
});
