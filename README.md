# The Watermill

Mohammad AlOulabi’s portfolio at [oulabi.dev](https://oulabi.dev). Follow a delivery from the mill to the market, change its route, then open four project sketches in the workshop.

![The watermill and its valley](public/og.jpg)

## Local development

Use the Bun version pinned in `package.json`. The default site URL for metadata is `https://oulabi.dev`. To override it locally, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL`.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [the journey](http://localhost:3000/), [the workshop](http://localhost:3000/?view=workshop) or [the text version](http://localhost:3000/?q=static). The `view` parameter accepts `valley`, `wheel`, `drawing`, `road`, `path`, `book` and `workshop`. Use the arrow keys to move between chapters or open sketches. Escape closes a sketch.

## Where to make changes

- `src/content` holds the profile, CV, project stories, structured data and plain-text profiles. Keep project IDs stable for bookmarked links.
- `src/app` contains the Next.js routes, metadata and styles. The exported HTML includes the work and contact sections, even with JavaScript off.
- `src/components` contains the React controls, article layouts and illustrations. `src/bridges` connects the page and workshop to the scene.
- `src/lib` has the scroll positions, Drawsmith diagram edits and tournament logic. The return distance for an open sketch is set in `journey.ts`.
- `src/gl` owns the React Three Fiber stage, Three.js scenes and rendering passes. The stage loads on the client. `public/art` holds the textures.
- `src/audio` provides the opt-in score and sound effects.

## Checks

```sh
bun run lint
bun run typecheck
bun test tests
bun run build
```

The build exports static files to `out/`. Run `bun run start` to serve the export. With a local server running, check both workshop layouts in Chromium. Set the URL to the port your server reports.

```sh
bunx playwright install chromium
PREVIEW_URL=http://localhost:3000 bun run test:workshop
```

The browser test checks small scrolls, returning to the index, opening another sketch, project links, keyboard dismissal and resizing. It runs with reduced motion on the phone layout.

## Icons and share image

The open sketchbook in `src/app/icon.svg` is the source for the browser and home-screen icons. After editing it, run `bun run bake:icons` with Google Chrome installed. The exported icons are checked in, so the production build does not need Chrome.

Open Graph, X and the profile schema share `public/og.jpg` (1200 × 630). Update its alternative text in `src/content/site.ts` if the scene changes.

## Updating the CV

Edit `src/content/cv-text.ts`, then run `bun run bake:cv` with Google Chrome installed. This writes `public/cv/Mohammad-AlOulabi-CV.pdf`. Review it before publishing. The same content is included in `/llms-full.txt`.

## Hosting and rights

`vercel.json` keeps the domain redirects. Vercel builds include Web Analytics and Speed Insights. See [LICENSE](LICENSE) for the code and [NOTICE.md](NOTICE.md) for artwork, personal content, typefaces and third-party work.
