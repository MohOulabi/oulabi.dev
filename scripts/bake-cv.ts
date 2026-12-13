// Prints the public CV (public/cv/Mohammad-AlOulabi-CV.pdf) from src/content/cv-text.ts, so the PDF and the text the
// site serves at /llms-full.txt are the same words.
// usage: bun scripts/bake-cv.ts [--out public/cv/Mohammad-AlOulabi-CV.pdf]
// Uses the installed Google Chrome (no browser download).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { cvText } from "../src/content/cv-text";

const root = fileURLToPath(new URL("..", import.meta.url));
const outArg = process.argv.indexOf("--out");
const out = join(
  root,
  outArg > 0 ? process.argv[outArg + 1] : "public/cv/Mohammad-AlOulabi-CV.pdf",
);

const font = (pkg: string, file: string) =>
  `data:font/woff2;base64,${readFileSync(join(root, "node_modules/@fontsource", pkg, "files", file)).toString("base64")}`;
const face = (family: string, weight: number, style: string, src: string) =>
  `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};src:url(${src}) format("woff2")}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** "Label: rest" as a bold label and the rest. */
const labelled = (s: string) => {
  const i = s.indexOf(": ");
  return i < 0 ? esc(s) : `<strong>${esc(s.slice(0, i + 1))}</strong> ${esc(s.slice(i + 2))}`;
};
/** A hyphenated address stays on one line. */
const whole = (s: string) => s.replace(/\S+-\S+\.\S+/g, (m) => `<span class="whole">${m}</span>`);
const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const section = (title: string, body: string, cls = "") =>
  `<section class="${cls}"><h2>${esc(title)}</h2>${body}</section>`;

/** The reach line, with the LinkedIn address as a link. */
const reach = cvText.reach
  .split(" · ")
  .map((part) =>
    part.startsWith("linkedin.com") ? `<a href="https://www.${part}/">${esc(part)}</a>` : esc(part),
  )
  .join(" · ");

const roles = cvText.experience
  .map(
    (r) => `<div class="role">
<h3>${esc([r.title, [r.company, r.place].filter(Boolean).join(", ")].join(" — "))}</h3>
<p class="when">${esc(r.when)}</p>
${r.points.length ? list(r.points.map(esc)) : ""}
</div>`,
  )
  .join("");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(cvText.heading)}</title>
<style>
${face("Source Serif 4", 400, "normal", font("source-serif-4", "source-serif-4-latin-400-normal.woff2"))}
${face("Inter", 400, "normal", font("inter", "inter-latin-400-normal.woff2"))}
${face("Inter", 400, "italic", font("inter", "inter-latin-400-italic.woff2"))}
${face("Inter", 600, "normal", font("inter", "inter-latin-600-normal.woff2"))}
*{box-sizing:border-box}
html{font:11pt/1.6 Inter,sans-serif;color:#1c1c1c;-webkit-print-color-adjust:exact}
body{margin:0}
h1,h2,h3{font-family:"Source Serif 4",serif;font-weight:400;margin:0}
h1{font-size:27pt;line-height:1.2;margin-top:6pt}
.headline{font-size:12.4pt;font-weight:600;margin:12pt 0 0}
.reach{margin:10pt 0 0}
a{color:#1a56db}
h2{font-size:18.5pt;line-height:1.25;margin-bottom:5pt;break-after:avoid}
section{margin-top:24pt}
section.keep{break-inside:avoid}
section.page{break-before:page;margin-top:0}
p{margin:0}
ul{margin:0;padding-left:15pt}
li{margin-top:4pt}
li:first-child{margin-top:2pt}
strong{font-weight:600}
.whole{white-space:nowrap}
.role{margin-top:17pt;break-inside:avoid}
.role:first-of-type{margin-top:4pt}
h3{font-size:13pt;line-height:1.35}
.when{font-style:italic;margin:5pt 0 2pt}
</style>
</head>
<body>
<h1>${esc(cvText.heading.split(" – ")[0])}</h1>
<p class="headline">${esc(cvText.headline)}</p>
<p class="reach">${reach}</p>
${section("Summary", `<p>${esc(cvText.summary)}</p>`, "keep")}
${section("Core Skills", list(cvText.skills.map((s) => labelled(`${s.area}: ${s.items}`))), "keep")}
${section("Experience", roles, "page")}
${section("Selected Projects", list(cvText.selectedProjects.map((p) => whole(labelled(p)))), "keep")}
${section("Certifications", list(cvText.certifications.map(esc)), "keep")}
${section("Education", `<p>${esc(cvText.education)}</p>`, "keep")}
${section("Open Source & Speaking", list(cvText.openSourceAndSpeaking.map(esc)), "keep")}
${section("Languages", `<p>${esc(cvText.languages)}</p>`, "keep")}
</body>
</html>`;

const note = "font:6.5pt Helvetica,Arial,sans-serif;color:#666;width:100%;padding:0 0.6in";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: out,
  format: "Letter",
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: `<div style="${note}"><span class="title"></span></div>`,
  footerTemplate: `<div style="${note};text-align:right">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`,
  margin: { top: "0.62in", bottom: "0.62in", left: "0.75in", right: "0.75in" },
});
await browser.close();
console.log(out);
