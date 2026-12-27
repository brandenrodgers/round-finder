import { createTheme } from "@mui/material/styles";

/** The palette, for the few places that style outside the MUI theme (map markers, OG image). */
export const tokens = {
  ink: "#14211B",
  muted: "#5A665F",
  faint: "#8B958F",
  line: "#E4E0D5",
  paper: "#F6F3EC",
  surface: "#FFFFFF",
  tint: "#E8F2EC",
  green: "#0E6B48",
  greenDark: "#094B33",
  greenLight: "#3F9273",
  gold: "#9A7218",
  goldTint: "#F6EBCF",
};

export const displayFont = "var(--font-display), Georgia, serif";

const theme = createTheme({
  palette: {
    primary: {
      light: tokens.greenLight,
      main: tokens.green,
      dark: tokens.greenDark,
      contrastText: "#fff",
    },
    secondary: { main: tokens.gold, contrastText: "#fff" },
    text: { primary: tokens.ink, secondary: tokens.muted, disabled: tokens.faint },
    divider: tokens.line,
    background: { default: tokens.paper, paper: tokens.surface },
  },
  // 4px, so `borderRadius: 3` in sx means 12px, like spacing.
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: "var(--font-sans), system-ui, -apple-system, 'Segoe UI', sans-serif",
    h1: { fontFamily: displayFont, fontWeight: 400, letterSpacing: "-0.01em" },
    h2: { fontFamily: displayFont, fontWeight: 400, letterSpacing: "-0.01em" },
    h3: { fontFamily: displayFont, fontWeight: 400 },
    button: { textTransform: "none", fontWeight: 600 },
    overline: { fontWeight: 600, letterSpacing: "0.08em", lineHeight: 1.6 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: "antialiased" },
        a: { color: "inherit" },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 18 },
        sizeLarge: { paddingBlock: 12, fontSize: "1rem" },
      },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 18 } },
    },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: 12 } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: tokens.ink, fontSize: "0.75rem" } },
    },
    MuiSkeleton: {
      defaultProps: { animation: "wave" },
      styleOverrides: { root: { backgroundColor: "rgba(20, 33, 27, 0.07)" } },
    },
  },
});

export default theme;
