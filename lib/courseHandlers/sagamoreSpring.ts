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
    "https://sagamoregolf.com/spring/wp-content/uploads/sites/11/2026/03/SAGAMORE-SPRING-GOLF-CLUB-EDITED-49-Ty-Sanborn.jpg",
  rank: 6,
  coordinates: { lat: 42.5593, lng: -71.0419 }, // Lynnfield, MA
  location: "Lynnfield, MA",
});
