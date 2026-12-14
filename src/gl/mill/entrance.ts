import * as T from "three";
import { box, consolidate, crop, cyl, group, m, obj, PI, plain } from "@/gl/mill/craft";
import type { Kit } from "@/gl/types";

// The painting is the elevation. Keep the original brushwork registered to
// the joints between individual stones, then build back from the arch.
const unit = 7.5 / 1536;
const X = (x: number) => 0.45 + x * unit;
const Y = (y: number) => 6.09 - y * unit;
const W = 0.094;
const stones = [
  [445, 1024, 382, 1024],
  [445, 967, 378, 965],
  [445, 902, 376, 901],
  [445, 834, 378, 831],
  [444, 760, 372, 757],
  [455, 714, 387, 690],
  [477, 661, 414, 630],
  [501, 622, 446, 581],
  [535, 582, 493, 532],
  [571, 555, 535, 495],
  [622, 525, 600, 462],
  [670, 503, 654, 441],
  [721, 491, 710, 420],
  [786, 486, 779, 405],
  [854, 490, 865, 406],
  [916, 500, 941, 414],
  [967, 517, 1004, 436],
  [1019, 546, 1069, 469],
  [1056, 573, 1112, 500],
  [1094, 609, 1162, 551],
  [1121, 648, 1195, 604],
  [1144, 716, 1229, 696],
  [1145, 766, 1244, 763],
  [1145, 844, 1229, 844],
  [1145, 914, 1229, 914],
  [1145, 985, 1229, 985],
  [1145, 1024, 1229, 1024],
];

// A quad can be folded in depth without breaking its texture coordinates.
function facet(parent: T.Object3D, material: T.Material, corners: number[][], uv: number[][]) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(corners.flat(), 3));
  geo.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      uv.flatMap(([x, y]) => [x / 1536, 1 - y / 1024]),
      2,
    ),
  );
  geo.setIndex([0, 1, 2, 2, 3, 0]);
  geo.computeVertexNormals();
  return obj(parent, geo, material);
}
function shell(room: T.Group, k: Kit) {
  const { tex } = k;
  const wall = plain(0xffffff, { map: tex.mill, side: T.DoubleSide });
  const stone = plain(0xb39e9a, { map: tex.mill, side: T.DoubleSide });
  const edge = plain(0xd0afb0, { map: tex.mill, side: T.DoubleSide });
  const masonry = m(0xfff5e8, { map: tex.materials });
  const side = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    obj(room, crop(new T.BoxGeometry(w, h, d), 0.014, 0.014, 0.456, 0.455), masonry, x, y, z);
  side(0.555, 3.59, -2.52, 0.21, 5, 5.2);
  side(7.845, 3.59, -2.52, 0.21, 5, 5.2);
  side(4.2, 5.01, -2.52, 7.18, 2.14, 5.2);
  const outline = [[0, 0], [0, 1024], ...stones, [1536, 1024], [1536, 0]];
  const front = new T.ShapeGeometry(
    new T.Shape(outline.map(([x, y]) => new T.Vector2(X(x), Y(y)))),
  );
  const v = front.attributes.position;
  for (let i = 0; i < v.count; i++)
    front.attributes.uv.setXY(i, (v.getX(i) - 0.45) / 7.5, (v.getY(i) - 1.09) / 5);
  obj(room, front, wall, 0, 0, W);
  // Each arch block has a face, two returns and a deep inner surface.
  for (let i = 1; i < stones.length; i++) {
    const [x, y, u, v] = stones[i - 1],
      [a, b, c, d] = stones[i];
    const z = 0.168 + 0.011 * Math.sin(i * 5.7) + (i === 14 ? 0.044 : 0);
    const pts = [
      [x, y],
      [a, b],
      [c, d],
      [u, v],
    ];
    const face = pts.map(([r, s]) => [X(r), Y(s), z]);
    facet(room, wall, face, pts);
    for (let j = 0; j < 4; j++) {
      const l = (j + 1) % 4,
        back = j === 0 ? -0.34 : 0.09;
      facet(
        room,
        j === 0 ? stone : edge,
        [face[j], face[l], [...face[l].slice(0, 2), back], [...face[j].slice(0, 2), back]],
        [
          [1210, 775],
          [1152, 776],
          [1149, 830],
          [1211, 831],
        ],
      );
    }
  }
  // Low relief on the stone sill, narrow window and hanging towel.
  for (const [x, y, r, b, z] of [
    [311, 269, 462, 295, 0.255],
    [388, 268, 449, 371, 0.282],
    [314, 139, 354, 162, 0.161],
    [414, 139, 457, 162, 0.165],
  ]) {
    const pts = [
      [x, y],
      [x, b],
      [r, b],
      [r, y],
    ];
    facet(
      room,
      wall,
      pts.map(([u, v]) => [X(u), Y(v), z]),
      pts,
    );
    for (const t of [x, r])
      facet(
        room,
        stone,
        [
          [X(t), Y(y), z],
          [X(t), Y(b), z],
          [X(t), Y(b), W],
          [X(t), Y(y), W],
        ],
        [
          [1210, 775],
          [1211, 831],
          [1149, 830],
          [1152, 776],
        ],
      );
  }
  // Curved, projected props keep the handles, blue glaze, painted wheat and stitching.
  const relief = (rows: number[][], depth: number, bow: number) => {
    for (let i = 1; i < rows.length; i++) {
      const point = ([y, x, r]: number[], t: number) => [
        x + (r - x) * t,
        y,
        depth + bow * Math.sqrt(Math.max(0, 4 * t * (1 - t))),
      ];
      for (let j = 0; j < 12; j++) {
        const pts = [
          point(rows[i - 1], j / 12),
          point(rows[i], j / 12),
          point(rows[i], (j + 1) / 12),
          point(rows[i - 1], (j + 1) / 12),
        ];
        facet(
          room,
          wall,
          pts.map(([x, y, z]) => [X(x), Y(y), z]),
          pts,
        );
      }
    }
  };
  relief(
    [
      [745, 138, 198],
      [757, 134, 197],
      [764, 145, 188],
      [784, 142, 194],
      [803, 122, 212],
      [833, 114, 220],
      [857, 119, 214],
      [891, 135, 198],
      [904, 134, 197],
    ],
    0.202,
    0.215,
  );
  relief(
    [
      [805, 231, 271],
      [814, 234, 267],
      [834, 234, 267],
      [855, 222, 284],
      [871, 219, 286],
      [900, 230, 274],
      [906, 229, 272],
    ],
    0.198,
    0.149,
  );
  relief(
    [
      [825, 369, 388],
      [835, 341, 409],
      [849, 320, 419],
      [866, 358, 403],
      [879, 333, 418],
      [922, 315, 446],
      [985, 325, 464],
      [1022, 334, 475],
    ],
    0.232,
    0.215,
  );
  relief(
    [
      [867, 464, 507],
      [878, 465, 504],
      [888, 463, 510],
      [913, 444, 527],
      [957, 452, 529],
      [1018, 477, 510],
    ],
    0.21,
    0.153,
  );
  for (const [x, y, r, b] of [
    [68, 906, 338, 929],
    [81, 929, 123, 1024],
    [274, 929, 316, 1024],
  ]) {
    const pts = [
      [x, y],
      [x, b],
      [r, b],
      [r, y],
    ];
    facet(
      room,
      wall,
      pts.map(([u, v]) => [X(u), Y(v), 0.448]),
      pts,
    );
    for (const t of [x, r])
      facet(
        room,
        edge,
        [
          [X(t), Y(y), 0.448],
          [X(t), Y(b), 0.448],
          [X(t), Y(b), W],
          [X(t), Y(y), W],
        ],
        pts,
      );
  }
  // Thin gold blades in the foreground overlap the moving left door.
  const wheat = plain(0xf6b34c, { side: T.DoubleSide });
  const tips = plain(0xffdf88, { side: T.DoubleSide });
  for (let i = 0; i < 19; i++) {
    const s = i / 18 - 0.5;
    const stem = group(room, X(484 + 31 * s), Y(873), 0.267 + 0.034 * Math.sin(i * 7.24));
    const h = 0.44 + 0.21 * (0.5 + 0.5 * Math.sin(i * 3.72));
    stem.rotation.z = s * 1.24;
    cyl(stem, wheat, 0, h * 0.43, 0, 0.003, 0.006, 0.86 * h, 5);
    const grain = obj(stem, new T.OctahedronGeometry(1, 0), i % 2 ? wheat : tips, 0, 0.88 * h, 0);
    grain.scale.set(0.017, 0.105, 0.015);
    for (let j = 0; j < 6; j++) {
      const ear = obj(
        stem,
        new T.OctahedronGeometry(1, 0),
        j % 2 ? tips : wheat,
        (j % 2 ? 1 : -1) * 0.013,
        h * 0.8 + 0.019 * j,
        0,
      );
      ear.scale.set(0.009, 0.037, 0.012);
      ear.rotation.z = j % 2 ? -0.45 : 0.45;
    }
  }
}
function gate(scene: T.Scene, k: Kit, sign: number) {
  const door = group(scene, sign === 1 ? X(447) : X(1143), 1.102, -0.096);
  const front = plain(sign === 1 ? 0xfff2db : 0xe7e4e8, { map: k.tex.mill, side: T.DoubleSide });
  if (sign === 1) front.color.multiplyScalar(1.48);
  const timber = plain(0x392332);
  const width = sign === 1 ? 1.015 : 0.99;
  // The hinges stay on the jamb. The two panels sweep back into the room.
  const src = [
    [1133, 988],
    [1133, 988],
  ];
  for (const [i, [x, r]] of src.entries()) {
    const y = i === 0 ? 734 : 1015;
    const m = i === 0 ? 640 : 734,
      n = i === 0 ? 532 : 734;
    const p = [
      [0, (1015 - y) * unit, 0],
      [sign * width, (1015 - y) * unit, 0],
      [sign * width, (1015 - n) * unit, 0],
      [0, (1015 - m) * unit, 0],
    ];
    facet(door, front, p, [
      [x, y],
      [r, y],
      [r, n],
      [x, m],
    ]);
    for (const a of [1, 2])
      facet(
        door,
        timber,
        [p[a], p[a + 1], [...p[a + 1].slice(0, 2), -0.071], [...p[a].slice(0, 2), -0.071]],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
  }
  const iron = m(0x2e2431),
    brass = m(0xa3805e);
  for (const y of [0.095, 0.58, 1.72]) {
    box(door, iron, sign * 0.42, y, 0.011, 0.82, 0.047, 0.024);
    for (const x of [0.08, 0.28, 0.48, 0.7])
      obj(door, new T.SphereGeometry(0.013, 7, 5), brass, sign * x, y, 0.035);
  }
  obj(door, new T.TorusGeometry(0.079, 0.011, 6, 21), iron, sign * width * 0.766, 1.028, 0.035);
  obj(door, new T.SphereGeometry(0.034, 9, 7), brass, sign * width * 0.766, 1.104, 0.035);
  consolidate(door);
  return door;
}
function interior(room: T.Group, scene: T.Scene, k: Kit) {
  const { tex } = k;
  const rear = plain(0xcdd4e8, { map: tex.inside });
  obj(
    room,
    crop(new T.PlaneGeometry(5.48, 4.28), 0.005, 0.005, 0.99, 0.789),
    rear,
    4.32,
    3.222,
    -3.76,
  );
  const floor = plain(0xc9c5ce, { map: tex.inside, side: T.DoubleSide });
  const flagstones = obj(
    room,
    crop(new T.PlaneGeometry(5.5, 4.01), 0.005, 0.789, 0.99, 0.208),
    floor,
    4.34,
    1.098,
    -1.76,
  );
  flagstones.rotation.x = -PI / 2;
  obj(
    room,
    crop(new T.BoxGeometry(3.49, 0.082, 0.43), 0.433, 0.972, 0.173, 0.027),
    plain(0xffffff, { map: tex.mill }),
    4.33,
    1.084,
    0.027,
  );
  const shade = plain(0x171932);
  // A warm rim on the doorstep gives way to cool contact shadows.
  const carpet = new T.ShaderMaterial({
    uniforms: {},
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 p;void main(){float d=length(p-.5);gl_FragColor=vec4(.009,.005,.023,.73*(1.-smoothstep(.16,.49,d)));}",
  });
  const contact = (x: number, z: number, w: number, d: number, h = 1.1001) => {
    const o = obj(room, new T.PlaneGeometry(w, d), carpet, x, h, z);
    o.rotation.x = -PI / 2;
  };
  contact(4.92, -1.97, 2.81, 2.86);
  contact(3.1, -0.51, 1.58, 1.81);
  contact(5.72, -0.51, 1.5, 1.73);
  contact(2.01, 0.35, 1.97, 0.824, 1.096);
  contact(2.836, 0.27, 0.724, 0.664, 1.096);
  for (const x of [1.54, 7.14]) box(room, shade, x, 2.66, -1.9, 0.18, 3.25, 3.79);
  box(room, shade, 4.34, 3.957, -1.94, 5.5, 0.115, 3.8);
  // Use the painted materials as the surfaces of the spindle and grindstones.
  const stones = plain(0xe9e5ea, { map: tex.mill });
  const grit = plain(0xbbaaa5, { map: tex.materials });
  const hub = plain(0x7a4a28, { map: tex.inside });
  const beam = plain(0xcac1c0, { map: tex.inside });
  const spindle = group(scene, 4.94, 1.1, -2.13);
  for (const [j, r] of [0.819, 0.795, 0.746, 0.681].entries()) {
    const geo = crop(
      new T.CylinderGeometry(r - 0.01, r, 0.244, 48, 1, true),
      0.531,
      0.775,
      0.095,
      0.02,
    );
    const block = obj(
      j === 3 ? spindle : room,
      geo,
      stones,
      j === 3 ? 0 : 4.94,
      (j === 3 ? 0 : 1.1) + 0.121 + j * 0.232,
      j === 3 ? 0 : -2.13,
    );
    block.rotation.y = j === 3 ? 0.81 : j * 1.85;
    const radius = r - 0.008;
    const top = obj(
      j === 3 ? spindle : room,
      crop(new T.CylinderGeometry(radius, radius, 0.017, 48), 0.09, 0.034, 0.158, 0.179),
      grit,
      j === 3 ? 0 : 4.94,
      (j === 3 ? 0 : 1.1) + (j + 1) * 0.232 + 0.015,
      j === 3 ? 0 : -2.13,
    );
    top.rotation.y = j * 0.8;
    cyl(room, shade, 4.94, 1.1 + j * 0.232, -2.13, r - 0.013, r - 0.013, 0.021, 40);
    cyl(room, shade, 4.94, 1.1 + (j + 1) * 0.232, -2.13, r - 0.02, r - 0.02, 0.019, 40);
  }
  const wood = (
    par: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => obj(par, crop(new T.BoxGeometry(w, h, d), 0.217, 0.092, 0.35, 0.047), beam, x, y, z);
  obj(
    spindle,
    crop(new T.CylinderGeometry(0.22, 0.24, 0.081, 16), 0.118, 0.05, 0.465, 0.14),
    hub,
    0,
    0.978,
    0,
  );
  for (let n = 0; n < 6; n++) {
    const a = (n * PI) / 3;
    cyl(spindle, shade, Math.sin(a) * 0.172, 1.025, Math.cos(a) * 0.172, 0.014, 0.016, 0.022, 6);
  }
  const shaft = wood(spindle, 0, 1.828, 0, 1.94, 0.169, 0.171);
  shaft.rotation.z = PI / 2;
  for (const y of [1.025, 1.73, 2.24]) cyl(spindle, shade, 0, y, 0, 0.14, 0.14, 0.082, 16);
  wood(room, 4.99, 2.79, -2.11, 1.59, 0.16, 0.375);
  wood(room, 4.29, 3.58, -1.2, 4.08, 0.19, 0.19);
  for (const s of [-1, 1]) {
    const post = wood(room, 4.96 + s * 0.701, 2.06, -2.22, 1.88, 0.144, 0.152);
    post.rotation.z = PI / 2;
    wood(room, 4.96 + s * 0.57, 2.59, -2.16, 0.478, 0.101, 0.178).rotation.z = -s * 0.89;
    wood(room, 4.3 + s * 1.4, 3.271, -1.24, 0.81, 0.129, 0.165).rotation.z = -s * 0.76;
    wood(room, 4.3 + s * 1.69, 2.376, -1.24, 2.54, 0.172, 0.197).rotation.z = PI / 2;
  }
  // Sacks marked out from the original painting stand in front of the millstones.
  const burlap = plain(0xf4e6df, { map: tex.mill, side: T.DoubleSide });
  for (const [x, y, z, r, b, sz] of [
    [4.557, 1.088, -1.32, 893, 1012, 0.84],
    [4.881, 1.085, -1.178, 885, 1013, 1.002],
    [5.283, 1.085, -1.334, 885, 1013, 1.2],
  ]) {
    contact(x, z, 0.85 * sz, 0.766 * sz);
    const lean = x > 5 ? -0.074 : x < 4.7 ? 0.101 : 0.026;

    const tiers = [
      [b, 798, 898, 0.17],
      [990, 804, 904, 0.206],
      [948, 811, 907, 0.216],
      [918, 824, 913, 0.168],
      [912, 833, 903, 0.146],
      [r + 7, 827, 911, 0.186],
      [r, 836, 904, 0.15],
      [872, 859, 891, 0.074],
      [867, 878, 886, 0.017],
    ];
    for (let i = 1; i < tiers.length; i++) {
      const make = ([v, a, d, r]: number[], j: number) => {
        const h = (b - v) * 0.005;
        const shade = 1 + 0.025 * Math.sin(j * 4 + h * 7 + x * 3);
        const sin = Math.sin(j);
        return [
          x + sz * r * 1.109 * sin * shade + lean * h * 1.6,
          y + sz * h + (0.019 * sin + 0.014 * Math.sin(j * 2.18)) * h,
          z + sz * r * shade * Math.cos(j),
          a + (d - a) * (0.5 + 0.5 * Math.max(-1, Math.min(1, sin * (lean > 0.04 ? -0.93 : 1)))),
          v,
        ];
      };
      for (let j = 0; j < 28; j++) {
        const l = -PI * 0.5 + (j * PI) / 14,
          h = l + PI / 14;
        const p = [
          make(tiers[i - 1], l),
          make(tiers[i - 1], h),
          make(tiers[i], h),
          make(tiers[i], l),
        ];
        facet(
          room,
          burlap,
          p.map((v) => v.slice(0, 3)),
          p.map((v) => v.slice(3)),
        );
      }
    }
  }
  consolidate(spindle);
  return spindle;
}

function lantern(scene: T.Scene, k: Kit) {
  const fixture = group(scene, 4.346, 3.81, -0.115);
  const paint = plain(0xffffff, { map: k.tex.mill, side: T.DoubleSide });
  const iron = m(0x242239),
    bronze = m(0xb98751);
  const glow = plain(0xffce69);
  for (let i = 0; i < 7; i++) {
    const link = obj(fixture, new T.TorusGeometry(0.021, 0.006, 5, 11), iron, 0, -i * 0.037, 0);
    link.rotation.y = i % 2 ? 1.17 : -0.117;
    link.scale.y = 1.46;
  }
  for (const [y, h, top, bottom, sy, ey] of [
    [-0.3, 0.151, 0.035, 0.166, 532, 567],
    [-0.533, 0.296, 0.151, 0.151, 569, 630],
    [-0.743, 0.117, 0.16, 0.026, 631, 653],
  ]) {
    const geometry = new T.CylinderGeometry(top, bottom, h, 8, 1, true);
    const p = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 0.16;
      uv.setXY(i, (808 + 31 * x) / 1536, 1 - (p.getY(i) > 0 ? sy : ey) / 1024);
    }
    obj(fixture, geometry, paint, 0, y, 0).rotation.y = 0.035;
  }
  for (let j = 0; j < 8; j++) {
    const x = Math.cos((j * PI) / 4) * 0.15,
      z = Math.sin((j * PI) / 4) * 0.15;
    cyl(fixture, iron, x, -0.532, z, 0.009, 0.009, 0.308, 6);
    obj(fixture, new T.OctahedronGeometry(0.014), bronze, x, -0.375, z);
  }
  for (const y of [-0.379, -0.685]) {
    cyl(fixture, iron, 0, y, 0, 0.179, 0.178, 0.035, 8);
    cyl(fixture, bronze, 0, y + 0.01, 0, 0.18, 0.18, 0.009, 8);
  }
  obj(fixture, new T.OctahedronGeometry(0.03), bronze, 0, -0.82, 0);
  obj(fixture, new T.OctahedronGeometry(0.035), glow, 0, -0.53, 0.156).scale.y = 1.76;
  consolidate(fixture);
  const aura = new T.ShaderMaterial({
    uniforms: { strength: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float strength;void main(){
       vec2 q=v-.5;float d=dot(q,q);
       float n=exp(-27.*d)*.18+exp(-164.*d)*.45;
       gl_FragColor=vec4(1.,.534,.108,n*strength);
    }`,
  });
  const light = obj(fixture, new T.PlaneGeometry(0.94, 1.045), aura, 0, -0.534, 0.2);
  light.castShadow = light.receiveShadow = false;
  return (t: number) => {
    fixture.rotation.z = 0.028 * Math.sin(t * 2.88) + 0.012 * Math.sin(t * 3.62);
    aura.uniforms.strength.value = 0.89 + 0.096 * Math.sin(t * 5.04) + 0.04 * Math.cos(t * 12.21);
  };
}
export function entrance(scene: T.Scene, k: Kit) {
  const room = group(scene);
  shell(room, k);
  const spindle = interior(room, scene, k);
  consolidate(room);
  const lamp = lantern(scene, k);
  const left = gate(scene, k, 1),
    right = gate(scene, k, -1);
  return (time: number, open: number) => {
    lamp(time);
    spindle.rotation.y = -time * 0.61;
    left.rotation.y = 0.55 + 0.485 * open;
    right.rotation.y = -0.53 - 0.52 * open;
  };
}
