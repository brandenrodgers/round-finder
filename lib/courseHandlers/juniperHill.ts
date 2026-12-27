import { makeManualHandler } from "../manualApi.ts";

// CPS Golf sites sit behind a bot challenge, so this course is link-only.
export default makeManualHandler({
  id: "juniperHill",
  name: "Juniper Hill Golf Course",
  bookLink: "https://juniperhill.cps.golf/onlineresweb/search-teetime",
  image:
    "https://irp.cdn-website.com/a3d759fb/dms3rep/multi/opt/IMG_2849+cropped-1113w.jpg",
  rank: 7,
  coordinates: { lat: 42.3095, lng: -71.6251 },
  location: "Northborough, MA",
});
