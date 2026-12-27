"use client";

import Box from "@mui/material/Box";

type Option<T> = { value: T; label: string };

/** A compact single-choice control, used for holes and players. */
export default function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<Option<T>>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Box
      role="radiogroup"
      aria-label={label}
      sx={{
        display: "grid",
        gridAutoFlow: "column",
        gridAutoColumns: "1fr",
        gap: 0.5,
        p: 0.5,
        borderRadius: 2.5,
        bgcolor: "rgba(20, 33, 27, 0.06)",
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Box
            key={String(option.value)}
            component="button"
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            sx={{
              appearance: "none",
              border: 0,
              cursor: "pointer",
              font: "inherit",
              fontWeight: 600,
              fontSize: "0.95rem",
              py: 1.1,
              px: 1,
              borderRadius: 2,
              color: selected ? "primary.contrastText" : "text.primary",
              bgcolor: selected ? "primary.main" : "transparent",
              transition: "background-color 120ms, color 120ms",
              "&:hover": { bgcolor: selected ? "primary.main" : "rgba(20, 33, 27, 0.06)" },
              "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
            }}
          >
            {option.label}
          </Box>
        );
      })}
    </Box>
  );
}
