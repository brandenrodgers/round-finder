"use client";

import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { formatTimeWindow } from "@/lib/format";
import type { Holes, Players } from "@/lib/types";
import DayPicker from "./DayPicker";
import Segmented from "./Segmented";
import TimeWindow from "./TimeWindow";

export type SearchDraft = {
  dates: string[];
  holes: Holes;
  players: Players;
  from: number;
  to: number;
  range: boolean;
};

const HOLES: Array<{ value: Holes; label: string }> = [
  { value: 9, label: "9 holes" },
  { value: 18, label: "18 holes" },
];

const PLAYERS: Array<{ value: Players; label: string }> = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
];

function Field({
  label,
  aside,
  children,
}: {
  label: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", mb: 0.75 }}>
        <Typography variant="overline" color="text.secondary" sx={{ fontSize: "0.6875rem" }}>
          {label}
        </Typography>
        {aside && (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {aside}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

/** The search controls, shared by the home page and the results "Edit search" dialog. */
export default function SearchFields({
  today,
  value,
  onChange,
  showRange = false,
}: {
  /** Null until the browser clock is available; the day picker waits for it. */
  today: string | null;
  value: SearchDraft;
  onChange: (patch: Partial<SearchDraft>) => void;
  showRange?: boolean;
}) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      <Field label="When">
        {today ? (
          <DayPicker today={today} value={value.dates} onChange={(dates) => onChange({ dates })} />
        ) : (
          <Skeleton variant="rounded" height={178} />
        )}
      </Field>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>
        <Field label="Round">
          <Segmented label="Round length" options={HOLES} value={value.holes} onChange={(holes) => onChange({ holes })} />
        </Field>
        <Field label="Players">
          <Segmented label="Players" options={PLAYERS} value={value.players} onChange={(players) => onChange({ players })} />
        </Field>
      </Box>

      <Field label="Tee off between" aside={formatTimeWindow(value.from, value.to)}>
        <TimeWindow from={value.from} to={value.to} onChange={(from, to) => onChange({ from, to })} />
      </Field>

      {showRange && (
        <FormControlLabel
          sx={{ mt: -1 }}
          control={<Checkbox checked={value.range} onChange={(event) => onChange({ range: event.target.checked })} />}
          label={<Typography variant="body2">Only courses with a driving range</Typography>}
        />
      )}
    </Box>
  );
}
