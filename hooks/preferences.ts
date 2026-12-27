"use client";

import { createStoredValue } from "./storedValue";
import { DEFAULT_PREFERENCES, parsePreferences } from "@/lib/search";
import type { Preferences } from "@/lib/search";

/** The last holes, players, time window, range filter and sort someone searched with. */
export const preferencesStore = createStoredValue<Preferences>(
  "round-finder:preferences",
  (raw) => parsePreferences(raw),
  DEFAULT_PREFERENCES
);

const NO_FAVORITES: string[] = [];

export const favoritesStore = createStoredValue<string[]>(
  "round-finder:favorites",
  (raw) =>
    Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : NO_FAVORITES,
  NO_FAVORITES
);

export const toggleFavorite = (courseId: string): void => {
  const current = favoritesStore.read();
  favoritesStore.write(
    current.includes(courseId) ? current.filter((id) => id !== courseId) : [...current, courseId]
  );
};
