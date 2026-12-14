import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { abs } from "@/content/seo";
import { seo, site } from "@/content/site";

import "./globals.css";
import "./styles/chrome.css";
import "./styles/route.css";
import "./styles/portfolio.css";
import "./styles/responsive.css";
import "./styles/path-editor.css";
import "./styles/sketch.css";
import "./styles/library.css";
import "./styles/sound.css";
import "./styles/workshop.css";
import "./styles/night.css";
import "./styles/illustrations.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: seo.title, template: `%s · ${site.name}` },
  description: seo.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: abs("/") }],
  creator: site.name,
  publisher: site.name,
  // the home-screen name on iOS (the manifest's short_name); only the title, the page stays a page in the browser
  other: { "apple-mobile-web-app-title": seo.shortName },
  formatDetection: { telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#103344",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body id="top">
        <noscript>
          <style>{"#story,.try,.interactive{display:none}#reading{display:block}"}</style>
        </noscript>
        {children}
        {/* Vercel Web Analytics and Speed Insights (the project's dashboard collects them) */}
        {process.env.VERCEL && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
