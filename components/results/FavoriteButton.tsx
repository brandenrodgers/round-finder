"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { favoritesStore, toggleFavorite } from "@/hooks/preferences";

const PINK = "#D6336C";

export default function FavoriteButton({ courseId, name }: { courseId: string; name: string }) {
  const isFavorite = favoritesStore.useValue().includes(courseId);
  // Only a tap animates the heart; hearts that are already filled on arrival stay still.
  const [tapped, setTapped] = useState(false);

  return (
    <IconButton
      size="small"
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onClick={() => {
        setTapped(true);
        toggleFavorite(courseId);
      }}
      sx={{
        position: "relative",
        bgcolor: "rgba(255,255,255,0.94)",
        boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
        transition: "transform 120ms",
        "&:hover": { bgcolor: "#fff" },
        "&:active": { transform: "scale(0.92)" },
      }}
    >
      {isFavorite ? (
        <FavoriteIcon
          sx={{
            fontSize: 18,
            color: PINK,
            animation: tapped ? "rf-heart-pop 420ms var(--rf-spring) both" : undefined,
          }}
        />
      ) : (
        <FavoriteBorderIcon
          sx={{
            fontSize: 18,
            color: "text.secondary",
            animation: tapped ? "rf-heart-release 220ms var(--rf-ease-out) both" : undefined,
          }}
        />
      )}
      {tapped && isFavorite && (
        <Box
          component="span"
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: `2px solid ${PINK}`,
            pointerEvents: "none",
            animation: "rf-heart-ring 480ms var(--rf-ease-out) both",
          }}
        />
      )}
    </IconButton>
  );
}
