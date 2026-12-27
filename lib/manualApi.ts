import type { CourseOptions, ManualHandler } from "./types.ts";

/**
 * A course whose booking site we can't read. It is listed with a link out so
 * people can check availability themselves.
 */
export const makeManualHandler = (
  course: CourseOptions & { bookLink: string }
): ManualHandler => ({ ...course, type: "manual" });
