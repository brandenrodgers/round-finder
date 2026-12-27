import { makeChronogolfHandler } from "../chronogolfApi.ts";

const ID = "sassamonTrace";
const NAME = "Sassamon Trace Golf Course";
const IMAGE =
  "https://sassamontrace.com/wp-content/uploads/2021/01/1.Green_-1280x759.jpg";
const RANK = 5;

const CLUB_ID = 7397;
const COURSE_ID = 8444;
const AFFILIATION_TYPE_ID = 30410;

export default makeChronogolfHandler({
  clubId: CLUB_ID,
  courseId: COURSE_ID,
  affiliationTypeId: AFFILIATION_TYPE_ID,
  bookLink: "https://www.chronogolf.com/club/sassamon-trace",
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.2664, lng: -71.363 },
  location: "Natick, MA",
  nineHoleOnly: true,
});
