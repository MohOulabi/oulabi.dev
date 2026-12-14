import * as T from "three";
import type { StoryControls } from "@/bridges/workshop";
import { blend, group, PI, panel, step, V } from "@/gl/mill/craft";
import type { Cue, Survey, Textures, Uniforms } from "@/gl/types";
import { fieldShader } from "@/gl/valley/field";
import { manuscript, mark, scale } from "@/gl/workshop/manuscript";
import { theatre } from "@/gl/workshop/theatre";
import { element } from "@/lib/dom";

// From the survey to the workshop in one camera move. All page landmarks,
// including the tip of the pencil and the DOM links, use paper coordinates.

const projectVertex = `
 varying vec2 st;
 void main(){
   st=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentEnd = `
 gl_FragColor=vec4(max(colour,vec3(0.)),1.);
 #include <colorspace_fragment>
 }`;
const writing = `
 uniform float aspect,timeline,unit,leaf,angle,drawn,shine,magic;
 uniform vec2 size;uniform vec4 highlight;
 uniform sampler2D stockArt,writing,contents,trailInk;
 varying vec2 st;
`;
const pageColour = `
 void main(){
   vec2 v=st;
   bool work=leaf==1.||(leaf==2.&&!gl_FrontFacing);
   if(leaf==2.&&!gl_FrontFacing)v.x=1.-v.x;
   vec4 base=texture2D(stockArt,v);
   float arrived=smoothstep(4.41,4.91,timeline);
   if(base.a<.5&&arrived>.99)discard;
   vec2 ss=gl_FragCoord.xy;
   vec2 grid=abs(fract((ss+.5)/32.)-.5)*32.;
   vec2 offset=ss/size-.5;
   vec3 freePaper=vec3(.957,.947,.898)+.016*noise2(ss*.004)+.022*noise2(ss*.21)-.072*dot(offset,offset);
   freePaper-=.036*(1.-smoothstep(.1,1.,min(grid.x,grid.y)));
   vec3 colour=mix(freePaper,base.rgb,arrived);
   vec2 pt=vec2(v.x,1.-v.y)*vec2(2000.,1000.);
   float fold=abs(v.x-.5)*2.;
   if(leaf==2.){
     // The painted leather and binding remain on the table. Only the
     // inner leaf clears the spine, with a fine exposed paper edge.
     vec2 edge=vec2(fold-.887,abs(v.y-.50)*2.-.823);
     float cut=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-.044;
     if(cut>0.)discard;
     colour*=1.-.19*smoothstep(-.008,0.,cut);
   }
   if(leaf==0.){
     vec2 p=(pt-vec2(530.,500.))*.004/unit+vec2(852.,477.);
     vec2 page=(p-sheet.xy)/sheet.zw;
     colour=surveyColor(page,colour);
     if(min(min(p.x,p.y),min(1671.-p.x,941.-p.y))>0.){
       vec4 ink=texture2D(trailInk,toUV(p));
       colour=mix(colour,ink.rgb,ink.a*smoothstep(4.40,4.57,timeline));
     }
   }
   if(work){
     vec4 info=texture2D(contents,v);

     colour=mix(colour,info.rgb*colour,info.a*(1.-smoothstep(.0,.36,magic)));
     vec2 page=(v-.5)*vec2(8.,4.);
     float wings=.35-(2.3-abs(page.x))*.14;
     float shadeCast=exp(-abs(page.y-.74)*5.)*.41*(1.-smoothstep(2.36,2.68,abs(page.x)));
     shadeCast+=exp(-abs(page.y-wings)*7.)*.43*smoothstep(.9,1.54,abs(page.x));
     colour*=1.-magic*(.39*smoothstep(-.29,1.74,page.y)+shadeCast);
     colour+=magic*vec3(.16,.07,.01)*exp(-length(vec2(abs(page.x)-2.6,page.y-.18))*2.8);
     float amount=pt.x<1000.?(pt.y<500.?highlight.x:highlight.y):(pt.y<500.?highlight.z:highlight.w);
     vec2 line=pt-vec2(pt.x<1000.?705.:1641.,pt.y<500.?341.:691.);
     float width=pt.y<500.?146.:184.;
     float dist=abs(line.y-sin(line.x*.016)*2.);
     float aa=max(fwidth(pt.y)*.57,1.);
     float pencil=(1.-smoothstep(3.-aa,3.+aa,dist))*step(-width,line.x)*step(line.x,width*(2.*amount-1.));
     colour=mix(colour,vec3(.62,.037,.009),pencil);
     colour+=amount*vec3(.065,.026,.003)*smoothstep(.04,.51,colour.r);

   }else{
     vec4 note=texture2D(writing,v);
     colour=mix(colour,note.rgb*colour,note.a*smoothstep(4.75,5.01,timeline));
     float f=clamp((pt.x-1141.)/581.,0.,drawn);
     float y=375.-9.*sin(f*3.14159265)+3.*cos(f*3.);
     float d=distance(pt,vec2(f*581.+1141.,y));
     float width=2.2+1.2*sin(f*3.14159)+.7*noise2(pt*.53);
     float aa=max(.6,fwidth(pt.y)*.64);
     float line=1.-smoothstep(width-aa,width+aa,d);
     colour=mix(colour,vec3(.54,.023,.015),line*min(1.,drawn*75.));
   }
   float shadow=exp(-fold*18.)*.19;
   if(leaf==2.){
     float curl=sin(angle*3.14159);
     shadow+=curl*(.16+.1*sin(fold*5.-angle*3.14159));
   }else{
     float pageCast=leaf==0.?angle:1.-angle;
     shadow+=.47*sin(3.14159*pageCast)*smoothstep(.27,.87,pageCast)*(1.-smoothstep(0.,.55,fold-max(.0,pageCast*2.-1.)));
   }
   float sun=smoothstep(.31,.65,noise2(v*vec2(7.,5.)+seconds*.042));
   colour*=1.+arrived*(.047-.077*sun-.034*(1.-v.y)-shadow);
   colour*=vec3(1.,1.-.036*shine,1.-.078*shine);
   colour+=.021*(hash(gl_FragCoord.xy)-.5)*sqrt(max(colour,vec3(0.)));
`;
const roomColour = `
 varying vec2 st;
 uniform float seconds,magic,flight;uniform vec2 size;
 uniform sampler2D wall,frame;
 uniform vec2 shift;
 void main(){
   vec3 colour=texture2D(wall,st).rgb;
   // The opening looks onto the actual valley render target. Keep the
   // outdoor camera separate from the camera travelling over the desk.
   float green=colour.g-max(colour.r,colour.b)*1.16;
   float open=smoothstep(.07,.51,green)*step(.268,st.x)*step(st.x,.718)*step(.211,st.y)*step(st.y,.816);
   vec2 look=(st-vec2(.494,.497))/vec2(.455,.61)+.5+shift;

   vec2 win=gl_FragCoord.xy/size;
   float pass=smoothstep(.0,1.,flight);
   look=mix(look,win,pass);
   vec3 day=texture2D(frame,clamp(look,.001,.999)).rgb;
   vec3 air=mix(day,vec3(1.,.91,.68),.071*(1.-pass));

   colour=mix(colour,air,open);
   float windowLight=smoothstep(.03,.62,open);
   vec3 dusk=colour*mix(vec3(.22,.154,.17),vec3(.058,.102,.214),windowLight);
   dusk+=vec3(.014,.021,.088)*windowLight;
   dusk+=vec3(.12,.055,.009)*smoothstep(.65,.94,colour.r)*step(colour.b,.2);
   colour=mix(colour,dusk,magic*(1.-pass));
   float glow=exp(-length((st-vec2(.17,.76))*vec2(39.,24.)));
   colour+=vec3(1.,.45,.029)*glow*(.56+.12*sin(seconds*4.5)+.09*sin(seconds*9.7));
   colour+=vec3(1.,.74,.34)*.068*exp(-distance(st,vec2(.36,.57))*7.);
   colour=mix(colour,day,smoothstep(.78,1.,flight));
`;
const tabletop = `
 varying vec2 st;
 uniform sampler2D wood;
 uniform float seconds,shine,magic;
 uniform vec2 tabletopSize;uniform float roomScale;
 void main(){
   vec2 p=(st-.5)*vec2(60.,22.);
   vec2 q=p/tabletopSize+.5;
   vec2 sampleAt=1.-abs(mod(q,2.)-1.);
   vec3 colour=texture2D(wood,sampleAt).rgb;
   p/=roomScale;vec2 d=abs(p-vec2(.035,-.066))-vec2(3.92,1.90);
   float dist=length(max(d,0.))+min(max(d.x,d.y),0.);
   float shadow=.52*exp(-max(dist,0.)*5.)+.38*exp(-max(dist,0.)*17.);
   float props=length((vec2(abs(p.x),p.y)-vec2(5.1,.6))*vec2(.8,2.1));
   shadow=max(shadow,.72*(1.-smoothstep(.13,1.23,props)));
   float leaf=noise2(p*.77+vec2(seconds*.066,0.))+.32*noise2(p*2.+seconds*.037);
   float light=smoothstep(.53,.89,leaf);
   float sunbeam=1.-smoothstep(1.,6.,abs(p.x+.44*p.y));
   colour*=.62+.43*light+.28*sunbeam;
   colour*=1.-shadow;colour*=mix(vec3(1.),vec3(.43,.31,.34),magic);
   colour*=mix(1.,.39,smoothstep(3.28,5.4,abs(p.y)));
   colour+=vec3(1.,.76,.49)*.029*shine*sunbeam*(.6+light);
`;

// Integrate arc length from the binding. Each strip of paper keeps its
// length as the free edge rises, passes the spine and settles on the left.
function bind(parent: T.Object3D, uniforms: Uniforms, noise: string) {
  const sheets: {
    leaf: number;
    cols: number;
    rows: number;
    pos: T.BufferAttribute | T.InterleavedBufferAttribute;
  }[] = [];
  for (const leaf of [0, 1, 2]) {
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ...uniforms, leaf: { value: leaf } },
      vertexShader: projectVertex,
      fragmentShader: writing + noise + fieldShader + pageColour + fragmentEnd,
    });
    const cols = 76,
      rows = 12;
    const geom = new T.PlaneGeometry(4, 4, cols, rows);
    const mesh = new T.Mesh(geom, material);
    parent.add(mesh);
    const pos = geom.attributes.position,
      uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (leaf === 0 ? 0 : 1)) * 0.5);
    mesh.frustumCulled = false;
    sheets.push({ pos, leaf, cols, rows });
  }
  let key = "";
  return (turn: number, reveal: number) => {
    const id = `${turn}/${reveal}`;
    if (key === id) return;
    key = id;
    for (const { pos, leaf, cols, rows } of sheets) {
      for (let row = 0; row <= rows; row++) {
        const y = 2 - (row * 4) / rows;
        const t = leaf === 2 ? turn : 0;
        const curl = Math.sin(t * PI);
        let x = 0,
          z = leaf === 2 ? 0.018 : 0;
        for (let j = 0; j <= cols; j++) {
          const i = row * (cols + 1) + (leaf === 0 ? cols - j : j);
          const f = (j - 0.5) / cols;
          if (j > 0) {
            const a =
              PI * t +
              curl * (0.74 * (1 - 2 * f) - 0.11 * y) +
              reveal * 0.074 * Math.cos(PI * f) * Math.cos(PI * t);
            x += (Math.cos(a) * 4) / cols;
            z += (Math.sin(a) * 4) / cols;
          }
          pos.setXYZ(i, leaf === 0 ? -x : x, y, z);
        }
      }
      pos.needsUpdate = true;
    }
  };
}
function particles(scene: T.Scene, seconds: T.IUniform<number>, shine: T.IUniform<number>) {
  const geo = new T.BufferGeometry();
  const values = [];
  for (let i = 0; i < 142; i++)
    values.push(Math.sin(73 * i) * 5.4, ((i * 53) % 141) / 28, Math.cos(i * 59) * 2.98);
  geo.setAttribute("position", new T.Float32BufferAttribute(values, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { seconds, shine },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
   uniform float seconds,shine;
   varying float glow;
   void main(){
     vec3 p=position;
     p.x+=sin(seconds*.43+p.y*4.)*.42;
     p.y=mod(p.y+seconds*(.083+.034*sin(p.z)),5.);
     vec4 point=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*point;
     gl_PointSize=min(6.,23./max(1.,-point.z));
     glow=shine*(.19+.17*sin(p.x*3.+p.z+seconds))*smoothstep(0.,1.,p.y);
   }`,
    fragmentShader: `
   varying float glow;
   void main(){
     float d=length(gl_PointCoord-.5);
     gl_FragColor=vec4(1.,.87,.57,glow*(1.-smoothstep(.05,.5,d)));
   }`,
  });
  scene.add(new T.Points(geo, mat));
}
export function wallSize(ratio: number) {
  const narrow = 1 - step(0.72, 1.3, ratio);
  const width = Math.max(14.7 - 4.16 * narrow, ratio * 10.44);
  const height = 6.54 + narrow * 2.06;
  return { width, height, aspect: (width * 0.455) / (height * 0.61) };
}
export function workshop(
  gl: T.WebGLRenderer,
  tex: Textures,
  map: Survey,
  u: Uniforms & {
    seconds: T.IUniform<number>;
    sheet: T.IUniform<T.Vector4>;
    flight: T.IUniform<number>;
  },
  noise: string,
) {
  const room = new T.Scene();
  const cam = new T.PerspectiveCamera(39, 1, 0.02, 80);
  const book = group(room, 0, 0.16, 0);
  book.rotation.x = -PI / 2;
  const sheets = manuscript(tex, map.model);
  const shift = new T.Vector2(),
    tabletopSize = new T.Vector2();
  const uniforms = {
    ...u,
    highlight: { value: new T.Vector4(0, 0, 0, 0) },
    roomScale: { value: 1 },
    stockArt: { value: tex.folio },
    writing: { value: sheets.notes },
    contents: { value: sheets.work },
    trailInk: { value: sheets.trail },
    unit: { value: scale },
    angle: { value: 0 },
    drawn: { value: 0 },
    shine: { value: 0 },
    magic: { value: 0 },
    wood: { value: tex.cedar },
    wall: { value: tex.atelier },
    shift: { value: shift },
    tabletopSize: { value: tabletopSize },
  };
  const material = (frag: string) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: projectVertex,
      fragmentShader: noise + frag + fragmentEnd,
    });
  const wall = panel(room, material(roomColour), 0, 2.69, -3.69, 1, 1);
  const desk = panel(room, material(tabletop), 0, 0, 0, 60, 22);
  desk.rotation.x = -PI / 2;
  const bend = bind(book, uniforms, noise);
  // The leather lip and the exposed ends of the paper block.
  const jacket = new T.MeshBasicMaterial({ map: tex.folio, alphaTest: 0.53, color: 0x8b4f38 });
  const edges = new T.MeshBasicMaterial({ map: tex.folio, alphaTest: 0.53, color: 0xe4d1af });
  for (let i = 0; i < 12; i++) {
    const skin = i < 3;
    panel(book, skin ? jacket : edges, 0, 0, -0.154 + 0.013 * i, skin ? 8.09 : 8, skin ? 4.09 : 4);
  }
  const props = [0, 1].map((cell) => {
    const mat = new T.ShaderMaterial({
      uniforms: { art: { value: tex.Keepsakes }, cell: { value: cell } },
      vertexShader: projectVertex,
      fragmentShader: `
     varying vec2 st;
     uniform sampler2D art;
     uniform float cell;
     void main(){
       vec4 ink=texture2D(art,vec2(st.x*.5+cell*.5,st.y));
       if(ink.a<.61)discard;
       vec3 colour=ink.rgb*(.75+st.y*.29);
     ${fragmentEnd}`,
    });
    return panel(room, mat, 0, 0, 0, 1, 1);
  });
  particles(room, u.seconds, uniforms.shine);
  const library = element("library");
  const orchard = element("inkOrchard");
  const title = element("inkProject");
  const contents = element("contents");
  const links = Array.from(contents.querySelectorAll("a"));
  const stage = theatre(book, map, links);
  const hand = new Image();
  hand.alt = "";
  hand.id = "nib";
  hand.src = tex.nib.image.src;
  library.append(hand);
  let last: number | null = null,
    cue = (_kind: string) => {};
  function hide() {
    if (!library.hidden) {
      library.hidden = true;
      stage.reset();
    }
    last = null;
  }
  hide();
  function show(
    at: number,
    _time: number,
    w: number,
    h: number,
    mx: number,
    my: number,
    reduced: boolean,
    paused: boolean,
  ) {
    if (library.hidden) library.hidden = false;
    const ratio = w / h;
    const magic = stage.update(at, _time, w, h, reduced, paused);
    uniforms.magic.value = magic;
    const narrow = 1 - step(0.71, 1.11, ratio);
    const rise = step(6.29, 6.92, at);
    const turn = step(5.84, 6.29, at);
    const pull = step(4.56, 5.31 - 0.33 * narrow, at);
    const roll = step(5.02, 5.43, at);
    const light = step(6.27, 6.92, at);
    const drawn = step(5.08 + 0.22 * narrow, 5.36 + 0.2 * narrow, at);
    const sheet = u.sheet.value;
    const first = Math.min(
      scale,
      3.14 / sheet.z,
      2.52 / (sheet.w + Math.abs(2 * sheet.y + sheet.w - 954)),
    );
    const unit = blend(first, scale, pull);
    uniforms.unit.value = unit;
    uniforms.drawn.value = drawn;
    uniforms.angle.value = turn;
    uniforms.shine.value = light;
    sheets.update();
    bend(turn, pull);
    const fov = 39 + rise * narrow * 12;
    cam.fov = fov;
    cam.aspect = ratio;
    cam.updateProjectionMatrix();
    const span = blend(Math.max(5.46, 9.8 / ratio), 4.62 / ratio, narrow);
    const view = blend(first * sheet.w, span, pull);
    const d = view / (2 * Math.tan((fov * PI) / 360)) + 0.94 * Math.sin(turn * PI);
    const distance = blend(blend(d, 9.82, rise), 8.6, magic);
    const cx = blend(
      -1.88 + (sheet.x + sheet.z * 0.5 - 852) * first,
      narrow * blend(-1.9, 1.78, roll),
      pull,
    );
    const cz = (sheet.y + sheet.w * 0.5 - 477) * first * (1 - pull);
    const oldFit = blend(
      1,
      Math.min(1, ratio * (1.045 - 0.34 * step(0.54, 1.4, ratio))),
      step(5.84, 6.39, at),
    );
    const fit = blend(oldFit, Math.min(1.07, ratio * (0.795 + 0.547 * narrow)), magic);
    book.scale.setScalar(fit);
    book.position.y = 0.16 * fit;
    uniforms.roomScale.value = fit;
    const lean = blend(blend(0.09 * pull, 1.068, rise), 0.907 + 0.124 * narrow, magic);
    const orbit = reduced ? 0 : mx * (0.019 + 0.051 * magic) * light;
    const pitch =
      lean -
      PI / 2 +
      blend((0.145 - 0.042 * narrow) * rise, 0.069 - 0.086 * narrow, magic) +
      (reduced ? 0 : my * 0.009 * light);
    cam.rotation.order = "YXZ";
    cam.rotation.set(pitch, orbit, 0);
    cam.position.set(
      cx * (1 - step(5.8, 6.23, at)) + orbit * (14 - 4.6 * magic),
      0.16 * (1 - magic + magic * fit) + distance * Math.cos(lean),
      cz + distance * Math.sin(lean),
    );
    const home = u.flight.value;
    const { width: wallWidth, height: wallHeight } = wallSize(ratio);
    wall.scale.set(wallWidth, wallHeight, 1);
    wall.position.y = 2.05 + 0.78 * narrow;
    wall.position.z = -3.69 - (1 - rise) * Math.max(0, span * 0.67 - 3.69);
    if (home > 0) {
      const center = V(-wallWidth * 0.006, wall.position.y - 0.003 * wallHeight, wall.position.z);
      const reach = (wallHeight * 0.61) / (2 * Math.tan((fov * PI) / 360));
      const target = center.clone();
      target.z += reach;
      cam.position.lerp(target, home);
      cam.position.y += Math.sin(home * PI) * 0.12;
      cam.rotation.set(pitch * (1 - home) - 0.061 * Math.sin(home * PI), orbit * (1 - home), 0);
    }
    cam.updateMatrixWorld();
    shift.set(orbit * 0.62, 0.012 + (1 - rise) * 0.061);
    tabletopSize.set(Math.max(12.7 * fit, ratio * 6.76), Math.max(7.38, span * (1 - 0.33 * rise)));
    props.forEach((p, i) => {
      const a = (i === 0 ? 2.27 : 2.56) * fit;
      p.scale.setScalar(a);
      p.rotation.x = -PI / 2 + lean;
      p.position.set(
        (i === 0 ? -5.27 : 5.26) * fit,
        0.452 * a * Math.sin(lean),
        -0.53 * fit - 0.49 * a * Math.cos(lean),
      );
    });
    wall.visible = at > 5.7;
    const hl = uniforms.highlight.value;
    links.forEach((a, i) => {
      const target = Number(!stage.active() && at > 6.3 && a.matches(":hover,:focus-visible"));
      const amount = blend(hl.getComponent(i), target, paused ? 1 : 0.24);
      hl.setComponent(i, amount);
    });
    gl.setRenderTarget(null);
    gl.render(room, cam);
    function project(x: number, y: number, z = 0.087) {
      const v = V((x - 1000) * 0.004, (500 - y) * 0.004, z);
      book.localToWorld(v).project(cam);
      return { x: (1 + v.x) * w * 0.5, y: (1 - v.y) * h * 0.5 };
    }
    function place(el: HTMLElement, x: number, y: number, width: number, height: number) {
      const center = project(x, y);
      const ww = Math.max(44, project(x + width / 2, y).x - project(x - width / 2, y).x);
      const hh = Math.max(42, project(x, y + height / 2).y - project(x, y - height / 2).y);
      el.style.cssText = `left:${center.x}px;top:${center.y}px;width:${ww}px;height:${hh}px`;
    }
    const enter = step(4.88 + 0.24 * narrow, 5.08 + 0.22 * narrow, at);
    const exit = step(5.36 + 0.2 * narrow, 5.57 + 0.16 * narrow, at);
    hand.hidden = reduced || enter === 0 || exit === 1;
    if (!hand.hidden) {
      const tip = mark(drawn);
      const hit = project(tip.x, tip.y, 0.018 + 0.094 * Math.sin(((tip.x - 1000) * PI) / 1000));
      const away = 1 - enter + exit;
      const length = Math.max(w * 0.59, Math.min(w * 1.96, (4.32 * w) / (view * ratio)));
      const x = blend(hit.x, w + 0.12 * length, away),
        y = hit.y - h * 0.14 * away;
      hand.style.width = `${length}px`;
      hand.style.transform = `translate3d(${x - length * 0.058}px,${y - length * 0.301}px,0) rotate(${away * -9 + 3 * drawn - 1}deg)`;
    }
    orchard.hidden = title.hidden = at < 5.41 + 0.16 * narrow || at > 5.9;
    if (!orchard.hidden) {
      const label = map.model.via() ? "Skip orchard" : "Add orchard";
      if (orchard.textContent !== label) orchard.textContent = label;
      orchard.setAttribute("aria-pressed", String(map.model.via()));
      place(orchard, 1435, 835, 395, 124);
      place(title, 1435, 310, 698, 183);
    }
    contents.hidden = at < 6.3 || stage.active();
    if (!contents.hidden) {
      contents.classList.toggle("compact", ratio < 1.04 || w < 740 || h < 454);
      links.forEach((a, i) => {
        place(a, i < 2 ? 520 : 1454, i % 2 === 0 ? 329 : 679, 795, 321);
      });
    }
    if (last !== null && Math.abs(at - last) < 0.36) {
      for (const [point, sample] of [
        [at > last ? 5.09 + 0.22 * narrow : 5.35 + 0.2 * narrow, "pencil"],
        [at > last ? 5.905 : 6.224, "page"],
        [at > last ? 6.252 : 5.88, "paperDown"],
      ] as const) {
        if (last < point !== at < point && (sample !== "pencil" || !reduced)) cue(sample);
      }
    }
    last = at;
  }
  return {
    scene: room,
    show,
    hide,
    attach(request: () => void, sound: Cue, controls: StoryControls) {
      controls.signal.addEventListener("abort", () => hand.remove(), { once: true });
      cue = sound;
      stage.attach(request, sound, controls);
      for (const link of links)
        for (const event of ["focus", "blur", "pointerenter", "pointerleave"])
          link.addEventListener(event, request, { signal: controls.signal });
      orchard.onclick = () => {
        map.edit("orchard");
        request();
      };
      document.fonts.ready.then(() => {
        if (controls.signal.aborted) return;
        sheets.update();
        request();
      });
    },
  };
}
