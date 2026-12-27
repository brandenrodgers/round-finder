"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Coordinates } from "@/lib/types";

export type LocationState = {
  status: "idle" | "loading" | "granted" | "denied";
  coords: Coordinates | null;
};

const INITIAL: LocationState = { status: "idle", coords: null };

let state = INITIAL;
const listeners = new Set<() => void>();

const setState = (next: LocationState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Ask the browser where the person is. Shows the permission prompt if needed. */
export const requestLocation = (): void => {
  if (state.status === "loading") return;
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    setState({ status: "denied", coords: null });
    return;
  }
  setState({ ...state, status: "loading" });
  navigator.geolocation.getCurrentPosition(
    (position) =>
      setState({
        status: "granted",
        coords: { lat: position.coords.latitude, lng: position.coords.longitude },
      }),
    () => setState({ status: "denied", coords: null }),
    // A rough, recent fix is plenty for "how far is this course".
    { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 }
  );
};

export const useLocation = (): LocationState =>
  useSyncExternalStore(subscribe, () => state, () => INITIAL);

/**
 * Use the person's location without prompting when they have already allowed
 * it. Otherwise wait until they ask for it (the "Use my location" button or the
 * Nearest sort) so nobody is hit with a permission prompt on arrival.
 */
export const useKnownLocation = (): void => {
  useEffect(() => {
    if (state.status !== "idle" || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (permission.state === "granted" && state.status === "idle") requestLocation();
      })
      .catch(() => {
        // Permissions API unsupported for geolocation; wait to be asked.
      });
  }, []);
};
