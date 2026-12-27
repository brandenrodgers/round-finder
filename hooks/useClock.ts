"use client";

import { useSyncExternalStore } from "react";
import { zonedNow } from "@/lib/dates";
import type { Now } from "@/lib/results";

const pad = (n: number) => String(n).padStart(2, "0");

/** A value that only changes once a minute, so it is safe as a store snapshot. */
const snapshot = (): string => {
  const { date, hours, minutes } = zonedNow();
  return `${date}T${pad(hours)}:${pad(minutes)}`;
};

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 20_000);
  return () => window.clearInterval(timer);
};

/**
 * The current date and time at the courses, refreshed every minute.
 *
 * Null while rendering on the server and during hydration: the server's idea
 * of "now" can be stale (static pages are built ahead of time), so anything
 * that depends on the clock waits for the browser.
 */
export const useClock = (): Now | null => {
  const value = useSyncExternalStore(subscribe, snapshot, () => null);
  if (!value) return null;
  const [date, time] = value.split("T");
  const [hours, minutes] = time.split(":").map(Number);
  return { date, hours, minutes };
};

export const useToday = (): string | null => {
  const value = useSyncExternalStore(subscribe, snapshot, () => null);
  return value ? value.slice(0, 10) : null;
};
