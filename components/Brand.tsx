"use client";

import Link from "next/link";
import Box from "@mui/material/Box";
import { displayFont } from "@/lib/theme";

/** The Round Finder wordmark, linking home. */
export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Box
      component={Link}
      href="/"
      aria-label="Round Finder home"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        textDecoration: "none",
        color: light ? "#fff" : "text.primary",
        fontFamily: displayFont,
        fontSize: "1.35rem",
        lineHeight: 1,
        letterSpacing: "-0.01em",
        borderRadius: 1,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local icon */}
      <img src="/round-finder-icon.png" alt="" width={28} height={28} />
      Round Finder
    </Box>
  );
}
