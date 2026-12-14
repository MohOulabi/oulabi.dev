import { cvText } from "./cv-text";
import { abs } from "./seo";
import { career, cv, projects, proof, seo, site } from "./site";
import { sketches } from "./sketches";

const list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");

export function llmsTxt() {
  return `${[
    `# ${site.name} (${site.nameAr})`,
    seo.about,
    "## Selected work",
    list(sketches.map((s) => `[${s.label}](${abs(`/#${s.id}`)}) — ${s.role}. ${s.description}`)),
    "## Links",
    list(
      [
        ["Portfolio", abs()],
        ["CV", abs(cv.pdf)],
        ["Detailed profile", abs("/llms-full.txt")],
        ["GitHub", site.github],
        ["LinkedIn", site.linkedin],
        ["Email", `mailto:${site.email}`],
      ].map(([name, url]) => `[${name}](${url})`),
    ),
  ].join("\n\n")}\n`;
}

export function llmsFullTxt() {
  const cvRoles = cvText.experience
    .map(
      (r) =>
        `### ${r.title}, ${r.company}${r.place ? `, ${r.place}` : ""}\n\n${r.when}${r.points.length ? `\n\n${list(r.points)}` : ""}`,
    )
    .join("\n\n");
  return `${llmsTxt()}
## Roles

${list(career.roles.map((r) => `${r.company} (${r.start} – ${r.end}), ${r.title}. ${r.line}`))}

## Project links

${list(projects.map((p) => `[${p.name}](${p.url}) — ${proof.role[p.slug]}. ${p.line}${p.source ? ` [Source](${p.source})` : ""}`))}

## The CV, word for word

${cvText.headline}

${cvText.reach}

### Summary

${cvText.summary}

### Core skills

${list(cvText.skills.map((s) => `**${s.area}:** ${s.items}`))}

${cvRoles}

### Selected projects

${list(cvText.selectedProjects)}

### Certifications

${list(cvText.certifications)}

### Education

${cvText.education}

### Open source and speaking

${list(cvText.openSourceAndSpeaking)}

### Languages

${cvText.languages}
`;
}
