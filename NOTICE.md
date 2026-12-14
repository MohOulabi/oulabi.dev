# Notice

This repository holds two kinds of things: the code of the site, which you may reuse, and Mohammad AlOulabi's
personal content, which you may not.

## Covered by the MIT license

The [MIT license](LICENSE) covers the source code and the configuration: everything under `src/` except
`src/content/` and the files listed below, everything under `scripts/`, and the project's config files.

## Not covered: all rights reserved

Copyright (c) 2026 Mohammad AlOulabi. All rights reserved. None of the following is licensed under MIT or any other
license:

- `src/content/**`: the site's copy in English and Arabic, the CV text, the text of `/llms.txt` and
  `/llms-full.txt`, and the facts in the structured data.
- `public/cv/*`: the CV.
- `public/og.jpg`: the social card.
- `public/me.webp`: his portrait.
- The icons: `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `src/app/icon.svg`,
  `src/app/favicon.ico` and `src/app/apple-icon.png`.
- `public/art/*` contains the illustrations and textures for the watermill and workshop.
- His name and likeness.

## Third-party work shown as portfolio

`public/work/*` are screenshots of third-party websites he worked on, shown as examples of his work. The names, marks
and designs in them belong to their owners. `public/work/drawsmith.webp` and `public/work/react-brackets.webp` show his own open-source projects,
[Drawsmith](https://drawsmith.dev/) and [react-brackets](https://react-brackets.oulabi.dev/), and are all rights
reserved like the rest of his content.

## Fonts and dependencies

Inter and Source Serif 4 are distributed under the SIL Open Font License 1.1. See the [Inter license](public/fonts/inter-LICENSE.txt) and [Source Serif 4 license](public/fonts/source-serif-4-LICENSE.txt). Each package installed by Bun retains its own license.

## If you fork it

Replace the personal content, artwork, project screenshots, portrait, CV, social image and icons before publishing.
Remove the redirects in `vercel.json`, which send Mohammad's other domains to oulabi.dev.
