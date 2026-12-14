import type { WorkshopPanel } from "@/bridges/workshop";
import { BracketSketch, RouteSketch } from "@/components/illustration";
import { sketches } from "@/content/sketches";
import { matchup } from "@/lib/tournament";

function ProjectIndex() {
  return (
    <>
      <section id="library" hidden aria-label="Inside my sketchbook">
        <span className="sr">
          The journey you planned in Drawsmith is on the left page. I built it so I could move one
          line without redrawing everything.
        </span>
        <button type="button" id="inkOrchard">
          Add orchard
        </button>
        <a href="#drawsmith" id="inkProject">
          Read about Drawsmith
        </a>
        <section id="contents" aria-label="Selected projects">
          {sketches.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-controls="foldout">
              {label}
            </a>
          ))}
        </section>
      </section>
      <span id="unfold" hidden>
        Open a sketch
      </span>
    </>
  );
}

export function Workshop({ panel }: { panel: WorkshopPanel | null }) {
  const sketch = panel && sketches[panel.index];
  const next = panel && sketches[panel.index + 1];
  const teams = panel && sketch?.id === "react-brackets" ? matchup(panel.winners) : [];
  return (
    <>
      <ProjectIndex />
      <section
        id="foldout"
        aria-label="The pop-up workshop"
        hidden={!panel}
        data-scene={sketch?.id}
      >
        <div id="leaves">
          <div id="folioCopy">
            <h2 id="playTitle" tabIndex={-1}>
              {sketch?.label}
            </h2>
            <p id="choice">{sketch?.note}</p>
          </div>
          <div id="folioAction">
            {panel && sketch?.id === "drawsmith" && <RouteSketch orchard={panel.orchard} />}
            {panel && sketch?.id === "react-brackets" && <BracketSketch winners={panel.winners} />}
            <p id="answer" role="status">
              {panel?.prompt}
            </p>
            <div>
              <button
                type="button"
                id="tryOne"
                data-team={teams[0]}
                aria-disabled={panel?.busy}
                onClick={() => panel?.choose(0)}
              >
                {panel?.actions[0]}
              </button>
              <button
                type="button"
                id="tryTwo"
                data-team={teams[1]}
                hidden={!panel?.actions[1]}
                onClick={() => panel?.choose(1)}
              >
                {panel?.actions[1]}
              </button>
            </div>
          </div>
        </div>
        <div id="paperNav">
          <button type="button" id="allPaper" onClick={panel?.close}>
            ← Workshop
          </button>
          <a
            id="caseStory"
            href={sketch ? `#${sketch.id}` : "#work"}
            onClick={(event) => {
              if (panel && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey)
                requestAnimationFrame(panel.read);
            }}
          >
            Full story ↓
          </a>
          <button type="button" id="nextPaper" onClick={panel?.next}>
            {next ? `${next.label} →` : "One last look ↑"}
          </button>
        </div>
      </section>
    </>
  );
}
