"use client";

import { useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

export default function AboutDialog({ light = false }: { light?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton
        aria-label="About Round Finder"
        onClick={() => setOpen(true)}
        sx={{ color: light ? "#fff" : "text.secondary" }}
      >
        <InfoOutlinedIcon />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth aria-labelledby="about-title">
        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1.5 }}>
            <Typography id="about-title" variant="h3" sx={{ fontSize: "1.6rem" }}>
              About Round Finder
            </Typography>
            <IconButton aria-label="Close" onClick={() => setOpen(false)} size="small" sx={{ mt: -0.5, mr: -1 }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Round Finder shows available tee times at public golf courses in and around the Boston
            area, all in one place. Pick your days, group size and time window, and you&apos;ll see
            which courses have openings that match.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            Tap a course to see its times, then tap a time to go straight to that course&apos;s own
            booking page.
          </Typography>

          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
            Why not just use a booking app?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            Most booking apps only list courses that have partnered with them, so you only see a
            fraction of what&apos;s available, and they add a convenience fee per round. Round
            Finder searches the courses directly and links you to the course&apos;s own booking
            page, so you pay exactly what the course charges.
          </Typography>

          <Button component={Link} href="/courses" variant="outlined" fullWidth onClick={() => setOpen(false)}>
            See all supported courses
          </Button>

          <Box sx={{ mt: 3, pt: 2.5, borderTop: 1, borderColor: "divider", textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Built for fun, not profit. If it helps you get out on the course, feel free to buy me
              a beer for my next round.
            </Typography>
            <Button
              href="https://www.buymeacoffee.com/brandenr"
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                bgcolor: "#FFDD00",
                color: "#000",
                fontWeight: 700,
                "&:hover": { bgcolor: "#F0CF00" },
              }}
            >
              🍺 Buy me a beer
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}
