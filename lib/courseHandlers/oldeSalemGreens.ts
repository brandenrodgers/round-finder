import { makeChronogolfHandler } from "../chronogolfApi.ts";

const ID = "oldeSalemGreens";
const NAME = "Olde Salem Greens Golf Course";
const IMAGE =
  "https://exddilid.cdn.imgeng.in/app/courses/image/preview/42713.jpg";
const RANK = 5;

const CLUB_ID = 19572;
const COURSE_ID = 27539;
const AFFILIATION_TYPE_ID = 140931;

export default makeChronogolfHandler({
  clubId: CLUB_ID,
  courseId: COURSE_ID,
  affiliationTypeId: AFFILIATION_TYPE_ID,
  bookLink: "https://www.chronogolf.com/club/olde-salem-greens-golf-course",
  image: IMAGE,
  id: ID,
  name: NAME,
  rank: RANK,
  coordinates: { lat: 42.506, lng: -70.9065 },
  location: "Salem, MA",
  nineHoleOnly: true,
});
