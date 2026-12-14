// Render the same SVG used by modern browsers. Run with Google Chrome installed.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const svg = readFileSync(new URL("src/app/icon.svg", root), "utf8");
const save = (name: string, data: Buffer) => writeFileSync(new URL(name, root), data);

// An ICO has a 6-byte header and one 16-byte directory entry per embedded PNG.
function favicon(images: Buffer[]) {
  const directory = Buffer.alloc(6 + 16 * images.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;
  for (const [i, png] of images.entries()) {
    const entry = 6 + 16 * i;
    directory[entry] = png.readUInt32BE(16);
    directory[entry + 1] = png.readUInt32BE(20);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  }
  return Buffer.concat([directory, ...images]);
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  async function render(size: number, shape: "rounded" | "square" | "maskable" = "rounded") {
    const png = await page.evaluate(
      async ({ svg, size, shape }) => {
        const drawing = new DOMParser().parseFromString(svg, "image/svg+xml");
        drawing.documentElement.setAttribute("width", String(size));
        drawing.documentElement.setAttribute("height", String(size));
        if (shape !== "rounded") drawing.querySelector("rect")?.removeAttribute("rx");
        // Keep the book inside the central circle when a launcher crops the corners.
        if (shape === "maskable")
          drawing.getElementById("book")?.setAttribute("transform", "translate(6.4 6.4) scale(.8)");
        const image = new Image();
        image.src = `data:image/svg+xml,${encodeURIComponent(drawing.documentElement.outerHTML)}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const context = canvas.getContext("2d", { alpha: shape === "rounded" });
        if (!context) throw new Error("Missing canvas context");
        context.drawImage(image, 0, 0);
        return canvas.toDataURL().split(",")[1];
      },
      { svg, size, shape },
    );
    return Buffer.from(png, "base64");
  }

  const tabs = [];
  for (const size of [16, 32, 48]) tabs.push(await render(size));
  save("src/app/favicon.ico", favicon(tabs));
  save("src/app/apple-icon.png", await render(180, "square"));
  save("public/icon-192.png", await render(192));
  save("public/icon-512.png", await render(512));
  save("public/icon-maskable-512.png", await render(512, "maskable"));
} finally {
  await browser.close();
}
