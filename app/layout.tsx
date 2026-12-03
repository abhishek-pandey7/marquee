import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "./globals.css";

const sofia = Sofia_Sans({
  variable: "--font-sofia",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const sofiaXC = Sofia_Sans_Extra_Condensed({
  variable: "--font-sofia-xc",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT ?? 3000}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Marquee", template: "%s | Marquee" },
  description: "Release pages for songs and short films. One file per release; the page takes its colors from the cover art.",
  applicationName: "Marquee",
};

export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`theme-root ${sofia.variable} ${sofiaXC.variable} antialiased`}>
      <body className="grain min-h-dvh bg-surface text-ink">{children}</body>
    </html>
  );
}
