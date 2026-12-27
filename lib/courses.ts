import courseHandlers, { manualCourseHandlers } from "./courseHandlers/index.ts";
import type { CourseInfo, LiveHandler, ManualHandler } from "./types.ts";

export const liveHandlers: LiveHandler[] = Object.values(courseHandlers);
export const manualHandlers: ManualHandler[] = Object.values(manualCourseHandlers);

/** Strip the fetch logic so a handler can be sent to the browser. */
export const toCourseInfo = (handler: LiveHandler | ManualHandler): CourseInfo => ({
  id: handler.id,
  name: handler.name,
  type: handler.type,
  bookLink: handler.bookLink,
  image: handler.image,
  rank: handler.rank,
  coordinates: handler.coordinates,
  location: handler.location,
  nineHoleOnly: handler.nineHoleOnly,
  hasRange: handler.hasRange,
});

export const findHandler = (id: string): LiveHandler | ManualHandler | undefined =>
  [...liveHandlers, ...manualHandlers].find((handler) => handler.id === id);
