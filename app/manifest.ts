import type { MetadataRoute } from "next";
import { tokens } from "@/lib/theme";

/**
 * Lets phones and desktops install Round Finder to the home screen, where it
 * opens in its own window. There is no service worker: nothing is stored or
 * cached on the device beyond what the browser already does.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Round Finder",
    short_name: "Round Finder",
    description:
      "Search tee times at public golf courses around Boston in one place, then book directly with the course.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: tokens.paper,
    theme_color: tokens.paper,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
