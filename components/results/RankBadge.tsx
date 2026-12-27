import Box from "@mui/material/Box";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { getRankInfo } from "@/lib/rank";
import type { RankTier } from "@/lib/rank";
import type { Rank } from "@/lib/types";
import { tokens } from "@/lib/theme";

const STYLES: Record<RankTier, { color: string; bg: string }> = {
  top: { color: tokens.gold, bg: tokens.goldTint },
  great: { color: tokens.green, bg: tokens.tint },
  good: { color: tokens.muted, bg: "#fff" },
  fair: { color: tokens.muted, bg: "#fff" },
  avoid: { color: tokens.faint, bg: "#fff" },
};

/** The site's own (subjective) take on a course, from its 1–10 rank. */
export default function RankBadge({ rank }: { rank: Rank }) {
  const { tier, label } = getRankInfo(rank);
  const style = STYLES[tier];
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.25,
        height: 24,
        px: 1,
        borderRadius: 999,
        fontSize: "0.75rem",
        fontWeight: 700,
        lineHeight: 1,
        color: style.color,
        bgcolor: style.bg,
        boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
        whiteSpace: "nowrap",
      }}
    >
      {tier === "top" && <StarRoundedIcon sx={{ fontSize: 15, ml: -0.25 }} />}
      {label}
    </Box>
  );
}
