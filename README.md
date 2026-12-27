# Round Finder

Search tee times at public golf courses around Boston in one place, then book directly with the course. Live at [round-finder.com](https://round-finder.com).

The app reads availability from the booking platforms the courses already use, normalizes it, and shows it with prices, weather, distance, and a map. There is no database, no accounts, and nothing to operate: the only state is the URL and the visitor's own browser storage.

## How it works

1. The home page collects a search: one or more days (up to 5 of the next 14), 9 or 18 holes, group size, and a tee-off time window.
2. The search lives in the URL (`/tee-times?dates=2026-04-18,2026-04-19&holes=18&players=2&from=7&to=11`), so results can be refreshed, bookmarked, and shared.
3. The results page calls `/api/tee-times?date=YYYY-MM-DD` once per day. That route asks every live course in parallel, with an 8-second timeout per course, and returns normalized tee times. Days load independently and appear as they arrive.
4. Filtering, sorting, and grouping happen in the browser (`lib/results.ts`), so changing the filters doesn't refetch.
5. Clicking a tee time opens the course's own booking site.

### Caching

`/api/tee-times` responses are cached at the CDN for 5 minutes (`s-maxage`), so most searches never touch the booking sites. If any course fails, the response is cached for only 60 seconds so it is retried soon. A small in-memory cache in `lib/teeTimesService.ts` covers local development and collapses concurrent identical requests.

The API only accepts real dates from today to 30 days out, which bounds both the cache and the load a caller can put on the booking sites.

### Time zones

All dates and times are course-local (`America/New_York`), regardless of where the server or the browser is. Booking platforms disagree on format (TeeItUp sends UTC instants, ForeUp sends local wall-clock strings); `parseClockTime` in `lib/dates.ts` handles both without depending on the machine's time zone.

### What is remembered

Stored in the visitor's `localStorage`, never on a server:

- `round-finder:preferences`: last holes, players, time window, range filter, and sort
- `round-finder:favorites`: favorited course ids (favorites sort first under "Recommended")

Location is only requested when the visitor asks for it ("Use my location" or the Nearest sort), or silently if they have already granted it.

## Courses

Every course is one small file in `lib/courseHandlers/`, registered in `lib/courseHandlers/index.ts`.

| Platform | Factory | Prices | Notes |
|---|---|---|---|
| TeeItUp / PHX (`*.book.teeitup.golf`) | `makePHXHandler` | Yes, as a range across rates | Fees arrive in cents; times in UTC |
| ForeUp (`foreupsoftware.com`) | `makeForeupsoftwareHandler` | Yes | Separate 9- and 18-hole fees and spots |
| Chronogolf (`chronogolf.com`) | `makeChronogolfHandler` | 18 holes only | Doesn't report open spots |
| Anything else | `makeManualHandler` | No | Listed under "More courses nearby" with a link out |

Courses on **CPS Golf** (`*.cps.golf`) and **Tenfore** are link-only: both sites reject requests that don't come from their own web apps, and working around that isn't something this project does.

### Adding a course

```ts
// lib/courseHandlers/myCourse.ts
import { makePHXHandler } from "../phxApi.ts";

export default makePHXHandler({
  id: "myCourse",
  name: "My Golf Course",
  image: "https://...",
  rank: 6,
  coordinates: { lat: 42.36, lng: -71.06 },
  location: "Boston, MA",
  hasRange: true,        // optional
  nineHoleOnly: false,   // optional
  facilityId: 12345,
  facilityAlias: "my-golf-course",
});
```

Then import it in `lib/courseHandlers/index.ts` and add it to `courseHandlers` (live) or `manualCourseHandlers` (link-only). Run `npm test`: it checks that every course has a unique id, valid links, and coordinates.

To find a course's ids, open its booking site and watch the network tab for calls to `phx-api-be-east-1b.kenna.io` (facility id and the `X-Be-Alias` header) or `foreupsoftware.com` (`booking_class`, `schedule_id`, and the booking id in the page URL).

There is also a Claude Code skill for this: `/add-course <course name> <booking link>`.

### Rank

`rank` is a subjective 1–10 quality score; **higher is better**. It shows as a badge and drives two sorts: "Top rated", and "Recommended" (favorites first, then rank, then distance).

| Rank | Badge |
|---|---|
| 9–10 | Top pick |
| 7–8 | Great |
| 5–6 | Good |
| 3–4 | Fair |
| 1–2 | Avoid |

## Development

Requires Node 22.18 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run check` | Typecheck, lint, and test. Run this before pushing. |
| `npm test` | Unit tests, on Node's built-in test runner (no test dependencies) |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run typecheck` | `next typegen` then `tsc` |
| `npm run build` | Production build |

CI (`.github/workflows/ci.yml`) runs all of the above on pull requests and on `main`.

One convention to know: **imports inside `lib/` use explicit `.ts` extensions and `import type` for types**. Node's test runner executes those files directly, and it needs both. `tsc` enforces the `import type` half (`verbatimModuleSyntax`).

## Project structure

```
app/
  page.tsx                    Home: search form
  tee-times/page.tsx          Results: course list or map
  tee-times/[courseId]/       One course's tee times, grouped by day
  share/page.tsx              Landing page for a shared tee time
  courses/page.tsx            Every supported course
  api/tee-times/route.ts      Tee times for one date, CDN-cached
  api/weather/route.ts        Forecasts from Open-Meteo
components/
  search/                     Day picker and the other search controls
  results/                    Results list, map, course page, tee time tiles
hooks/                        URL search state, localStorage, location, data fetching
lib/
  courseHandlers/             One file per course
  phxApi.ts, foreupsoftwareApi.ts, chronogolfApi.ts, manualApi.ts
                              Platform adapters: fetch + normalize
  teeTimesService.ts          Fans out to every course, with caching
  dates.ts                    Course-local dates and times
  search.ts                   Search <-> URL, preferences, limits
  results.ts                  Filtering, merging days, sorting
  *.test.ts                   Unit tests
```
