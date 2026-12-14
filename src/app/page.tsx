import type { Metadata } from "next";
import { Chrome } from "@/components/chrome";
import { Experience } from "@/components/experience";
import { Contact } from "@/components/sections/contact";
import { Opening } from "@/components/sections/opening";
import { Reading } from "@/components/sections/reading";
import { RouteEditor } from "@/components/sections/route-editor";
import { Work } from "@/components/sections/work";
import { abs, jsonLdScript } from "@/content/seo";
import { names, seo, site } from "@/content/site";

/** The profile's head, for search, social cards and AI search: every word from src/content/site.ts (seo, names). */
export const metadata: Metadata = {
  alternates: {
    canonical: abs("/"),
    // the same profile in plain markdown, for AI search and assistants (llmstxt.org)
    types: {
      "text/markdown": [
        { url: "/llms.txt", title: `${site.name}: profile for AI search (llms.txt)` },
        { url: "/llms-full.txt", title: `${site.name}: full profile and CV (llms-full.txt)` },
      ],
    },
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
  openGraph: {
    type: "profile",
    firstName: names.given,
    lastName: names.family,
    username: names.handles[1],
    title: seo.socialTitle,
    description: seo.description,
    url: abs("/"),
    siteName: site.name,
    locale: "en_US",
    images: [{ ...seo.ogImage, type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: seo.socialTitle,
    description: seo.description,
    images: [{ url: seo.ogImage.url, alt: seo.ogImage.alt }],
  },
};

export default function Page() {
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: jsonLdScript escapes markup. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript() }} />
      <a className="skip" href="#work">
        Skip to my work
      </a>
      <Reading />
      <div id="story">
        <main
          id="viewer"
          aria-label="The path I didn’t draw. Scroll, use the chapter buttons or use the left and right arrow keys."
        >
          <span id="show" />
          <Experience />
          <Chrome />
          <RouteEditor />
          <Opening />
        </main>
      </div>
      <Work />
      <Contact />
    </>
  );
}
