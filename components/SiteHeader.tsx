"use client";

import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import AboutDialog from "./AboutDialog";
import Brand from "./Brand";

/**
 * The top bar. `overlay` is the transparent variant that sits on the home
 * page photo; everywhere else it is a solid bar.
 */
export default function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  return (
    <Box
      component="header"
      sx={{
        height: 60,
        px: { xs: 2, sm: 3 },
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        ...(overlay
          ? { position: "relative", zIndex: 1 }
          : { bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }),
      }}
    >
      <Brand light={overlay} />
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        <Button
          component={Link}
          href="/courses"
          size="small"
          sx={{ color: overlay ? "#fff" : "text.secondary" }}
        >
          Courses
        </Button>
        <AboutDialog light={overlay} />
      </Box>
    </Box>
  );
}
