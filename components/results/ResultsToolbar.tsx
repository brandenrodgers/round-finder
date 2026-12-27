"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import TuneIcon from "@mui/icons-material/Tune";
import ViewAgendaOutlinedIcon from "@mui/icons-material/ViewAgendaOutlined";
import SearchFields from "@/components/search/SearchFields";
import type { SearchDraft } from "@/components/search/SearchFields";
import { requestLocation } from "@/hooks/useLocation";
import { describeSearch, formatDates, formatTimeWindow } from "@/lib/format";
import { SORT_OPTIONS } from "@/lib/search";
import { TOOLBAR_TRANSITION_NAME } from "@/lib/motion";
import type { Search } from "@/lib/search";

function EditSearchDialog({
  today,
  search,
  onApply,
  onClose,
}: {
  today: string;
  search: Search;
  onApply: (draft: SearchDraft) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<SearchDraft>({
    dates: search.dates,
    holes: search.holes,
    players: search.players,
    from: search.from,
    to: search.to,
  });

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="edit-search-title">
      <DialogContent sx={{ p: { xs: 2.25, sm: 3 } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <Typography id="edit-search-title" variant="h3" sx={{ fontSize: "1.5rem" }}>
            Edit search
          </Typography>
          <IconButton aria-label="Close" onClick={onClose} size="small" sx={{ mr: -1 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
        <SearchFields
          today={today}
          value={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        />
        <Button variant="contained" size="large" fullWidth sx={{ mt: 2.5 }} onClick={() => onApply(draft)}>
          Show tee times
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function SortMenu({ value, onChange }: { value: Search["sort"]; onChange: (sort: Search["sort"]) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = SORT_OPTIONS.find((option) => option.value === value) ?? SORT_OPTIONS[0];

  return (
    <>
      <Button
        size="small"
        color="inherit"
        startIcon={<SwapVertIcon />}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label={`Sort: ${current.label}`}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ flexShrink: 0, minWidth: 0, "& .MuiButton-startIcon": { mr: { xs: 0, sm: 0.75 } } }}
      >
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
          {current.label}
        </Box>
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {SORT_OPTIONS.map((option) => (
          <MenuItem
            key={option.value}
            selected={option.value === value}
            onClick={() => {
              setAnchor(null);
              // Sorting by distance is the moment to ask where the person is.
              if (option.value === "distance") requestLocation();
              onChange(option.value);
            }}
            sx={{ minWidth: 190, justifyContent: "space-between", gap: 2 }}
          >
            {option.label}
            {option.value === value && <CheckIcon fontSize="small" color="primary" />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function ViewToggle({ value, onChange }: { value: Search["view"]; onChange: (view: Search["view"]) => void }) {
  const options = [
    { value: "list" as const, label: "List view", Icon: ViewAgendaOutlinedIcon },
    { value: "map" as const, label: "Map view", Icon: MapOutlinedIcon },
  ];
  return (
    <Box
      role="group"
      aria-label="View"
      sx={{ display: "flex", flexShrink: 0, p: 0.375, borderRadius: 999, bgcolor: "rgba(20, 33, 27, 0.06)" }}
    >
      {options.map(({ value: optionValue, label, Icon }) => {
        const selected = optionValue === value;
        return (
          <IconButton
            key={optionValue}
            size="small"
            aria-label={label}
            aria-pressed={selected}
            onClick={() => onChange(optionValue)}
            sx={{
              borderRadius: 999,
              px: 1.25,
              color: selected ? "text.primary" : "text.secondary",
              bgcolor: selected ? "background.paper" : "transparent",
              boxShadow: selected ? "0 1px 2px rgba(0,0,0,0.16)" : "none",
              "&:hover": { bgcolor: selected ? "background.paper" : "rgba(20, 33, 27, 0.06)" },
            }}
          >
            <Icon sx={{ fontSize: 18 }} />
          </IconButton>
        );
      })}
    </Box>
  );
}

/** The sticky bar on results pages: what was searched, plus sort and view controls. */
export default function ResultsToolbar({
  today,
  search,
  onChange,
  leading,
  showListControls = true,
}: {
  today: string;
  search: Search;
  onChange: (patch: Partial<Search>) => void;
  /** Shown before the search summary, e.g. a back link. */
  leading?: React.ReactNode;
  showListControls?: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <Box
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 1100,
        viewTransitionName: TOOLBAR_TRANSITION_NAME,
        bgcolor: "rgba(246, 243, 236, 0.92)",
        backdropFilter: "blur(10px)",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Box
        sx={{
          maxWidth: 1168,
          mx: "auto",
          px: { xs: 2, sm: 3 },
          py: 1.25,
          display: "flex",
          alignItems: "center",
          gap: { xs: 0.75, sm: 1.5 },
        }}
      >
        {leading}
        <Box
          component="button"
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit search: ${describeSearch(search, today)}`}
          sx={{
            appearance: "none",
            cursor: "pointer",
            font: "inherit",
            flex: 1,
            minWidth: 0,
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            textAlign: "left",
            height: { xs: 48, md: 44 },
            pl: 1.75,
            pr: 2,
            borderRadius: 999,
            border: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            color: "text.primary",
            boxShadow: "0 1px 2px rgba(20, 33, 27, 0.06)",
            "&:hover": { borderColor: "rgba(20, 33, 27, 0.3)" },
            "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
          }}
        >
          <TuneIcon sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
          <Box
            component="span"
            sx={{
              minWidth: 0,
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              gap: { xs: 0, md: 0.75 },
              fontSize: "0.875rem",
              lineHeight: 1.25,
              "& > span": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
            }}
          >
            <Box component="span" sx={{ fontWeight: 600 }}>
              {formatDates(search.dates, today)}
            </Box>
            <Box
              component="span"
              sx={{ color: { xs: "text.secondary", md: "text.primary" }, fontSize: { xs: "0.75rem", md: "inherit" }, fontWeight: { xs: 500, md: 600 } }}
            >
              <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>· </Box>
              {search.holes} holes · {search.players} {search.players === 1 ? "player" : "players"} ·{" "}
              {formatTimeWindow(search.from, search.to)}
            </Box>
          </Box>
        </Box>
        {showListControls && (
          <>
            <SortMenu value={search.sort} onChange={(sort) => onChange({ sort })} />
            <ViewToggle value={search.view} onChange={(view) => onChange({ view })} />
          </>
        )}
      </Box>

      {editing && (
        <EditSearchDialog
          today={today}
          search={search}
          onClose={() => setEditing(false)}
          onApply={(draft) => {
            setEditing(false);
            onChange(draft);
          }}
        />
      )}
    </Box>
  );
}
