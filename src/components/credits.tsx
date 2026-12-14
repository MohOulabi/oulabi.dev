import { ExternalLink } from "@/components/case-study";
import { career, finePrint, projects, skills, work } from "@/content/site";
import { sketches } from "@/content/sketches";

const other = projects.filter((p) => !sketches.some((entry) => entry.id === p.slug));
const qualifications = [
  ...skills,
  {
    area: "Certifications",
    items: finePrint.certifications.map((c) => [c.name, c.by, c.year].join(", ")).join(". "),
  },
  { area: "Education", items: finePrint.education },
  { area: "Teaching", items: finePrint.speaking },
  { area: "Languages", items: finePrint.languages },
];

export function Credits() {
  return (
    <>
      <details id="other">
        <summary>More work</summary>
        <div className="others" id="work-more">
          {other.map(({ slug, name, url }) => (
            <span key={slug} id={`work-${slug}`}>
              <ExternalLink url={url}>{name}</ExternalLink>
            </span>
          ))}
          {work.more.map(({ label, url }) => (
            <ExternalLink key={url} url={url}>
              {label}
            </ExternalLink>
          ))}
        </div>
      </details>
      <details id="experience">
        <summary id="exp-h">Experience</summary>
        {career.roles.map(({ start, end, title, company, line }) => (
          <div className="row" key={company}>
            <span>{start === end ? start : `${start} – ${end}`}</span>
            <div>
              <h4>{company}</h4>
              <strong>{title}</strong>
              <p>{line}</p>
            </div>
          </div>
        ))}
      </details>
      <details id="skills">
        <summary id="skills-h">Skills &amp; credentials</summary>
        {qualifications.map(({ area, items }) => (
          <div key={area} className="row">
            <b>{area}</b>
            <span>{items}</span>
          </div>
        ))}
      </details>
    </>
  );
}
