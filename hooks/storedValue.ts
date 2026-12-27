"use client";

import { useSyncExternalStore } from "react";

/**
 * A value kept in localStorage and shared by every component that uses it.
 * This is the app's only persistence: nothing about a visitor is stored on a server.
 */
export const createStoredValue = <T,>(
  key: string,
  parse: (raw: unknown) => T,
  fallback: T
) => {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue = fallback;
  // Set when storage is unavailable (private browsing, quota) so the value still
  // works for the rest of the visit.
  let memoryOnly = false;

  const read = (): T => {
    if (memoryOnly) return cachedValue;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      memoryOnly = true;
      return cachedValue;
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      try {
        cachedValue = raw === null ? fallback : parse(JSON.parse(raw));
      } catch {
        cachedValue = fallback;
      }
    }
    return cachedValue;
  };

  const write = (value: T): void => {
    const raw = JSON.stringify(value);
    cachedRaw = raw;
    cachedValue = value;
    try {
      window.localStorage.setItem(key, raw);
    } catch {
      memoryOnly = true;
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  /** Returns `fallback` on the server and during hydration, then the stored value. */
  const useValue = (): T => useSyncExternalStore(subscribe, read, () => fallback);

  return { read, write, useValue };
};
