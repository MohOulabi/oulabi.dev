import { cv, site } from "@/content/site";
export function Chrome() {
  return (
    <>
      <p className="sr">
        The mill wheel comes apart in my sketchbook. A worker carrying flour takes a shortcut across
        the meadow. I redraw the plan to make room for her path alongside the cart road. Drag the
        red point or use the arrow keys to reroute the walk. Draw a path with a finger or mouse, or
        add the orchard as a stop to collect apples. Turn the page for four projects in my workshop.
      </p>
      <header>
        <h1>
          <a href="#top">{site.name}</a>
          <small>Tech manager &amp; developer in Riyadh</small>
        </h1>
        <div className="quick">
          <a href="#work">Work</a>
          <a download href={cv.pdf}>
            CV{" "}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2v19M3 12l9 9 9-9" />
            </svg>
          </a>
          <a href="#contact">Contact</a>
        </div>
        <div>
          <button
            id="sound"
            type="button"
            aria-label="Sound"
            aria-pressed="false"
            title="Turn on sound"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4" />
              <path d="m3 3 18 18" />
            </svg>
            <span>Sound</span>
            <svg className="soundTip" viewBox="0 0 94 59" aria-hidden="true" focusable="false">
              <path
                pathLength="1"
                className="sweep"
                d="M88 38C75 53 54 55 46 44C38.2 33.3 47.7 22.8 56.2 26.5C67.5 31.9 53.4 48.6 35.2 40.4Q17.5 33.5 8.4 6.1"
              />
              <path
                pathLength="1"
                className="echo"
                d="M86 42C72 54.9 51 54.4 44.3 42.3M54 40Q43.9 46.6 29.1 37.2Q17 29 9.1 10"
              />
              <path
                pathLength="1"
                className="point"
                d="M5.2 22.4Q6 12.2 7.9 4.2Q15.2 8.7 23 14.5M6.4 18.2L8 6.9L16.8 10.8"
              />
            </svg>
          </button>
          <button type="button" id="pause" aria-label="Pause motion">
            <svg viewBox="0 0 24 24">
              <path d="M8 5v14M16 5v14" strokeWidth="3" />
            </svg>
            <svg viewBox="0 0 24 24">
              <path d="M6 3L20 12 6 21Z" />
            </svg>
          </button>
          <button type="button" id="clean" aria-label="Hide controls. Click anywhere to restore.">
            <svg viewBox="0 0 24 24">
              <path d="M9 4H4v5m0 6v5h5m6 0h5v-5m0-6V4h-5" />
            </svg>
          </button>
        </div>
      </header>
      <footer>
        <nav aria-label="Chapters">
          <button type="button">Valley</button>
          <button type="button">Wheel</button>
          <button type="button">Sketch</button>
          <button type="button">Road</button>
          <button type="button">Path</button>
          <button type="button">Book</button>
          <button type="button">Workshop</button>
        </nav>
        <button type="button" id="step" aria-label="Scroll to explore">
          <span>Scroll to explore</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2v19M3 12l9 9 9-9" />
          </svg>
        </button>
      </footer>
    </>
  );
}
