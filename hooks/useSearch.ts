"use client";

import { useCallback, useDeferredValue, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parseSearch, serializeSearch, toPreferences } from "@/lib/search";
import type { Clock, Search } from "@/lib/search";
import { preferencesStore } from "./preferences";

/**
 * The current search, read from the URL. The URL is the single source of
 * truth, which is what makes results refreshable, bookmarkable and shareable.
 * The clock only fills in what a URL leaves out (see `parseSearch`).
 */
export const useSearch = ({ date: today, hours }: Clock) => {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  // Saving a preference can change the search before the URL catches up (a
  // param missing from the URL falls back to what is saved). Deferring it makes
  // that change a transition like the URL's own, so results animate either way.
  const preferences = useDeferredValue(preferencesStore.useValue());
  const query = params.toString();

  const search = useMemo(
    () => parseSearch(new URLSearchParams(query), preferences, today, hours),
    [query, preferences, today, hours]
  );

  /** Change part of the search in place and remember it for next time. */
  const update = useCallback(
    (patch: Partial<Search>) => {
      const next = { ...search, ...patch };
      if (next.day && (next.dates.length < 2 || !next.dates.includes(next.day))) next.day = null;
      preferencesStore.write(toPreferences(next));
      router.replace(`${pathname}?${serializeSearch(next)}`, { scroll: false });
    },
    [search, pathname, router]
  );

  /** A link to another results page that carries the current search along. */
  const hrefFor = useCallback(
    (path: string, patch: Partial<Search> = {}) => `${path}?${serializeSearch({ ...search, ...patch })}`,
    [search]
  );

  return { search, update, hrefFor };
};
