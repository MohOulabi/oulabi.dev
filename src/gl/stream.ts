import * as T from "three";
import type { StoryControls } from "@/bridges/workshop";
import { portraitShader } from "@/gl/acting";
import { drawing } from "@/gl/drawing";
import { obj, PI, V } from "@/gl/mill/craft";
import { duskShader, festival } from "@/gl/night";
import type { Cue, Textures } from "@/gl/types";
import { fieldShader } from "@/gl/valley/field";
import { survey } from "@/gl/valley/meadow";
import { millView } from "@/gl/valley/mill-view";
import { workshop } from "@/gl/workshop/workshop";

const noise = `
 float hash(vec2 p) {
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float noise2(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
`;
export function river(scene: T.Scene, tex: Textures, sky: T.Object3D) {
  const reflection = new T.WebGLRenderTarget(768, 448, { depthBuffer: true });
  const uniforms = {
    image: { value: tex.valley },
    mirror: { value: reflection.texture },
    res: { value: new T.Vector2() },
    t: { value: 0 },
    pivot: { value: new T.Vector2(-2.87, 0.568) },
    hit: { value: new T.Vector3(100, 100, -10) },
    fly: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: true,
    vertexShader: `varying vec3 p;
 void main(){
  vec4 pos=modelMatrix*vec4(position,1.);
  p=pos.xyz; gl_Position=projectionMatrix*viewMatrix*pos;
 }`,
    fragmentShader: `uniform sampler2D image,mirror;
 uniform float t,fly; uniform vec2 pivot,res;uniform vec3 hit;varying vec3 p;
 ${noise}
 void main(){
   vec2 uv=gl_FragCoord.xy/res;
   vec2 q=p.xz;
   vec2 local=q-pivot;
   float d=length(local*vec2(1.,.66));
   float a=length(q-hit.xy);
   float dt=t-hit.z;
   float splash=exp(-8.*abs(a-dt*1.96))*max(0.,1.-dt*.46);
   float chop=sin(a*34.-dt*62.)*splash;
   float ripple=sin(d*18.-t*7.7)*exp(-d*.51);
   vec2 u=q*vec2(1.48,3.8);
   float f=noise2(u+vec2(t*.61,-t*1.06));
   float g=noise2(u*2.3+vec2(t*1.3,t*.25)+f*.98);
   float eddies=noise2(u*.31-t*.22);
   vec2 warp=vec2(g-.5,f-.5)*(.7+eddies*.75)+vec2(.47*ripple+chop,.58*ripple+chop);
   vec2 pt=vec2(q.x*.043+q.y*.016-.014*t+warp.x*.009, q.y*.16-t*.026+warp.y*.061);
   pt=abs(fract(pt*.5)*2.-1.);
   vec3 base=texture2D(image,vec2(.008+.98*pt.x,.01+.206*pt.y)).rgb;
   base*=.82+eddies*.42;
   vec2 mv=vec2(uv.x,1.-uv.y)+warp*vec2(.012,.077);
   vec4 r=texture2D(mirror,clamp(mv,.003,.997));
   float near=1.-smoothstep(.85,2.95,length(local*vec2(.7,.9)));
   vec3 colour=mix(base,r.xyz*vec3(.61,.86,.97)+vec3(.005,.044,.062),r.a*.81);
   colour=mix(colour,vec3(.004,.075,.112),near*.4);
   float glint=smoothstep(.8,.92,g+f*.101)*smoothstep(.23,.76,f);
   colour+=vec3(.85,1.0,1.0)*glint*(.18+.86*eddies);
   float foam=(sin(d*17.-t*8.+g*2.4)*.48+.51)*.37+g*.46+f*.33;
   colour=mix(colour,vec3(.77,.98,1.),smoothstep(.58,.9,foam)*near);
   colour+=vec3(.67,.9,1.)*(smoothstep(.38,.82,splash)*(.55+g*.6)+smoothstep(.64,.8,foam)*exp(-abs(d-1.23)*4.)*.51);
   float wetwall=length(max(abs(q-vec2(-2.87,2.18))-vec2(.63,.48),0.));
   float lip=length(max(abs(q-vec2(15.,1.41))-vec2(14.70,1.21),0.));
   float steps=length(max(abs(q-vec2(6.64,3.86))-vec2(1.1,1.15),0.));
   float farbank=length(max(abs(q-vec2(-7.74,-3.55))-vec2(2.97,1.26),0.));
   float contact=min(min(lip,wetwall),min(steps,farbank));
   colour*=.54+.46*smoothstep(.00,.43,contact+g*.08);
   float ring=abs(contact-.08-.058*sin(8.*q.x+4.5*t)-.069*f);
   colour+=vec3(.47,.89,.84)*(1.-smoothstep(.003,.036,ring))*(.073+.496*g);
   // The line of boulders is a physical bank, running across the rear
   // of the scene. Carry the moving water right into it.
   float shore=-14.35+sin((q.x+43.)*.58/3.17)*1.64;
   float relative=q.y-shore;
   colour=mix(colour,vec3(.013,.128,.177)+colour*.26,(1.-smoothstep(.09,2.19,relative))*.77);
   float alpha=smoothstep(-.46,.09,relative);
   gl_FragColor=vec4(colour,alpha);
 }`,
  });
  const pool = obj(scene, new T.PlaneGeometry(135, 100), mat, 0, 0, 20);
  pool.rotation.x = -PI / 2;
  pool.castShadow = pool.receiveShadow = false;
  pool.renderOrder = -1;
  const mirrorCam = new T.PerspectiveCamera();
  return {
    reflection,
    pool,
    resize(w: number, h: number) {
      uniforms.res.value.set(w, h);
      reflection.setSize(Math.round(w * 0.45), Math.round(h * 0.45));
    },
    touch(x: number, y: number, clock: number) {
      uniforms.hit.value.set(x, y, clock);
    },
    show(
      renderer: T.WebGLRenderer,
      cam: T.PerspectiveCamera,
      look: T.Vector3,
      clock: number,
      skip: boolean,
    ) {
      uniforms.t.value = clock;
      if (skip) return;
      mirrorCam.copy(cam);
      mirrorCam.position.y = -cam.position.y;
      mirrorCam.lookAt(look.x, -look.y, look.z);
      sky.visible = false;
      pool.visible = false;
      renderer.setRenderTarget(reflection);
      renderer.setClearColor(0x001227, 0);
      renderer.render(scene, mirrorCam);
      pool.visible = true;
      sky.visible = true;
    },
  };
}
export function finish(gl: T.WebGLRenderer, rotor: T.Group, tex: Textures, silk: T.Object3D) {
  const mill = millView(gl, rotor, silk);
  const map = survey(tex);
  const diagram = drawing(rotor);
  const draft = new T.WebGLRenderTarget(4, 4, { samples: 4, depthBuffer: true });
  const target = new T.WebGLRenderTarget(8, 8, { samples: 2, depthBuffer: true });
  const scene = new T.Scene(),
    _cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const u = {
    ...map.uniforms,
    evening: { value: 0 },
    lampSize: { value: 1 },
    flight: { value: 0 },
    windows: { value: Array.from({ length: 4 }, () => new T.Vector2()) },
    machine: { value: mill.texture },
    plan: { value: draft.texture },
    maker: { value: tex.maker },
    gaze: { value: 0 },
    aspect: { value: 1 },
    timeline: { value: 0 },
    frame: { value: target.texture },
    size: { value: new T.Vector2() },
    ink: { value: 0 },
    focal: { value: new T.Vector2() },
    radius: { value: 1 },
  };
  const room = workshop(gl, tex, map, u, noise);
  const lights = festival(scene, u);
  const shader = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D frame,plan,maker;uniform float gaze,aspect,timeline;
 varying vec2 at;
 uniform vec2 size,focal;
 uniform float ink,radius;
 ${noise}
 ${portraitShader}
 ${fieldShader}
 ${duskShader}
 float grey(vec2 uv){return sqrt(dot(texture2D(frame,uv).rgb,vec3(.24,.62,.14)));}
 void main(){
   vec2 screen=at*size;
   vec2 px=1./size;
   vec3 color=texture2D(frame,at).rgb;
   float grain=hash(screen)-.5;
   vec2 v=at-vec2(.5);
   float center=dot(v,v);
   float gray=dot(color,vec3(.2126,.7152,.0722));
   color=mix(vec3(gray),color,1.075);
   color*=1.045-.48*center;
   color+=vec3(.005,.009,.014)*max(0.,1.-gray*3.);
   vec2 dx=vec2(px.x*.76,0.),dy=vec2(0.,px.y*.76);
   float left=grey(at-dx),right=grey(at+dx),top=grey(at+dy),bottom=grey(at-dy);
   float edge=length(vec2(left-right,top-bottom));
   color*=1.-.30*smoothstep(.20,.51,edge);
   if(ink>.001&&timeline<2.59){
     vec2 pos=at;
     float tide=pos.x+.20*pos.y+.091*noise2(pos*8.)+.026*noise2(pos*43.)+.021*grain+ink*1.57-1.36;
     float wet=smoothstep(-.05,.17,tide);
     vec2 q=screen-focal;
     q.x*=aspect*size.y/size.x;
     vec2 scale=q/vec2(radius);
     float e=length(scale);
     float lines=min(abs(e-1.077),abs(e-1.24));
     float circles=(1.-smoothstep(.32,1.3,lines*radius));
     float axis=1.-smoothstep(.08,1.,min(abs(q.x),abs(q.y)));
     float guides=max(axis,circles)*.34*(1.-smoothstep(.90,1.67,e));
     vec2 grid=abs(fract((q+.5)/36.)-.5)*36.;
     guides+=.081*(1.-smoothstep(.0,.7,min(grid.x,grid.y)));
     float wash=smoothstep(.0,.5,tide);
     float edges=clamp(smoothstep(.04,.44,edge)*1.08+guides,0.,1.);
     vec3 dye=vec3(.012,.062,.16),stock=vec3(.975,.957,.913);
     vec3 pig=mix(stock,vec3(.43,.68,.88),pow(1.-min(gray,1.),3.)*.55);
     pig=mix(pig,dye,edges*(.8+.2*grain));
     float scarlet=step(.08,color.r-color.g*1.75)*step(.38,color.r);
     color=mix(color,pig,wet*(1.-scarlet*.85));
   }
   if(timeline>1.32){
      float reveal=smoothstep(1.373,1.49,timeline);
      float settle=smoothstep(1.407,1.81,timeline);
      vec3 paper=vec3(.957,.947,.898)+.016*noise2(screen*.004)+.022*noise2(screen*.21)-.072*center;
      vec2 grid=abs(fract((screen+.5)/32.)-.5)*32.;
      paper-=.036*(1.-smoothstep(.1,1.,min(grid.x,grid.y)));
      float clear=1.-smoothstep(.32,.59,distance(at,aspect<.87?vec2(.53,.22):vec2(.82,.48)));
      paper+=.031*(1.-smoothstep(.1,1.,min(grid.x,grid.y)))*clear;
      color=mix(color,paper,(.948+.052*clear)*settle);
      if(timeline>2.18)color=surveyColor(vec2(at.x,1.-at.y),paper);
      vec4 planInk=texture2D(plan,at);
      // Ink overtakes the model along a broken brush edge, avoiding two
      // semitransparent sets of spokes when the wheel returns to its mill.
      if(timeline>2.36){
        float wetWheel=(timeline-2.427)*16.+(at.y-.33)*.8+.46*(noise2(at*21.)-.5)+.12*grain;
        planInk*=1.-smoothstep(-.045,.045,wetWheel);
      }
      float shade=1.-smoothstep(.07,.38,planInk.r);
      float hatch=(1.-smoothstep(.0,1.2,abs(mod(screen.x+screen.y*.85,5.)-2.5)))*.105;
      planInk.rgb=mix(planInk.rgb,planInk.rgb*vec3(.98,.958,.898),.47*settle);
      planInk.rgb*=1.-hatch*shade;
      color=color*(1.-reveal*planInk.a)+reveal*planInk.rgb;
      // Keep the illustration at its native 2:3 aspect, with the pen as the first ink mark.
      float hello=smoothstep(1.57,1.995,timeline);
      float turnPage=smoothstep(2.03,2.325,timeline);
      float portrait=1.-smoothstep(.78,1.18,aspect);
      float width=mix(min(.57,aspect*.353),min(.378,aspect*.79),portrait);
      vec2 off=vec2((1.-at.x)*aspect,at.y);
      float inset=mix(.032,.076,portrait)*aspect;
      off.x-=inset-turnPage*width*(1.15-.31*portrait);
      off.y+=turnPage*width*portrait*1.65;
      off.y+=.056;
      off.x+=width*(1.-hello)*.086;
      off.y+=width*(1.-hello)*.102;
      vec2 uv=vec2(1.-off.x/width,off.y/(1.5*width));
      if(timeline<2.41&&uv.x>.0&&uv.x<1.&&uv.y>0.&&uv.y<1.){
        vec4 portraitColor=drawMaker(uv,log2(1024./(size.y*width)));
        float pen=distance(uv*vec2(.72,1.),vec2(.199,.421));
        float stroke=hello*1.128-pen+.126*noise2(uv*8.)+.08*noise2(uv*42.)+.021*grain-.249;
        float fluid=smoothstep(-.086,.026,stroke);
        float lineInk=1.-smoothstep(.32,.69,dot(portraitColor.rgb,vec3(.21,.65,.14)));
        vec3 celPaint=mix(mix(paper,vec3(.017,.084,.16),lineInk*.81),portraitColor.rgb,fluid);
        color=mix(color,celPaint,smoothstep(.18,.93,portraitColor.a)*smoothstep(-.165,-.06,stroke));
      }
   }
   if(evening>.001)color=mix(color,festival(at,color),evening);
   color+=grain*.037*sqrt(max(color,vec3(0.)));
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
 }`,
  });
  obj(scene, new T.PlaneGeometry(2, 2), shader);
  return {
    scenes: [scene, diagram.scene, room.scene, mill.scene],
    targets: [target, draft, mill.target],
    target,
    attach(request: () => void, cue: Cue, controls: StoryControls) {
      map.attach(request, cue, controls.signal);
      room.attach(request, cue, controls);
    },
    trace: map.trace,
    launch: lights.launch,
    returnHome(
      cam: T.PerspectiveCamera,
      time: number,
      flight: number,
      amount: number,
      still: boolean,
    ) {
      u.flight.value = flight;
      lights.update(cam, time, amount, still);
    },
    resize(w: number, h: number, samples: number) {
      draft.samples = samples === 0 ? 2 : 4;
      draft.setSize(w, h);
      target.samples = samples;
      target.setSize(w, h);
      u.size.value.set(w, h);
    },
    show(
      cam: T.PerspectiveCamera,
      k: number,
      at: number,
      time: number,
      look: T.Vector3,
      mx: number,
      my: number,
      cel: number,
      w: number,
      h: number,
      reduced: boolean,
      paused: boolean,
    ) {
      u.aspect.value = w / h;
      const hub = map.position(at, time, w, h, reduced, paused);
      if (at > 2.18 && at < 6.32) mill.render(time);
      if (at > 1.32 && at < 2.58) {
        diagram.update(at, cam, time, look, mx, my, hub);
        gl.setClearColor(0x000000, 0);
        gl.setRenderTarget(draft);
        gl.render(diagram.scene, cam);
      }
      u.timeline.value = at;
      u.gaze.value = cel;
      const c = V(-2.87, 2.96, 1.4).project(cam),
        b = V(-2.87, 6.11, 1.4).project(cam);
      u.focal.value.set((c.x + 1) * 0.5 * u.size.value.x, (1 + c.y) * 0.5 * u.size.value.y);
      u.radius.value = Math.abs(c.y - b.y) * 0.5 * u.size.value.y;
      u.ink.value = k;
      if (at >= 4.4) room.show(at, time, w, h, mx, my, reduced, paused);
      else {
        room.hide();
        gl.setRenderTarget(null);
        gl.render(scene, cam);
      }
    },
  };
}
