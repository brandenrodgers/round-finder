import type { MetadataRoute } from "next";
import { liveHandlers } from "@/lib/courses";
import { SITE_URL } from "@/lib/site";

/**
 * The pages worth finding from a search engine: the fixed ones, and one per
 * course that is searched live. Searches and shared tee times are left out,
 * since each is a dated URL that stops being useful within days.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/tee-times", "/courses", ...liveHandlers.map(({ id }) => `/tee-times/${id}`)];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).toString() }));
}
