"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import CheckIcon from "@mui/icons-material/Check";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { requestLocation } from "@/hooks/useLocation";
import { DISTANCE_OPTIONS, NO_FILTERS, PRICE_OPTIONS, hasFilters } from "@/lib/search";
import type { Search } from "@/lib/search";
import { tokens } from "@/lib/theme";

/** `pop` plays a small bounce; it is only set once someone has used the filters. */
const chipSx = (active: boolean, pop = false) => ({
  appearance: "none",
  cursor: "pointer",
  font: "inherit",
  flexShrink: 0,
  display: "inline-flex",
  alignItems: "center",
  gap: 0.5,
  height: 34,
  px: 1.5,
  borderRadius: 999,
  border: 1,
  borderColor: active ? "primary.main" : "divider",
  bgcolor: active ? tokens.tint : "background.paper",
  color: active ? "primary.dark" : "text.primary",
  fontSize: "0.8125rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  transition: "background-color 180ms, border-color 180ms, color 180ms, transform 120ms",
  animation: active && pop ? "rf-chip-pop 260ms var(--rf-ease-out)" : "none",
  "&:active": { transform: "scale(0.96)" },
  "&:hover": { borderColor: active ? "primary.dark" : "rgba(20, 33, 27, 0.3)" },
  "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
});

function ToggleChip({
  active,
  pop,
  onToggle,
  children,
}: {
  active: boolean;
  pop: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <Box component="button" type="button" aria-pressed={active} onClick={onToggle} sx={chipSx(active, pop)}>
      {children}
    </Box>
  );
}

/** A chip that opens a short list of limits, with "any" to clear it. */
function LimitChip({
  name,
  value,
  options,
  describe,
  anyLabel,
  note,
  pop,
  onChange,
}: {
  /** What the limit is on, shown when none is set, e.g. "Price". */
  name: string;
  pop: boolean;
  value: number | null;
  options: number[];
  describe: (value: number) => string;
  anyLabel: string;
  note?: string;
  onChange: (value: number | null) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const choose = (next: number | null) => {
    setAnchor(null);
    onChange(next);
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label={value === null ? `${name}: ${anyLabel}` : `${name}: ${describe(value)}`}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ ...chipSx(value !== null, pop), pr: 1 }}
      >
        {value === null ? name : describe(value)}
        <KeyboardArrowDownIcon sx={{ fontSize: 18, opacity: 0.7 }} />
      </Box>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {[null, ...options].map((option) => (
          <MenuItem
            key={option ?? "any"}
            selected={option === value}
            onClick={() => choose(option)}
            sx={{ minWidth: 190, justifyContent: "space-between", gap: 2 }}
          >
            {option === null ? anyLabel : describe(option)}
            {option === value && <CheckIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
        {note && (
          <Typography
            component="li"
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", px: 2, pt: 1, pb: 0.5, maxWidth: 220, borderTop: 1, borderColor: "divider", mt: 0.5 }}
          >
            {note}
          </Typography>
        )}
      </Menu>
    </>
  );
}

export const describePrice = (dollars: number): string => `$${dollars} or less`;
export const describeDistance = (miles: number): string => `Within ${miles} mi`;

/** Optional filters on the results list. They are remembered like the rest of the search. */
export default function FilterBar({
  search,
  onChange,
  locationKnown,
}: {
  search: Search;
  onChange: (patch: Partial<Search>) => void;
  /** Whether we already know where the person is; a distance limit asks if not. */
  locationKnown: boolean;
}) {
  // Filters that were already on when the page opened shouldn't bounce.
  const [used, setUsed] = useState(false);
  const change = (patch: Partial<Search>) => {
    setUsed(true);
    onChange(patch);
  };

  return (
    <Box
      role="group"
      aria-label="Filters"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        overflowX: "auto",
        mx: { xs: -2, sm: 0 },
        px: { xs: 2, sm: 0 },
        py: 0.5,
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      <ToggleChip active={search.favorites} pop={used} onToggle={() => change({ favorites: !search.favorites })}>
        {search.favorites ? (
          <FavoriteIcon sx={{ fontSize: 16, color: "#D6336C" }} />
        ) : (
          <FavoriteBorderIcon sx={{ fontSize: 16, opacity: 0.7 }} />
        )}
        Favorites
      </ToggleChip>
      <LimitChip
        name="Price"
        value={search.maxPrice}
        options={PRICE_OPTIONS}
        describe={describePrice}
        anyLabel="Any price"
        note="A price limit hides times with no listed price."
        pop={used}
        onChange={(maxPrice) => change({ maxPrice })}
      />
      <LimitChip
        name="Distance"
        value={search.within}
        options={DISTANCE_OPTIONS}
        describe={describeDistance}
        anyLabel="Any distance"
        pop={used}
        onChange={(within) => {
          // Choosing a distance is the moment to ask where the person is.
          if (within !== null && !locationKnown) requestLocation();
          change({ within });
        }}
      />
      <ToggleChip active={search.range} pop={used} onToggle={() => change({ range: !search.range })}>
        Driving range
      </ToggleChip>
      {hasFilters(search) && (
        <Button
          size="small"
          color="inherit"
          onClick={() => change(NO_FILTERS)}
          sx={{
            flexShrink: 0,
            color: "text.secondary",
            animation: used ? "rf-slide-in 220ms var(--rf-ease-out) both" : undefined,
          }}
        >
          Clear
        </Button>
      )}
    </Box>
  );
}
