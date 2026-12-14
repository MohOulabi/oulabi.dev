export function Opening() {
  return (
    <>
      <div id="loading" aria-hidden="true">
        <svg viewBox="0 0 170 79">
          <use href="#grain" />
          <use href="#grain" transform="translate(170 0) scale(-1 1)" />
          <path d="M85 13Q76 29 85 48Q94 29 85 13M85 61Q82 54 70 47Q73 59 85 61Q97 59 100 47Q88 54 85 61Z" />
        </svg>
        <i></i>
      </div>
      <div id="opening">
        <p id="nightLine">Sometimes I come back just to play.</p>
        <button
          type="button"
          id="begin"
          title="Begin the story"
          aria-label="The path I didn’t draw. Begin the story at the wheel."
        >
          The path I didn’t draw
        </button>
        <a href="#work" id="skipWork">
          Skip to work{" "}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2v19M3 12l9 9 9-9" />
          </svg>
        </a>
      </div>
    </>
  );
}
