import { projects } from "@/content/site";
import type { sketches } from "@/content/sketches";

type Sketch = (typeof sketches)[number];

export function ExternalLink({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a href={url}>
      {children}{" "}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20 19 5M4 5h15v15" />
      </svg>
    </a>
  );
}

export function CaseStudy({ sketch }: { sketch: Sketch }) {
  const { id, role, question, description, detail, label } = sketch;
  const project = projects.find(({ slug }) => slug === id);
  if (!project) throw new Error(`Missing project for ${id}`);
  const interactive = id === "drawsmith";
  return (
    <article id={id}>
      <div className="label" id={`work-${id}`}>
        <span>{role}</span>
        <h3>{label}</h3>
      </div>
      <div className="storyCopy">
        <h4>{question}</h4>
        <p>{description}</p>
        <p className={interactive ? "interactive" : undefined}>{detail}</p>
        <div className="links">
          {interactive && (
            <button type="button" className="try">
              Edit the map ↑
            </button>
          )}
          <ExternalLink url={project.url}>{project.domain}</ExternalLink>
          {project.source && <ExternalLink url={project.source}>Source</ExternalLink>}
        </div>
      </div>
    </article>
  );
}
