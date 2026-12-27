import type { Rank } from "./types.ts";

export type RankTier = "top" | "great" | "good" | "fair" | "avoid";

/** Turn the 1–10 course rank into the label shown on cards. */
export const getRankInfo = (rank: Rank): { tier: RankTier; label: string } => {
  if (rank > 8) return { tier: "top", label: "Top pick" };
  if (rank > 6) return { tier: "great", label: "Great" };
  if (rank > 4) return { tier: "good", label: "Good" };
  if (rank > 2) return { tier: "fair", label: "Fair" };
  return { tier: "avoid", label: "Avoid" };
};
