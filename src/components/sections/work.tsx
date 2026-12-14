import { CaseStudy } from "@/components/case-study";
import { Credits } from "@/components/credits";
import { sketches } from "@/content/sketches";

export function Work() {
  return (
    <section tabIndex={-1} id="work" aria-label="Selected work">
      <div className="intro" id="record">
        <svg className="wheat" viewBox="0 0 170 79" aria-hidden="true" fill="currentColor">
          <defs>
            <g id="grain">
              <path d="M81 69Q59 51 22 22Q61 50 83 69ZM23 23Q12 23 6 10Q19 12 23 23ZM28 27Q19 33 10 24Q17 21 28 27ZM31 28Q21 25 24 11Q32 19 31 28ZM40 36Q30 42 20 33Q29 30 40 36ZM42 36Q32 33 35 18Q44 28 42 36ZM52 45Q40 51 31 42Q43 38 52 45ZM54 45Q44 42 46 27Q55 36 54 45ZM63 54Q52 60 42 51Q53 48 63 54ZM66 55Q56 51 58 37Q66 46 66 55Z" />
            </g>
          </defs>
          <use href="#grain" />
          <use href="#grain" transform="translate(170 0) scale(-1 1)" />
          <path d="M85 13Q76 29 85 48Q94 29 85 13M85 61Q82 54 70 47Q73 59 85 61Q97 59 100 47Q88 54 85 61Z" />
        </svg>
        <h2 id="work-h">
          I’ll open something I built just to play with it.{" "}
          <i>That’s usually how I find what I missed.</i>
        </h2>
        <p id="rec-open-h">
          I’m Mohammad, a tech manager and developer in Riyadh. When we’re figuring out what to
          build, I like to draw it twice. Once for the person using it. Once for the team building
          it. Then I look for the places where the two drawings disagree.
        </p>
      </div>
      <div className="entries">
        {sketches.map((sketch) => (
          <CaseStudy key={sketch.id} sketch={sketch} />
        ))}
        <Credits />
      </div>
    </section>
  );
}
