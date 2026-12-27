import { makeChronogolfHandler } from "../chronogolfApi.ts";

const ID = "whipPoorWill";
const NAME = "Whip-Poor-Will Golf Club";
const IMAGE =
  "https://cdn2.chronogolf.com/v03m7e1k48cj5fyrybmmziwuoogt";
const RANK = 5;

const CLUB_ID = 9834;
const COURSE_ID = 11274;
const AFFILIATION_TYPE_ID = 40158;

export default makeChronogolfHandler({
  clubId: CLUB_ID,
  courseId: COURSE_ID,
  affiliationTypeId: AFFILIATION_TYPE_ID,
  bookLink: "https://www.chronogolf.com/club/whip-poor-will-golf-course",
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.7897, lng: -71.4291 },
  location: "Hudson, NH",
  nineHoleOnly: true,
});
