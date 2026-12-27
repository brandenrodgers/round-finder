import { makeManualHandler } from "../manualApi.ts";

// CPS Golf sites sit behind a bot challenge, so this course is link-only.
export default makeManualHandler({
  id: "shakerHills",
  name: "Shaker Hills Country Club",
  bookLink: "https://shakerhillscc.cps.golf/",
  image:
    "https://irp.cdn-website.com/059d398e/dms3rep/multi/opt/1st+Tee+-+no+set-up-1920w.jpg",
  rank: 8,
  coordinates: { lat: 42.5403, lng: -71.5488 },
  location: "Harvard, MA",
  hasRange: true,
});
