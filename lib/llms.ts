import { liveHandlers, manualHandlers } from "./courses.ts";
import { COURSE_TIME_ZONE } from "./dates.ts";
import { EARLIEST_HOUR, HORIZON_DAYS, LATEST_HOUR, MAX_DAYS, SORT_OPTIONS } from "./search.ts";
import { SITE_DESCRIPTION, SITE_URL } from "./site.ts";
import { FRESH_SECONDS, MAX_DAYS_AHEAD } from "./teeTimesService.ts";
import type { CourseInfo } from "./types.ts";

const byName = (a: CourseInfo, b: CourseInfo) => a.name.localeCompare(b.name);

const courseLine = (course: CourseInfo, url: string): string => {
  const facts = [
    course.location,
    course.nineHoleOnly ? "9-hole course" : null,
    course.hasRange ? "driving range" : null,
    `rated ${course.rank}/10`,
  ].filter(Boolean);
  return `- [${course.name}](${url}): ${facts.join(", ")}`;
};

/**
 * The site described for AI tools, in the llms.txt format (llmstxt.org): what
 * it does, how to link into it, and where the same data is available as JSON.
 * It is built from the course list and the search limits so it can't drift
 * from them.
 */
export const buildLlmsTxt = (): string => {
  const live = [...liveHandlers].sort(byName);
  const manual = [...manualHandlers].sort(byName);
  const sorts = SORT_OPTIONS.map(({ value }) => `\`${value}\``).join(", ");

  return `# Round Finder

> ${SITE_DESCRIPTION}

Round Finder reads live availability from the booking sites of ${live.length} courses and links out to ${manual.length} more that it can't read. It does not take bookings: every tee time links to the course's own booking site, where the round is booked and paid for. Nothing here needs an account or a key.

All dates are \`YYYY-MM-DD\` and all dates and times are local to the courses (${COURSE_TIME_ZONE}). Ratings are Round Finder's own opinion of a course out of 10, higher being better, and are not a measurement or a public score.

## Pages

- [Search](${SITE_URL}/): Choose days, 9 or 18 holes, group size and a tee-off window.
- [Results](${SITE_URL}/tee-times): The search is carried in the query string, so a link to any search can be written directly, as in \`/tee-times?dates=YYYY-MM-DD,YYYY-MM-DD&holes=18&players=2&from=7&to=11\`. \`dates\` is up to ${MAX_DAYS} comma-separated days from today to ${HORIZON_DAYS} days ahead, \`holes\` is 9 or 18, \`players\` is 1 to 4, and \`from\` and \`to\` are tee-off hours from ${EARLIEST_HOUR} to ${LATEST_HOUR}. Optional: \`maxPrice\` (dollars per player), \`range=1\` (courses with a driving range), \`within\` (miles, applied once the visitor shares their location), \`sort\` (${sorts}) and \`view=map\`. Anything left out falls back to the visitor's last search.
- [Supported courses](${SITE_URL}/courses): Every course, searched live or linked only.
- [A shared tee time](${SITE_URL}/share): \`/share?courseId=..&date=YYYY-MM-DD&time=H-M&holes=9|18\` shows one tee time with its forecast and a link to book it. \`time\` is hours and minutes on a 24-hour clock, so 8:05 am is \`8-5\`.

## Data

- [Tee times for one day](${SITE_URL}/api/tee-times): \`GET /api/tee-times?date=YYYY-MM-DD\`, for today up to ${MAX_DAYS_AHEAD} days ahead. Returns JSON \`{ date, courses }\`. Each course has \`id\`, \`name\`, \`type\` (\`live\` or \`manual\`), \`bookLink\`, \`rank\`, \`coordinates\`, \`location\`, and \`teeTimes\`; \`failed\` is true when its booking site could not be reached, which is different from having no tee times. Each tee time has \`date\`, \`time\` (\`{ hours, minutes }\`), \`holes\`, \`availablePlayers\`, \`startSide\`, \`minPlayers\` when the course won't book a smaller group into that slot, and when the booking site lists one, \`price\`: the green fee per player in US dollars, the lowest rate when there are several, with \`priceMax\` the highest. The response covers every course and is not filtered, so it is large; filter it by \`holes\`, \`availablePlayers\`, \`minPlayers\` and \`time\`. Results are cached for ${FRESH_SECONDS / 60} minutes, and a tee time can be taken at any moment.
- [Weather](${SITE_URL}/api/weather): \`GET /api/weather?start=YYYY-MM-DD&end=YYYY-MM-DD\`, at most 16 days apart, with optional \`lat\` and \`lng\` (downtown Boston otherwise) and \`hourly=1\`. Returns JSON \`{ days, hours }\` keyed by date: the high and low in °F, the conditions, the chance of rain, the wind in mph, and sunrise and sunset. Days beyond the forecast are left out.
- [Calendar entry](${SITE_URL}/api/calendar): \`GET /api/calendar?courseId=..&date=YYYY-MM-DD&time=H-M&holes=9|18\` returns an \`.ics\` reminder for one tee time. It does not book the round.

## Courses searched live

Each link is the course's page here, which takes the same query string as the results page. The last part of the link is the course's \`id\`.

${live.map((course) => courseLine(course, `${SITE_URL}/tee-times/${course.id}`)).join("\n")}

## Courses linked only

Round Finder can't read these courses' booking sites, so each link goes to the course's own.

${manual.map((course) => courseLine(course, course.bookLink)).join("\n")}
`;
};
