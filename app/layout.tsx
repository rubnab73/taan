import "./layers.css"; // MUST be first for Turbopack CSS layer ordering
import "./globals.css";

import type { Metadata } from "next";
import { AppProviders } from "@/components/providers/app-providers";

export const metadata: Metadata = {
  title: {
    default: "Taan — Your music, your space",
    template: "%s | Taan",
  },
  description:
    "A personal music streaming platform for discovering tracks, albums, artists, and playlists.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}