import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import ThemeRegistry from "@/components/ThemeRegistry";
import { tokens } from "@/lib/theme";
import "./motion.css";

const display = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

const description =
  "Search tee times at public golf courses around Boston in one place, then book directly with the course.";

export const metadata: Metadata = {
  metadataBase: new URL("https://round-finder.com"),
  title: { default: "Round Finder", template: "%s · Round Finder" },
  description,
  openGraph: {
    title: "Round Finder",
    description,
    url: "https://round-finder.com",
    siteName: "Round Finder",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Round Finder", description },
  // Opens in its own window when added to an iPhone or iPad home screen.
  appleWebApp: { capable: true, title: "Round Finder", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: tokens.paper };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
        <Analytics />
      </body>
    </html>
  );
}
