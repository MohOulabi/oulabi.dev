import * as T from "three";
import { sketches as projects } from "@/content/sketches";
import { blend, group, obj, PI, step, tau } from "@/gl/mill/craft";
import type { Uniforms } from "@/gl/types";
import { colours } from "@/lib/tournament";

type PerformanceState = {
  room: number;
  age: number;
  blue: boolean;
  orchard: boolean;
  victors: number[];
  flights: number[];
};

// A shallow toy theatre. Each scene folds back inside the existing binding.
// Geometry is in book coordinates: X across the spine, Y away, Z above.

const front = `
 varying vec2 st;
 void main(){ st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;
const cutColour = `
 uniform sampler2D artwork;
 uniform vec4 frame;
 uniform float role, piece, seconds, glow, released;
 varying vec2 st;
 void main(){
   vec2 uv=st;
   vec2 spot=vec2(uv.x,1.-uv.y);
   if(role==1. && piece==0.){
     // A rotating inset inside the printed rim, current in the sluice.
     vec2 q=(spot-vec2(.349,.699))*vec2(1.,.49);
     q.y*=.963;
     float r=length(q);
     float a=-mod(seconds*.48,6.283185)*step(r,.060);
     q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
     spot=vec2(.349,.699)+q/vec2(1.,.49*.963);
     if(spot.x<.254 && spot.y>.55 && spot.y<.83)
       spot.y+=.004*sin(spot.y*120.-seconds*14.)*(1.-smoothstep(0.,.03,abs(spot.x-.213)));
   }
   vec2 p=frame.xy+spot*frame.zw;
   vec4 ink=texture2D(artwork,vec2(p.x/1774.,1.-p.y/887.));
   if(ink.a<.59)discard;
   vec3 c=ink.rgb;
   // A new curtain colour belongs only to the programme being released.
   if(role==1. && piece==2. && spot.y<.65 && spot.x<.83 && spot.x>.1){
     float red=smoothstep(.14,.31,c.r-max(c.g,c.b)*2.8);
     c=mix(c,c.brg*vec3(1.7,.42,1.96)+vec3(.002,.022,.062),red*smoothstep(spot.x*.67,spot.x*.67+.3,released));
   }
   if(role==1. && piece==0.){
     // A tiny crop of apples ripens in the tree when the walk changes.
     for(int n=0;n<11;n++){
       float k=float(n);
       vec2 centre=vec2(.188,.192)+vec2(.103,.106)*sqrt(.12+k*.077)*vec2(cos(2.4*k),sin(2.4*k));
       vec2 r=(spot-centre)*vec2(1.,.488);
       float rad=.0078*clamp((released-k*.049)*2.1,0.,1.);
       if(rad>.001){
         float inside=1.-smoothstep(rad-.0007,rad+.0007,length(r)+.001*cos(atan(r.x,r.y)*3.));
         vec3 fruit=mix(vec3(.33,.009,.001),vec3(1.,.085,.001),1.-smoothstep(.001,rad,length(r+vec2(.002))));
         fruit+=vec3(1.,.64,.22)*exp(-length((r+vec2(.004))/rad)*5.);
         c=mix(c,fruit,inside);
       }
     }
   }
   float lantern=smoothstep(.51,.99,c.r)*(1.-smoothstep(.19,.5,c.b));
   c+=lantern*vec3(.17,.084,.014)*(.6+.36*sin(seconds*3.+st.x*17.)+glow);
   c*=.84+.19*st.y+.046*step(.5,st.x);
   if(role==0.)c*=vec3(.69,.63,.83);
   if(!gl_FrontFacing)c=mix(c,vec3(.89,.64,.36),.78);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }
`;

const aureole = `
 varying vec2 st;
 uniform float seconds,glow;
 void main(){
   vec2 p=st-.5;
   float a=atan(p.y,p.x)+seconds*.042;
   float l=length(p), u=max(.0005,fwidth(l)*.65);
   float disk=1.-smoothstep(.238-u,.238+u,l);
   float ray=pow(max(0.,cos(48.*a)),10.);
   float d=min(abs(l-.269),abs(l-.301));
   float ring=1.-smoothstep(.0011,.0019+u,d);
   float work=max(ring,ray*(1.-smoothstep(.31,.4+.039*cos(12.*a),l)));
   float haze=.75*exp(-8.*max(l-.21,0.))*(1.-smoothstep(.33,.5,l));
   vec3 c=mix(vec3(1.,.40,.059),vec3(1.,.91,.53),disk*(1.-l*1.8)+.1);
   c+=vec3(.36,.21,.038)*ray+glow*.31;
   gl_FragColor=vec4(c,max(disk,max(haze,work*.87)));
   #include <colorspace_fragment>
 }
`;

// A double fold in each half. The length of each strip is fixed even
// when it is leaning towards the audience, concertina-style.
function fold(
  parent: T.Object3D,
  shared: Uniforms,
  role: number,
  rect: number[],
  w: number,
  x: number,
  y: number,
  z: number,
  yaw = 0,
) {
  const height = (w * rect[3]) / rect[2];
  const pivot = group(parent, x, y, z);
  pivot.rotation.z = yaw;
  const frame = new T.Vector4(...rect);
  const mesh = obj(
    pivot,
    new T.PlaneGeometry(w, height, 8, 12),
    new T.ShaderMaterial({
      uniforms: {
        ...shared,
        frame: { value: frame },
        artwork: role === 1 ? shared.scenery : shared.hills,
        role: { value: role },
      },
      side: T.DoubleSide,
      vertexShader: front,
      fragmentShader: cutColour,
    }),
  );
  const pos = mesh.geometry.attributes.position;
  mesh.frustumCulled = false;
  let last = -1;
  function move(f: number) {
    if (last === f) return;
    last = f;
    pivot.visible = f > 0.004;
    // The horizontal pleats open from the binding. Each ridge is one
    // paper strip long. Hinge the miniature upright as the pleats relax.
    const lift = f * PI * 0.5;
    mesh.rotation.x = PI / 2 + 0.38 * (1 - f) - 0.091 * Math.sin(PI * f);
    const angle = 0.25 * Math.sin(PI * f) + 0.037 * f;
    for (let j = 0; j < pos.count; j++) {
      const col = (j % 9) - 4;
      const row = 12 - Math.floor(j / 9);
      const x = col * (w / 8) * Math.cos(angle);
      const y = ((row * height) / 12) * Math.sin(lift);
      const ridge = (row % 2) * (height / 12) * Math.cos(lift);
      const crease = Math.abs(col % 2) * (w / 8) * Math.sin(angle);
      pos.setXYZ(j, x, y, ridge + crease);
    }
    pos.needsUpdate = true;
  }
  return { move, frame };
}

function sparks(parent: T.Object3D) {
  const count = 132;
  const geom = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geom.setAttribute("position", points);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { sec: { value: 0 }, shine: { value: 0 }, density: { value: 1 } },
    vertexShader: `
     varying float light;
     uniform float sec,shine,density;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       light=(.25+.75*pow(.5+.5*sin(sec*2.+position.x*7.+position.y),4.))*(.78+shine);
       gl_PointSize=density*(5.+light*10.);
     }`,
    fragmentShader: `
     varying float light;
     void main(){
       float r=length(gl_PointCoord-.5);
       gl_FragColor=vec4(1.,.72,.24,light*(exp(-11.*r)+.23*(1.-smoothstep(.0,.5,r))));
     }`,
  });
  const motes = new T.Points(geom, mat);
  parent.add(motes);
  motes.frustumCulled = false;
  return (t: number, burst: number, scale: number) => {
    mat.uniforms.sec.value = t;
    mat.uniforms.shine.value = burst;
    mat.uniforms.density.value = scale;
    for (let n = 0; n < count; n++) {
      const a = n * 2.39996 + t * 0.093;
      const b = (n * 0.717 + t * 0.049) % 1;
      const r = 0.3 + 3.63 * ((n * 0.618) % 1);
      points.setXYZ(
        n,
        r * Math.sin(a),
        0.67 + 1.21 * Math.cos(a),
        0.33 + 3.2 * b + 0.14 * Math.sin(n + t * 0.68),
      );
    }
    points.needsUpdate = true;
  };
}

// Tiny physical stationery. A folded letter with a diagonal flap and seal,
// or a gilded tournament banner with a forked lower hem.
function miniature(parent: T.Object3D, letter: boolean) {
  const pivot = group(parent);
  const material = (color: T.ColorRepresentation) =>
    new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const tile = (w: number, h: number, color: T.ColorRepresentation, z: number) =>
    obj(pivot, new T.PlaneGeometry(w, h), material(color), 0, 0, z);
  const face = tile(0.335, 0.214, 0xda992f, 0);
  const cloth = tile(0.306, 0.19, 0xfff5d8, 0.003);
  if (letter) {
    const flap = new T.Shape();
    flap.moveTo(-0.153, 0.095);
    flap.lineTo(0, -0.029);
    flap.lineTo(0.153, 0.095);
    obj(pivot, new T.ShapeGeometry(flap), material(0xe3b676), 0, -0.017, 0.005);
    obj(pivot, new T.ShapeGeometry(flap), material(0xffefc2), 0, 0, 0.007);

    obj(pivot, new T.CircleGeometry(0.042, 16), material(0x51240f), 0, -0.024, 0.009);
    obj(pivot, new T.CircleGeometry(0.041, 16), material(0xae2e16), 0, -0.014, 0.011);
    obj(pivot, new T.RingGeometry(0.024, 0.028, 16), material(0xf9b441), 0, -0.014, 0.013);
    tile(0.018, 0.018, 0xffc050, 0.014).rotation.z = PI / 4;
    for (let j = 0; j < 2; j++) {
      const crease = tile(0.134, 0.006, 0xba863b, 0.004);
      crease.position.set((j ? 1 : -1) * 0.097, -0.055, 0.004);
      crease.rotation.z = j ? -0.57 : 0.57;
    }
  } else {
    for (const m of [face, cloth]) {
      const shape = new T.Shape();
      shape.moveTo(-0.18, 0.29);
      shape.lineTo(0.18, 0.29);
      shape.lineTo(0.18, -0.29);
      shape.lineTo(0, -0.16);
      shape.lineTo(-0.18, -0.29);
      m.geometry.dispose();
      m.geometry = new T.ShapeGeometry(shape);
    }
    cloth.scale.set(0.91, 0.91, 1);

    // Gold leaf and an eight-pointed rosette, silk pleats and stitched hem.
    cloth.material.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying vec2 embroidery;\n${shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n embroidery=position.xy;")}`;
      shader.fragmentShader = `varying vec2 embroidery;\n${shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
       vec2 p=embroidery;
       float l=length(p);
       float t=atan(p.y,p.x);
       float body=.78+.23*cos(57.*p.x+.65*sin(p.y*9.))+.16*sin(33.*p.x);
       vec3 gold=vec3(1.,.5,.061)*body;
       float rim=abs(abs(p.x)-.154);
       float hem=abs(p.y+.142+abs(p.x)*.731);
       float star=.086+.028*cos(t*8.);
       float leaf=step(l,star)*step(.066,l)+step(l,.047);
       float ring=step(abs(l-.128),.005);
       float needle=step(min(rim,hem),.006)+step(abs(p.y-.247),.009);
       diffuseColor.rgb=mix(diffuseColor.rgb*body,gold,clamp(leaf+ring+needle,0.,1.));
     `,
      )}`;
    };
    const bar = tile(0.45, 0.028, 0xf0bc65, 0.012);
    bar.position.y = 0.29;
  }
  return { pivot, ink: cloth.material.color };
}

export function paper(book: T.Group, request: () => void) {
  const root = group(book);
  root.visible = false;
  const shared = {
    seconds: { value: 0 },
    glow: { value: 0 },
    released: { value: 0 },
    piece: { value: 0 },
    scenery: new T.Uniform<T.Texture | null>(null),
    hills: new T.Uniform<T.Texture | null>(null),
  };
  const peak = fold(root, shared, 0, [5, 4, 1762, 396], 7.22, 0, 1.63, 0.11);
  const hero = fold(root, shared, 1, [0, 0, 881, 430], 5.07, 0, 0.81, 0.126);
  const left = fold(root, shared, 2, [6, 406, 834, 462], 2.62, -2.29, 0.31, 0.126, 0.137);
  const right = fold(root, shared, 2, [889, 406, 879, 462], 2.67, 2.27, 0.31, 0.126, -0.137);
  const sun = obj(
    root,
    new T.PlaneGeometry(2.51, 2.51),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: shared,
      vertexShader: front,
      fragmentShader: aureole,
    }),
  );
  sun.rotation.x = 1.14;
  const fireflies = sparks(root);
  const letters = Array.from({ length: 6 }, () => miniature(root, true).pivot);
  const flags = Array.from({ length: 3 }, () => miniature(root, false));
  let count = 0,
    loading = false,
    failed = false;
  function start() {
    if (loading) return;
    loading = true;
    const loader = new T.TextureLoader();
    for (const [file, slot] of Object.entries({ wings: shared.hills, popups: shared.scenery })) {
      loader.load(
        `/art/${file}.webp`,
        (texture) => {
          texture.colorSpace = T.SRGBColorSpace;
          texture.anisotropy = 4;
          slot.value = texture;
          count++;
          request();
        },
        undefined,
        () => {
          failed = true;
          request();
        },
      );
    }
  }
  function draw(f: number, t: number, i: number, model: PerformanceState, w: number, h: number) {
    root.visible = model.room > 0.001 && count === 2;
    if (!root.visible) return;
    shared.piece.value = i;
    shared.seconds.value = t;
    shared.glow.value = 1 - step(0.02, 1.35, model.age);
    const reveal = step(0, 0.66, model.age);
    shared.released.value = (i === 0 ? model.orchard : model.blue) ? reveal : 1 - reveal;
    const c = projects[i].image;
    hero.frame.set(c % 2 ? 889 : 3, c > 1 ? 435 : 1, 880, c > 1 ? 443 : 429);
    const frontUp = step(0.37, 1, model.room),
      backUp = step(0.03, 0.7, model.room);
    peak.move(backUp);
    hero.move(step(0.17, 0.87, f));
    left.move(frontUp);
    right.move(step(0.32, 0.98, model.room));
    sun.position.set(0.19, 1.76, 0.2 + 1.83 * step(0.2, 0.98, model.room));
    sun.scale.setScalar(0.84 * step(0.22, 0.82, model.room));
    fireflies(
      t,
      shared.glow.value,
      Math.min(2, window.devicePixelRatio) * Math.min(1, w / 900, h / 700) * frontUp,
    );
    for (let n = 0; n < 6; n++) {
      const letter = letters[n];
      const u = model.flights[n];
      letter.visible = i === 1 && u > 0 && u < 1 && f > 0.72;
      if (!letter.visible) continue;
      const x = blend(2.16, -1.65, u);
      letter.position.set(
        x,
        0.56 - 0.37 * Math.sin(PI * u),
        1.83 + 0.52 * Math.sin(PI * u) + 0.116 * Math.sin(u * tau + n),
      );
      letter.rotation.set(1.08, 0.06, 0.22 * Math.cos(u * tau));
      letter.scale.setScalar(0.96 * step(0, 0.13, u) * step(1, 0.87, u) * step(0.72, 1, f));
    }
    flags.forEach(({ pivot, ink }, n) => {
      pivot.visible = i === 3 && n < model.victors.length && f > 0.01;
      if (!pivot.visible) return;
      const place = n === 2 ? 0 : n === 1 ? 1 : -1;
      pivot.position.set(place * 0.87, 0.37, 1.62 + (n === 2 ? 0.32 : 0));
      pivot.rotation.set(1.22, 0.02 * Math.sin(n + t), 0.061 * Math.cos(n + t * 1.64));
      const size = n === 2 ? 1.24 : 0.85;
      pivot.scale.setScalar(
        size *
          (n === model.victors.length - 1 ? step(0, 0.46, model.age) : 1) *
          step(0.52, 0.99, f),
      );
      ink.set(colours[model.victors[n]]);
    });
  }
  return {
    start,
    draw,
    ready: () => count === 2,
    failed: () => failed,
    hide: () => {
      root.visible = false;
    },
  };
}
