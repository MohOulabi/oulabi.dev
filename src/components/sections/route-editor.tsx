export function RouteEditor() {
  return (
    <div id="chapter">
      <p id="turnLine">
        I still come back
        <br />
        just to <i>watch it turn.</i>
      </p>
      <div id="question">
        <p>My drawing stopped at the mill door.</p>
        How does the flour get to <i>market?</i>
        <svg viewBox="0 0 134 16" fill="none" aria-hidden="true">
          <path
            pathLength="1"
            d="M3 10 Q47 1 127 5 Q62 5 20 12"
            strokeWidth="1.65"
            stroke="currentColor"
          />
        </svg>
      </div>
      <svg id="routes" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none">
        <defs>
          <linearGradient id="lacquer" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#0d1529" />
            <stop offset=".24" stopColor="#245c83" />
            <stop offset=".36" stopColor="#5787a2" />
            <stop offset=".4" stopColor="#214668" />
            <stop offset=".72" stopColor="#163049" />
            <stop offset="1" stopColor="#091b29" />
          </linearGradient>
          <linearGradient id="gold">
            <stop stopColor="#825022" />
            <stop offset=".35" stopColor="#fff2ac" />
            <stop offset=".72" stopColor="#d39744" />
            <stop offset="1" stopColor="#88531f" />
          </linearGradient>
          <g id="seal">
            <circle r="7" fill="#fffcdf" stroke="#102f48" strokeWidth="1.4" />
            <circle r="3.4" fill="#132f4d" />
          </g>
          <g id="apple">
            <path d="M0-3Q1-9 6-8Q6-3 0-3" fill="#6b7350" />
            <path
              fill="#af6652"
              stroke="#5d483d"
              strokeWidth=".55"
              d="M0-3C8-7 7 4 3 6Q1 7 0 6Q-5 8-6 0Q-6-6 0-3"
            />
            <circle cx="-2" cy="-1" r="1.05" fill="#ffdfac" />
          </g>
        </defs>

        <g id="cartInk">
          <path className="nib" id="casting" />
          <path className="nib" id="long" />
        </g>
        <path id="pacing" className="nib" />
        <g id="newInk">
          <path id="under" className="nib" />
          <path id="trail" className="nib" />
          <path id="tread" className="nib" />
          <path id="gesture" className="nib" stroke="#bd2a18" />
        </g>
        <g id="origin">
          <use href="#seal" />
          <text x="-14" y="5" textAnchor="end">
            Mill
          </text>
        </g>
        <g id="destination">
          <use href="#seal" />
          <text x="14" y="5">
            Market
          </text>
        </g>
        <g id="stop">
          <circle r="11" fill="#fff9e4" stroke="#bd2c16" strokeWidth="1.5" />
          <use href="#apple" />
          <text x="-17" y="4" textAnchor="end">
            Orchard
          </text>
        </g>
        <g id="harvest">
          <use href="#apple" />
          <use href="#apple" />
          <use href="#apple" />
        </g>
        <g id="tip">
          <circle r="6.1" fill="#122c46" stroke="#fff2c9" strokeWidth="2" />
          <g transform="rotate(38)" strokeLinejoin="round">
            <path
              fill="url(#lacquer)"
              stroke="#09182c"
              strokeWidth=".9"
              d="M0 0L-7-23V-115Q-6-120 0-120Q6-120 7-115V-23Z"
            />
            <path fill="#e3af75" d="M0-1L-7-23L-4-27L0-22L4-27L7-23Z" />
            <path fill="#ffdc9d" d="M0-1L-4-27L0-22Z" />
            <path fill="#644023" d="M0-1L4-27L7-23Z" />
            <path fill="#172236" d="M0 0L-2.6-8L2.6-8Z" />
            <path
              fill="url(#gold)"
              d="M-7-112H7V-106H-7Z M-7-103H7V-101H-7Z M-7-37H7V-35H-7Z M-7-33H7V-32H-7Z"
            />
            <path stroke="#f9d381" strokeWidth="1.15" d="M0-42V-61L-2-65L0-69L2-65L0-61M0-69V-96" />
          </g>
        </g>
      </svg>
      <div id="sketchpad" aria-hidden="true"></div>
      <div className="caption" id="roadLine">
        I drew a road <br />
        to the <i>market.</i>
      </div>
      <div className="caption" id="footLine">
        She went <br />
        <i>this way.</i>
      </div>
      <div className="caption" id="bothLine">
        I’d keep <i>both.</i>
        <p>
          The carts still need the road.
          <br />
          She just needs a gap in the wall.
        </p>
      </div>
      <button
        type="button"
        id="grip"
        aria-label="Move the footpath. Drag or use the arrow keys. Press Enter to replay."
      >
        <span></span>
      </button>
      <aside id="tools" aria-label="Edit the route">
        <em id="result">Drag the red point.</em>
        <span id="comparison"></span>
        <div className="actions">
          <button type="button" id="pen" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 16L17 3Q18 2 19 3L21 5Q22 6 21 7L8 20L2 22Z M4 16L8 20M15 5L19 9" />
            </svg>
            <span id="penLabel">Draw a path</span>
          </button>
          <button type="button" id="orchard" aria-pressed="false">
            Add orchard
          </button>
        </div>
        <div className="history">
          <button type="button" id="replay">
            Walk again
          </button>
          <button type="button" id="undo" disabled>
            Undo
          </button>
          <button type="button" id="redo" disabled>
            Redo
          </button>
          <button type="button" id="reset" disabled>
            Reset
          </button>
        </div>
        <a href="#drawsmith">
          Made with Drawsmith{" "}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2v19M3 12l9 9 9-9" />
          </svg>
        </a>
        <span className="sr" id="notice" role="status"></span>
      </aside>
    </div>
  );
}
