import axios from "axios";

/** How long to wait for any one booking site before giving up on it. */
export const UPSTREAM_TIMEOUT_MS = 8000;

/** Shared client for booking-platform requests, so none of them can hang a search. */
export const http = axios.create({ timeout: UPSTREAM_TIMEOUT_MS });
