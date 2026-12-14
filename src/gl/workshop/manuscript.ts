// Paper coordinates are in thousandths of a leaf. The route and the diagram
// both read the Drawsmith document. No saved picture of a user's map is used.
import * as T from "three";
import { sketches as projects } from "@/content/sketches";
import type { Plan, Textures } from "@/gl/types";
import { end, start, tree } from "@/lib/itinerary";

export const scale = 0.00192;
const blue = "#123349",
  brown = "#873c29",
  red = "#b4291f";
export const mark = (t: number) => ({
  x: 1141 + t * 581,
  y: 375 - 9 * Math.sin(t * Math.PI) + 3 * Math.cos(3 * t),
});
function plate(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(w / 2000, h / 1000);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, ctx };
}
function writer(c: CanvasRenderingContext2D) {
  function type(
    words: string,
    x: number,
    y: number,
    size: number,
    style = "",
    color: string = blue,
    limit = 790,
  ) {
    c.font = style === "note" ? `${size}px Note` : `${style} ${size}px Field`;
    c.fillStyle = color;
    c.textAlign = "center";
    c.fillText(words, x, y, limit);
  }
  function stroke(path: string, width: number, color: string = blue, dash: number[] = []) {
    c.lineCap = "round";
    c.strokeStyle = color;
    c.lineWidth = width;
    c.setLineDash(dash);
    c.stroke(new Path2D(path));
    c.setLineDash([]);
  }
  function circle(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  }
  return { type, stroke, circle };
}
export function manuscript(tex: Textures, model: Plan) {
  const notes = plate(3000, 1500),
    work = plate(3000, 1500),
    trail = plate(2000, 1000);
  let old = "";
  document.fonts.ready.then(() => {
    old = "";
    index();
  });
  function index() {
    const c = work.ctx;
    c.clearRect(0, 0, 2000, 1000);
    const { type, stroke } = writer(c);
    projects.forEach(({ image, label, line }, i) => {
      const x = i < 2 ? 138 : 1074;
      const y = i % 2 === 0 ? 184 : 534;
      const img = tex.Landmarks.image;
      c.drawImage(
        img,
        (image % 2) * 887 + 6,
        Math.floor(image / 2) * 443 + 5,
        874,
        430,
        x - 5,
        y + 31,
        356,
        221,
      );
      c.save();
      c.translate(0, y + 137);
      c.scale(1, 1.17);
      type(label, x + 567, 0, 68, "italic", blue, 374);
      c.restore();
      c.save();
      c.translate(0, y + 220);
      c.scale(1, 1.2);
      type(line, x + 567, 0, 34, "note", brown, 362);
      c.restore();
      stroke(`M${x + 532} ${y + 257}h72m-17 -12 l17 12 -17 12`, 3, brown);
      if (i % 2 === 0) stroke(`M${x + 41} 493 h686`, 1.4, "#a66c47");
    });
    work.texture.needsUpdate = true;
  }
  index();
  function update() {
    const line = model.route();
    if (line.path === old) return;
    old = line.path;
    const via = model.via(),
      c = notes.ctx;
    c.clearRect(0, 0, 2000, 1000);
    const { type, stroke, circle } = writer(c);
    // Left page, the journey a person takes.
    type("I drew a road.", 530, 194, 68, "italic", blue, 573);
    type("She showed me a shortcut.", 530, 815, 46, "italic", brown, 600);
    // Right page, the same journey as connected nodes.
    type(model.original() ? "This map runs on" : "You just used", 1435, 207, 53, "", blue, 630);
    type("Drawsmith", 1435, 345, 128, "italic", blue, 636);
    type("I built it so I could move one line", 1435, 667, 44, "", blue, 695);
    type("without redrawing everything.", 1435, 726, 44, "", blue, 674);
    const nodes = model.get().doc.nodes;
    const positions: Record<string, number> = { mill: 1147, market: 1720, orchard: 1433 };
    const y = 496;
    const path = via
      ? "M1147 496 Q1294 478 1433 496 T1720 496"
      : "M1147 496 C1284 505 1476 477 1720 496";
    stroke(path, 6, red);
    stroke("M1682 478 l29 18 -30 14", 4, red);
    stroke("M1147 494 C1210 367 1640 391 1720 494", 3, blue, [9, 12]);
    for (const node of nodes) {
      const x = positions[node.id];
      circle(x, y, 19, blue);
      circle(x, y, 13, "#fff8df");
      circle(x, y, 8, red);
      type(node.id === "mill" ? "Mill" : (node.label ?? node.id), x, 562, 39, "italic", blue, 210);
    }
    type(via ? "Skip orchard" : "Add orchard", 1435, 848, 40, "note", red);
    stroke("M1301 864 Q1436 868 1568 861", 2.2, red);
    notes.texture.needsUpdate = true;
    // Fresh vector ink at any screen density, sharing the curve samples
    // used to move the mill worker and compute the distances.
    const t = trail.ctx;
    t.clearRect(0, 0, 2000, 1000);
    t.save();
    t.scale(2000 / 1671, 1000 / 941);
    const pen = writer(t);
    pen.stroke(model.cart.path, 5, blue, [10, 14]);
    pen.stroke(line.path, 15, "#fff7e3");
    pen.stroke(line.path, 8.2, red);
    const stops = [
      { pt: start, name: "Mill", dir: -1 },
      { pt: end, name: "Market", dir: 1 },
    ];
    if (via) stops.push({ pt: tree, name: "Orchard", dir: -1 });
    for (const { pt, name, dir } of stops) {
      const { x, y } = pt;
      pen.circle(x, y, 18, blue);
      pen.circle(x, y, 13, "#fff7e3");
      pen.circle(x, y, 8, red);
      t.textAlign = dir === 1 ? "left" : "right";
      t.font = "italic 47px Field";
      t.strokeStyle = "#fff7e3";
      t.lineWidth = 11;
      t.lineJoin = "round";
      t.fillStyle = blue;
      t.strokeText(name, x + dir * 28, y + 13);
      t.fillText(name, x + dir * 28, y + 13);
    }
    t.restore();
    trail.texture.needsUpdate = true;
  }
  return { work: work.texture, notes: notes.texture, trail: trail.texture, update };
}
