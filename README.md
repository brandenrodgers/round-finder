# Round Finder

Search tee times at public golf courses around Boston in one place, then book directly with the course. Live at [round-finder.com](https://round-finder.com).

The app reads availability from the booking platforms the courses already use, normalizes it, and shows it with prices, weather, distance, and a map. There is no database, no accounts, and nothing to operate: the only state is the URL and the visitor's own browser storage.

## How it works

1. The home page collects a search: one or more days (up to 5 of the next 14), 9 or 18 holes, group size, and a tee-off time window.
2. The search lives in the URL (`/tee-times?dates=2026-04-18,2026-04-19&holes=18&players=2&from=7&to=11`), so results can be refreshed, bookmarked, and shared.
3. The results page calls `/api/tee-times?date=YYYY-MM-DD` once per day. That route asks every live course in parallel, with an 8-second timeout per course, and returns normalized tee times. Days load independently and appear as they arrive.

   A course counts as failed, and is listed as one to check directly, when its booking site times out, errors, or sends something that isn't a tee sheet (a block page, a changed format). Read as an empty tee sheet, that last case would make the course look fully booked. ForeUp's bare `false` is the exception: it is what a course that isn't taking bookings online sends.
4. Filtering, sorting, and grouping happen in the browser (`lib/results.ts`), so changing the filters doesn't refetch.
5. Clicking a tee time opens the course's own booking site.

A search nobody has filled in yet starts from the last one, adjusted so it can still find something (`startingDates` and `startingWindow` in `lib/search.ts`). When it is for today alone and the saved time window is already over, the window becomes the rest of today; once the latest tee-off hour has passed, it starts on tomorrow. This covers the home page and results URLs that leave out the window or the days. A window written in the URL or picked by hand is never changed, and an adjusted one isn't saved as the visitor's preference from the home page.

Tee times are matched to the group size both ways: a slot needs enough open spots, and the group needs to be big enough for it. Courses close some slots to singles (often whole weekend mornings), which TeeItUp reports as the rates' `allowedPlayers` and ForeUp as `allowed_group_sizes`; that becomes `minPlayers` on a tee time, and smaller groups don't see it.

### Filters

The results page has four optional filters, each carried in the URL: favorites only (`favorites=1`), a price limit (`maxPrice=40`), a distance limit in miles (`within=15`), and courses with a driving range (`range=1`).

- A price limit hides tee times with no listed price, since there's no telling whether they fit.
- A distance limit needs the visitor's location. Until that is known it hides nothing, and the page says so.
- On a single course's page only the price limit applies; the other three choose courses.

### Weather and daylight

Forecasts come from Open-Meteo through `/api/weather`. The results list shows each day's forecast. A course's page asks for the forecast at that course, hour by hour, so every tee time shows the temperature, chance of rain, and wind for the hour it starts.

Tee times are also checked against sunset: a time is marked when a round starting then would still be going at sunset, allowing about 4½ hours for 18 holes and 2¼ for 9 (`ROUND_MINUTES` in `lib/weather.ts`).

### Calendar and home screen

- "Add to calendar" on a tee time links to `/api/calendar`, which returns an `.ics` event. It is a server route rather than a file built in the browser because phones only offer "Add to Calendar" for a real URL. The event is a reminder; it says plainly that it doesn't book the round.
- `app/manifest.ts` makes the site installable to a phone's home screen. There is no service worker, so nothing extra is stored on the device.

### Search engines and AI tools

Three generated files tell crawlers what is here. None of them is a page, and all three are built with the site, so they cost nothing to serve.

- `/robots.txt` (`app/robots.ts`) opens everything to crawlers, `/api` included, because the results pages load their tee times from it.
- `/sitemap.xml` (`app/sitemap.ts`) lists the fixed pages and one page per live course. Searches and shared tee times are left out: each is a dated URL that is stale within days.
- `/llms.txt` (`app/llms.txt/route.ts`, written by `lib/llms.ts`) describes the site for AI tools in the [llms.txt](https://llmstxt.org) format: how to link to a search, the JSON routes, and every course. It is built from the course list and the search limits, so adding a course updates it.

All three use `SITE_URL` in `lib/site.ts`, which is the `www` address, since the bare domain redirects there.

### Caching

`/api/tee-times` responses are cached at the CDN for 5 minutes (`s-maxage`), so most searches never touch the booking sites. If any course fails, the response is cached for only 60 seconds so it is retried soon. A small in-memory cache in `lib/teeTimesService.ts` covers local development and collapses concurrent identical requests.

In the browser, tee times are kept while someone moves between the results pages, and fetched again once they are 5 minutes old: on the next navigation, or when the visitor comes back to the tab (`visibilitychange` in `hooks/useTeeTimes.tsx`), which is usually just after booking in another one.

The API only accepts real dates from today to 30 days out, which bounds both the cache and the load a caller can put on the booking sites.

### Time zones

All dates and times are course-local (`America/New_York`), regardless of where the server or the browser is. Booking platforms disagree on format (TeeItUp sends UTC instants, ForeUp sends local wall-clock strings); `parseClockTime` in `lib/dates.ts` handles both without depending on the machine's time zone.

### What is remembered

Stored in the visitor's `localStorage`, never on a server:

- `round-finder:preferences`: last holes, players, time window, filters, and sort
- `round-finder:favorites`: favorited course ids (favorites sort first under "Recommended")

Location is only requested when the visitor asks for it ("Use my location", the Nearest sort, or a distance limit), or silently if they have already granted it.

### Motion

The small animations are CSS plus React's `<ViewTransition>`, with no animation library. `app/motion.css` holds the keyframes and the view-transition styles, and has the notes on how they fit together.

- Course cards glide when the order changes, rise in as results arrive, and shrink out when a filter removes them. A course's photo grows from its card into the top of the course page and back.
- View transitions only run for updates React treats as transitions, so the things that reorder results are made transitions on purpose: tee times arriving (`startTransition` in `hooks/useTeeTimes.tsx`), and saved favorites and preferences (`useDeferredValue` in `useResults.ts` and `hooks/useSearch.ts`).
- Browsers without view transitions swap content instantly. Visitors who ask their device to reduce motion get no animation at all.

## Courses

Every course is one small file in `lib/courseHandlers/`, registered in `lib/courseHandlers/index.ts`.

| Platform | Factory | Prices | Notes |
|---|---|---|---|
| TeeItUp / PHX (`*.book.teeitup.golf`) | `makePHXHandler` | Yes, as a range across rates | Fees arrive in cents; times in UTC |
| ForeUp (`foreupsoftware.com`) | `makeForeupsoftwareHandler` | Yes | Separate 9- and 18-hole fees and spots |
| Anything else | `makeManualHandler` | No | Listed under "More courses nearby" with a link out |

Courses on **CPS Golf** (`*.cps.golf`), **Tenfore** and **Chronogolf** are link-only. CPS Golf and Tenfore reject requests that don't come from their own web apps, and Chronogolf's firewall turns away requests from the servers this runs on. Working around either isn't something this project does. Courses on Teesnap, Club Caddie, GolfRev, and Quick18 are link-only because there is no adapter for those platforms.

Some ForeUp courses (Hoodkroft, Ould Newbury, Pembroke) are link-only for a different reason: they switch online booking off for the winter, which hides the ids a live handler needs. Once they reopen, the ids can be read from the booking page and the course moved to a live handler.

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

To find a course's ids:

- **TeeItUp**: the alias is the first part of the booking site's address (`my-golf-course.book.teeitup.golf`). Requesting `https://phx-api-be-east-1b.kenna.io/facilities` with the header `X-Be-Alias: <alias>` returns the facility id.
- **ForeUp**: the booking id is in the page URL (`/booking/<bookingId>/...`). The page source defines `SCHEDULES`, which lists each schedule's `teesheet_id` (the schedule id) and its booking classes; use the public one.

Coordinates should be the course itself, not the middle of its town: distances, the distance filter, and the course's forecast all use them.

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
  api/weather/route.ts        Forecasts from Open-Meteo, daily and hourly
  api/calendar/route.ts       An .ics calendar entry for one tee time
  manifest.ts                 Makes the site installable
  robots.ts, sitemap.ts       What crawlers may read, and the pages worth finding
  llms.txt/route.ts           The site described for AI tools
  motion.css                  Keyframes and view-transition styles
components/
  search/                     Day picker and the other search controls
  results/                    Results list, map, course page, tee time tiles
  motion/                     Animated pieces shared across pages
hooks/                        URL search state, localStorage, location, data fetching
lib/
  courseHandlers/             One file per course
  phxApi.ts, foreupsoftwareApi.ts, manualApi.ts
                              Platform adapters: fetch + normalize
  teeTimesService.ts          Fans out to every course, with caching
  dates.ts                    Course-local dates and times
  search.ts                   Search <-> URL, preferences, filters, limits
  results.ts                  Filtering, merging days, sorting
  weather.ts                  Forecast parsing and the sunset check
  calendar.ts                 Calendar links and events
  llms.ts                     The text of /llms.txt
  *.test.ts                   Unit tests
```
