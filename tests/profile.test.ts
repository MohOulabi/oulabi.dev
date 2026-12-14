import { expect, test } from "bun:test";
import { cvText } from "@/content/cv-text";
import { llmsFullTxt, llmsTxt } from "@/content/llms";
import { abs, jsonLdScript } from "@/content/seo";
import { cv, projects, seo } from "@/content/site";
import { sketches } from "@/content/sketches";

test("the profile, its image and the CV point to the same person", () => {
  const script = jsonLdScript();
  expect(script).not.toContain("<");
  const graph: Record<string, unknown>[] = JSON.parse(script)["@graph"];
  const person = graph.find((node) => node["@type"] === "Person");
  expect(person?.["@id"]).toBe(abs("/#person"));
  const identity = { "@id": person?.["@id"] };
  expect(graph).toContainEqual(
    expect.objectContaining({
      "@type": "ProfilePage",
      mainEntity: identity,
      image: abs(seo.ogImage.url),
    }),
  );
  expect(graph).toContainEqual(
    expect.objectContaining({ "@type": "DigitalDocument", author: identity, url: abs(cv.pdf) }),
  );
});

test("both text profiles include every sketch and the full profile includes the CV", () => {
  const summary = llmsTxt();
  const full = llmsFullTxt();
  expect(full.startsWith(summary)).toBeTrue();
  expect(summary).toContain(abs(cv.pdf));
  expect(full).toContain(cvText.summary);
  for (const sketch of sketches) expect(summary).toContain(abs(`/#${sketch.id}`));
  for (const project of projects) expect(full).toContain(project.url);
  expect(full).not.toContain("undefined");
});
