import { cv, site } from "@/content/site";
export function Contact() {
  return (
    <section id="contact">
      <em id="contact-h">What are you trying to build?</em>
      <a className="email" href={`mailto:${site.email}`}>
        {site.email}{" "}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20 19 5M4 5h15v15" />
        </svg>
      </a>
      <div className="social">
        <span lang="ar" dir="rtl">
          {site.nameAr}
        </span>
        <a href={site.github}>GitHub</a>
        <a href={site.linkedin}>LinkedIn</a>
        <a download href={cv.pdf}>
          CV{" "}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2v19M3 12l9 9 9-9" />
          </svg>
        </a>
        <a href="#top">Back to the mill ↑</a>
      </div>
    </section>
  );
}
