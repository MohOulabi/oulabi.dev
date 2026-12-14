import Image from "next/image";
import { cv, site } from "@/content/site";

export function Reading() {
  return (
    <section id="reading">
      <h1>
        {site.name}
        <small>Tech manager &amp; developer in Riyadh</small>
      </h1>
      <div className="links">
        <a href="#work">Work</a>
        <a download href={cv.pdf}>
          CV ↓
        </a>
        <a href="#contact">Contact</a>
      </div>
      <Image
        src="/art/meadow.webp"
        width="1671"
        height="941"
        loading="lazy"
        alt="A long paved road curves around a meadow between a mill and the market."
      />
      <h2>The path I didn’t draw</h2>
      <p>
        Imagine drawing a road to market, then watching someone with a basket of flour walk straight
        across the grass. I’d keep the road for carts and open a gap in the wall for her.
      </p>
    </section>
  );
}
