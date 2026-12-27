"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import SearchIcon from "@mui/icons-material/Search";
import { preferencesStore } from "@/hooks/preferences";
import { useToday } from "@/hooks/useClock";
import { cleanDates, serializeSearch } from "@/lib/search";
import SearchFields from "./SearchFields";
import type { SearchDraft } from "./SearchFields";

/** The search card on the home page. Starts from whatever the person searched last time. */
export default function HomeSearch() {
  const router = useRouter();
  const today = useToday();
  const preferences = preferencesStore.useValue();
  const [changes, setChanges] = useState<Partial<SearchDraft>>({});
  const [submitting, setSubmitting] = useState(false);

  const draft: SearchDraft = {
    dates: today ? [today] : [],
    holes: preferences.holes,
    players: preferences.players,
    from: preferences.from,
    to: preferences.to,
    ...changes,
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!today) return;
    const dates = cleanDates(draft.dates, today);
    // Saved filters (price, distance, favorites, driving range) carry over too;
    // the results page shows which are on.
    const next = { ...preferences, ...draft, dates: dates.length ? dates : [today] };
    preferencesStore.write({ ...preferences, holes: next.holes, players: next.players, from: next.from, to: next.to });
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
