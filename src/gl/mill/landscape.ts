import * as T from "three";
import { blend, consolidate, crop, group, obj, plain, rand } from "@/gl/mill/craft";
import type { Textures } from "@/gl/types";

// The silhouette follows the original painting, including the narrow gap
// between the two mountains. The moving sky continues behind the ridge.
function ridge() {
  const marks = [
    [0, 151],
    [35, 160],
    [48, 153],
    [81, 161],
    [93, 160],
    [121, 170],
    [154, 169],
    [173, 180],
    [203, 176],
    [230, 179],
    [249, 186],
    [263, 185],
    [281, 181],
    [299, 184],
    [312, 182],
    [350, 191],
    [385, 194],
    [410, 190],
    [452, 182],
    [473, 185],
    [500, 196],
    [510, 196],
    [522, 201],
    [545, 205],
    [564, 211],
    [595, 207],
    [618, 214],
    [633, 211],
    [650, 218],
    [675, 208],
    [692, 208],
    [715, 199],
    [736, 191],
    [751, 194],
    [764, 199],
    [784, 199],
    [804, 193],
    [831, 199],
    [844, 197],
    [862, 187],
    [877, 182],
    [889, 181],
    [902, 172],
    [921, 169],
    [943, 177],
    [953, 172],
    [975, 167],
    [990, 162],
    [1006, 147],
    [1014, 151],
    [1027, 136],
    [1034, 139],
    [1044, 130],
    [1056, 126],
    [1064, 113],
    [1073, 111],
    [1079, 102],
    [1085, 91],
    [1094, 88],
    [1103, 94],
    [1115, 102],
    [1118, 135],
    [1124, 121],
    [1127, 94],
    [1142, 83],
    [1150, 82],
    [1166, 87],
    [1177, 98],
    [1185, 104],
    [1196, 106],
    [1204, 113],
    [1211, 112],
    [1220, 120],
    [1232, 126],
    [1245, 139],
    [1256, 141],
    [1275, 151],
    [1298, 153],
    [1320, 155],
    [1347, 165],
    [1365, 179],
    [1401, 184],
    [1422, 192],
    [1471, 199],
    [1500, 193],
    [1527, 195],
    [1556, 183],
    [1578, 174],
    [1586, 139],
    [1591, 138],
    [1597, 164],
    [1605, 171],
    [1628, 175],
    [1652, 171],
    [1672, 168],
  ];
  const data = new Float32Array(1672);
  for (let i = 1; i < marks.length; i++) {
    const [a, y0] = marks[i - 1],
      [b, y1] = marks[i];
    for (let j = a; j < b; j++)
      data[j] = (blend(y0, y1, (j - a) / (b - a)) + 0.56 * Math.sin(j * 1.935)) / 941;
  }
  const t = new T.DataTexture(data, 1672, 1, T.RedFormat, T.FloatType);
  t.needsUpdate = true;
  return t;
}
export function backdrop(scene: T.Scene, tex: Textures) {
  const u = {
    atlas: { value: tex.valley },
    clouds: { value: tex.clouds },
    ridge: { value: ridge() },
    windowUV: { value: new T.Vector4() },
    air: { value: 0 },
    time: { value: 0 },
  };
  const m = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: u,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
 varying vec2 v;
 uniform vec4 windowUV;
 uniform float air,time;
 uniform sampler2D atlas,clouds,ridge;
 vec3 cloud(vec3 base,vec2 p,vec2 origin,float span,float scale,float level,float drift,float seed){
    // Repeat only outside the field of view so even long idle periods loop.
    float travel=mod(p.x-origin.x+time*drift+air*seed+1.25,2.5)-1.25;
    vec2 q=vec2(travel,p.y-origin.y)/vec2(span,scale)+.5;
    if(q.x<=.0||q.x>=1.||q.y<.0||q.y>=1.)return base;
    vec4 c=texture2D(clouds,vec2(q.x,1.-(level==0.?q.y*.520:.55+q.y*.436)));
    return mix(base,c.rgb,smoothstep(.10,.96,c.a)*.967);
 }
 void main(){
    vec2 uv=v*windowUV.xy+windowUV.zw;
    vec2 p=vec2(uv.x,1.-uv.y);
    vec3 land=texture2D(atlas,uv).rgb;
    float coast=texture2D(ridge,vec2(uv.x,.5)).r;
    // Open sky visible through the arch.
    vec2 slit=(p*vec2(1672.,941.)-vec2(1117.,139.))/vec2(9.3,18.);
    float hole=max(length(vec2(slit.x,min(0.,slit.y))),slit.y*1.70);
    if(hole>1.07&&p.y>coast+.002){gl_FragColor=vec4(land,1.);return;}
    vec3 color=mix(vec3(.017,.278,.817),vec3(.10,.53,.983),smoothstep(-.02,.184,p.y));
    color=mix(color,vec3(.70,.863,.997),smoothstep(.081,.261,p.y));
    for(int k=0;k<9;k++){
       float i=float(k);
       color=cloud(color,p,vec2(.043+i*.278,.192+.009*sin(i*8.)),.30,.085,1.,.0023,.68);
    }
    color=cloud(color,p,vec2(.095,.052),.342,.18,0.,.0041,.36);
    color=cloud(color,p,vec2(.41,.072),.295,.16,0.,.0057,.26);
    color=cloud(color,p,vec2(.674,.12),.342,.15,1.,.0039,.56);
    color=cloud(color,p,vec2(.976,.121),.283,.167,0.,.005,.48);
    color=cloud(color,p,vec2(1.32,.039),.336,.163,1.,.0052,.38);
    color=cloud(color,p,vec2(1.724,.11),.347,.197,0.,.0044,.38);
    color=cloud(color,p,vec2(2.17,.072),.48,.164,1.,.0051,.38);
    float edge=max(.00082,fwidth(p.y)*.93);
    gl_FragColor=vec4(mix(color,land,smoothstep(-edge,edge,p.y-coast)*smoothstep(.80,1.065,hole)),1.);
 }`,
  });
  const layer = obj(scene, new T.PlaneGeometry(2, 2), m);
  layer.castShadow = layer.receiveShadow = layer.frustumCulled = false;
  layer.renderOrder = -400;
  return {
    layer,
    update(w: number, h: number, x: number, y: number, p: number, t: number) {
      u.windowUV.value.set(w, h, x, y);
      u.time.value = t;
      u.air.value = p * 0.021;
    },
  };
}

export function banks(scene: T.Scene, tex: Textures) {
  const garden = group(scene);
  const near = plain(0xffffff, { map: tex.bank, alphaTest: 0.57, side: T.DoubleSide });
  const back = plain(0xe6f0ff, { map: tex.bank, alphaTest: 0.55, side: T.DoubleSide });
  const pieces = [
    [9, 8, 598, 655],
    [628, 10, 620, 648],
    [10, 725, 606, 416],
    [635, 745, 613, 417],
  ];
  function plant(
    slot: number,
    x: number,
    bottom: number,
    z: number,
    w: number,
    h: number,
    a: number,
    flip = false,
    distant = false,
  ) {
    const [u, v, du, dv] = pieces[slot];
    const geo = crop(new T.PlaneGeometry(w, h), u / 1254, v / 1254, du / 1254, dv / 1254);
    const tree = obj(garden, geo, distant ? back : near, x, bottom + h * 0.5, z);
    tree.rotation.y = a;
    if (flip) tree.scale.x = -1;
  }
  // The bank turns into the inlet. Each layer has its own depth, so the
  // current, rocks and foliage stay attached during the sideways camera move.
  for (let j = 0; j < 23; j++) {
    const x = -43 + j * 3.17,
      z = -14.35 + Math.sin(j * 0.58) * 1.64;
    const h = 0.6 + 0.52 * rand();
    plant(3, x - 0.35, -0.17, z - 0.48, 4.67, h + 0.21, -0.12 + 0.21 * rand(), j % 2 === 1, true);
    plant(2, x, -0.086, z, 3.58 + rand() * 0.62, h, 0.21 * Math.sin(j), j % 3 === 1, true);
  }
  plant(0, -16.6, 0.2, -13.3, 3.6, 4.56, 0.17, false, true);
  plant(1, -20.2, 0.22, -12.8, 5.65, 3.84, -0.1, false, true);
  plant(1, -10.95, -0.145, -12.12, 3.88, 3.18, 0.18, true, true);
  plant(2, -11.13, -0.07, -11.62, 3.46, 0.93, -0.09, true, true);
  plant(0, -8.34, 0.13, -10.91, 3.04, 4.38, 0.06, true, true);
  plant(0, 10, 0.24, -8.14, 4.29, 6.31, 0.07, true, true);
  plant(1, 13.4, 0.43, -6.82, 6.55, 5.75, -0.1, false, true);
  plant(1, -7.24, 0.37, -5.64, 3.38, 3.18, 0.27);
  plant(3, -8.53, 0.35, -3.5, 2.91, 1.58, -0.21, true);
  plant(2, -9.868, -0.057, -2.31, 2.02, 1.087, 0.03);
  plant(2, -8.293, -0.04, -2.13, 1.58, 0.817, -0.16, true);
  plant(2, -6.56, -0.053, -1.77, 1.17, 0.699, -0.17);
  plant(3, 9.35, 1.058, 1.994, 2.28, 0.72, 0.06, true);
  plant(2, 0.535, -0.035, 2.68, 1.21, 0.586, -0.14);
  plant(2, 8.39, -0.044, 2.81, 1.66, 0.797, -0.04, true);
  consolidate(garden);
  for (const piece of garden.children) {
    piece.castShadow = piece.receiveShadow = false;
  }
}
