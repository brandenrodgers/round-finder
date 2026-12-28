"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import SearchIcon from "@mui/icons-material/Search";
import { preferencesStore } from "@/hooks/preferences";
import { useClock } from "@/hooks/useClock";
import { cleanDates, serializeSearch, startingDates, startingWindow } from "@/lib/search";
import SearchFields from "./SearchFields";
import type { SearchDraft } from "./SearchFields";

/**
 * The search card on the home page. Starts from whatever the person searched
 * last time, adjusted so that it can still find something at this hour.
 */
export default function HomeSearch() {
  const router = useRouter();
  const now = useClock();
  const today = now?.date ?? null;
  const preferences = preferencesStore.useValue();
  const [changes, setChanges] = useState<Partial<SearchDraft>>({});
  const [submitting, setSubmitting] = useState(false);

  // Until a day or a window is picked by hand, both follow the clock: tomorrow
  // once today is over, and the rest of today once the saved window has passed.
  const dates = changes.dates ?? (now ? startingDates(now) : []);
  const draft: SearchDraft = {
    dates,
    holes: preferences.holes,
    players: preferences.players,
    ...(now ? startingWindow(dates, preferences, now) : { from: preferences.from, to: preferences.to }),
    ...changes,
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!now || !today) return;
    const cleaned = cleanDates(draft.dates, today);
    // Saved filters (price, distance, favorites, driving range) carry over too;
    // the results page shows which are on.
    const next = { ...preferences, ...draft, dates: cleaned.length ? cleaned : startingDates(now) };
    preferencesStore.write({
      ...preferences,
      holes: next.holes,
      players: next.players,
      // Only a window picked by hand is worth remembering. One that was moved
      // to fit the hour would be the wrong place to start tomorrow morning.
      from: changes.from ?? preferences.from,
      to: changes.to ?? preferences.to,
    });
    setSubmitting(true);
    router.push(`/tee-times?${serializeSearch({ ...next, day: null, view: "list" })}`);
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        width: "100%",
        maxWidth: 520,
        bgcolor: "background.paper",
        borderRadius: 5,
        p: { xs: 2.25, sm: 3 },
        boxShadow: "0 24px 60px -20px rgba(10, 30, 20, 0.55), 0 2px 8px rgba(10, 30, 20, 0.12)",
      }}
    >
      <SearchFields
        today={today}
        value={draft}
        onChange={(patch) => setChanges((prev) => ({ ...prev, ...patch }))}
      />
      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        loading={submitting}
        disabled={!today}
        startIcon={<SearchIcon />}
        sx={{ mt: 2.5 }}
      >
        Find tee times
      </Button>
    </Box>
  );
}
