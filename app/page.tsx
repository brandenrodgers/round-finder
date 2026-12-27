import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import SiteHeader from "@/components/SiteHeader";
import HomeSearch from "@/components/search/HomeSearch";
import { liveHandlers } from "@/lib/courses";

const HERO_IMAGE = "https://i.imgur.com/qztJS54.jpg";

export default function HomePage() {
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#1d3327",
        backgroundImage: `linear-gradient(180deg, rgba(9, 28, 19, 0.72) 0%, rgba(9, 28, 19, 0.35) 45%, rgba(9, 28, 19, 0.6) 100%), url(${HERO_IMAGE})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <SiteHeader overlay />
      <Box
        component="main"
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: "center",
          justifyContent: "center",
          gap: { xs: 3, md: 8 },
          px: { xs: 2, sm: 3 },
          pt: { xs: 2, md: 0 },
          pb: { xs: 4, md: 6 },
        }}
      >
        <Box sx={{ maxWidth: 440, color: "#fff", textAlign: { xs: "center", md: "left" } }}>
          <Typography
            variant="h1"
            sx={{ fontSize: { xs: "2.25rem", sm: "2.75rem", md: "3.5rem" }, lineHeight: 1.05, mb: 1.5 }}
          >
            Every open tee time around Boston
          </Typography>
          <Typography sx={{ fontSize: { xs: "1rem", md: "1.125rem" }, color: "rgba(255,255,255,0.88)" }}>
            {liveHandlers.length} public courses checked live. Book direct with the course, with no
            added fees.
          </Typography>
        </Box>
        <HomeSearch />
      </Box>
    </Box>
  );
}
