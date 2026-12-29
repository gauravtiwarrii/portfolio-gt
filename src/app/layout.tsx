import type { Metadata, Viewport } from "next";
import { Geist_Mono, Special_Gothic } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ReturnToPlace } from "@/components/layout/ReturnToPlace";
import { ADSENSE_CLIENT, adsenseEnabled } from "@/lib/adsense";
import { preferenceScript } from "@/lib/preferences";
import { site } from "@/lib/site";
import "./globals.css";

/** One family, two cuts: wide for headings, regular for reading. `wdth` is the axis between them. */
const sans = Special_Gothic({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-special-gothic",
  // Next.js has no metrics for this family, so the matching fallback is written by hand in base.css.
  adjustFontFallback: false,
  fallback: ["Special Gothic Fallback"],
});
// Code isn't on every page, so the browser fetches this when it meets it.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  formatDetection: { telephone: false, address: false, email: false },
  // Proves site ownership to AdSense without loading any ad code.
  ...(adsenseEnabled() ? { other: { "google-adsense-account": ADSENSE_CLIENT } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: site.themeColor.dark },
    { media: "(prefers-color-scheme: light)", color: site.themeColor.light },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Vercel's scripts exist only on Vercel. Elsewhere they would be 404s.
  const onVercel = Boolean(process.env.VERCEL);

  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferenceScript }} />
      </head>
      <body>
        {children}
        <ReturnToPlace />
        {onVercel ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
