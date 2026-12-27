"use client";

import IconButton from "@mui/material/IconButton";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { favoritesStore, toggleFavorite } from "@/hooks/preferences";

export default function FavoriteButton({ courseId, name }: { courseId: string; name: string }) {
  const isFavorite = favoritesStore.useValue().includes(courseId);
  return (
    <IconButton
      size="small"
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onClick={() => toggleFavorite(courseId)}
      sx={{
        bgcolor: "rgba(255,255,255,0.94)",
        boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
        "&:hover": { bgcolor: "#fff" },
        "&:active": { transform: "scale(0.92)" },
      }}
    >
      {isFavorite ? (
        <FavoriteIcon sx={{ fontSize: 18, color: "#D6336C" }} />
      ) : (
        <FavoriteBorderIcon sx={{ fontSize: 18, color: "text.secondary" }} />
      )}
    </IconButton>
  );
}
