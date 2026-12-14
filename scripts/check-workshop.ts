import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
import { sketches } from "../src/content/sketches";

const address = process.env.PREVIEW_URL ?? "http://127.0.0.1:3897";

async function checkToolbar(page: Page) {
  await page.goto(address);
  await page.waitForSelector("body[data-ready]");
  const result = await page.evaluate(async () => {
    const story = document.getElementById("story");
    const canvas = document.querySelector("canvas");
    if (!story || !canvas) throw new Error("Missing story canvas");
    // Playwright's mobile viewport has no sliding address bar. Vary just the visible
    // height, keeping the same screen, to exercise ResizeObserver while scrolling.
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const range = story.offsetHeight - canvas.clientHeight;
    const height = canvas.clientHeight;
    let clears = 0;
    const observer = new MutationObserver((changes) => {
      clears += changes.length;
    });
    observer.observe(canvas, { attributeFilter: ["width", "height"] });
    const heights = [];
    for (const inset of [62, 32, 0, 35, 62, 0]) {
      story.style.setProperty("--viewer-height", `${height - inset}px`);
      scrollTo(0, 120 - inset);
      await frame();
      await frame();
      heights.push(
        canvas.clientHeight === height - inset &&
          story.offsetHeight - canvas.clientHeight === range,
      );
    }
    observer.disconnect();
    return { clears, tracksToolbar: heights.every(Boolean) };
  });
  assert.deepEqual(result, { clears: 0, tracksToolbar: true });
}

async function openSketch(page: Page, index: number) {
  const sketch = sketches[index];
  await page.locator(`#contents a[href="#${sketch.id}"]`).click();
  await page.waitForFunction(
    (label) =>
      document.querySelector("#playTitle")?.textContent === label &&
      document.querySelector<HTMLElement>("#leaves")?.inert === false,
    sketch.label,
  );
}

async function check(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(12000);
  await page.goto(new URL("/?view=workshop", address).href);
  await openSketch(page, 0);
  const origin = await page.evaluate(() => scrollY);
  const reverse = async (distance: number) => {
    await page.mouse.wheel(0, -distance);
    await page.waitForFunction((from) => scrollY < from, origin);
    // Let inertia and the fold complete, including the case of a stuck partial sheet.
    await page.waitForTimeout(850);
  };
  await reverse(1);
  assert.ok(await page.locator("#foldout").isVisible());
  await reverse(99);
  assert.ok(await page.locator("#foldout").isVisible());
  await page.click("#tryOne");
  assert.match((await page.textContent("#answer")) ?? "", /Orchard/);
  await reverse(385);
  assert.ok(await page.locator("#foldout").isHidden());
  assert.equal(await page.locator("#contents a:visible").count(), 4);
  await openSketch(page, 3);
  for (const selector of ["#tryTwo", "#tryOne", "#tryTwo"]) await page.click(selector);
  assert.match((await page.textContent("#answer")) ?? "", /Cedars/);
  await page.keyboard.press("Escape");
  for (const [i, sketch] of sketches.entries()) {
    await openSketch(page, i);
    await page.click("#caseStory");
    await page.waitForURL((url) => url.hash === `#${sketch.id}`);
    await page.evaluate((scroll) => window.scrollTo(0, scroll), origin);
    await page.waitForSelector("#contents a");
  }
  const viewport = page.viewportSize();
  assert.ok(viewport);
  await page.setViewportSize({ width: viewport.height, height: viewport.width });
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas");
    return canvas?.clientWidth === innerWidth && canvas.clientHeight === innerHeight;
  });
  assert.deepEqual(errors, []);
}

const browser = await chromium.launch({
  args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
});
try {
  for (const viewport of [
    { width: 1250, height: 740 },
    { width: 390, height: 844 },
  ]) {
    const mobile = viewport.width < 600;
    const page = await browser.newPage({
      viewport,
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    if (mobile) await checkToolbar(page);
    await check(page);
    await page.close();
    console.log(`Workshop interactions passed at ${viewport.width}×${viewport.height}`);
  }
} finally {
  await browser.close();
}
