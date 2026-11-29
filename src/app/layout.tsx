import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Design ad posters in your browser and download print-ready vector PDFs. No sign-up.";

/**
 * Where the site is served, so links in the metadata (e.g. the preview image) are
 * absolute. Netlify sets DEPLOY_PRIME_URL for previews and URL for production.
 */
const SITE_URL = process.env.DEPLOY_PRIME_URL ?? process.env.URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Poster Generator", template: "%s · Poster Generator" },
  description: DESCRIPTION,
  applicationName: "Poster Generator",
  openGraph: {
    type: "website",
    siteName: "Poster Generator",
    title: "Poster Generator",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased motion-safe:scroll-smooth`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
