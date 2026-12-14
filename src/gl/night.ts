// The final trip starts inside the same book. Project the light from the
// actual mill windows so that it follows the building through camera moves.
import * as T from "three";
import { step, V } from "@/gl/mill/craft";
import type { Uniforms } from "@/gl/types";

export const duskShader = `
 uniform float evening,lampSize;
 uniform vec2 windows[4];
 vec3 festival(vec2 uv,vec3 c){
   float sky=smoothstep(.745,.985,uv.y);
   float river=1.-smoothstep(.03,.32,uv.y);
   float l=dot(c,vec3(.28,.57,.15));
   vec3 blue=mix(vec3(.052,.099,.235),vec3(.083,.19,.38),river);
   vec3 night=c*blue+vec3(.011,.017,.058)*l+vec3(.002,.004,.012);
   night+=vec3(.04,.017,.129)*sky;
   vec2 p=uv*vec2(aspect,1.);
   vec2 star=p*45.;
   vec2 seed=floor(star);
   float id=hash(seed);
   vec2 point=fract(star)-.19-.62*vec2(hash(seed-2.),hash(seed+3.1));
   float pulse=(.7+.3*cos(125.*id+seconds*2.9));
   float gleam=exp(-length(point)*29.);
   float crosslight=exp(-min(abs(point.y),abs(point.x))*82.-length(point)*10.);
   night+=vec3(1.,.94,.72)*(gleam+crosslight*.4)*step(.57,id)*pulse*sky*2.3;
   vec3 amber=vec3(1.,.438,.066);
   // Recessed lattice windows, two matching pools of light and the lantern
   // above the threshold. Preserve the original woodwork and criss-crosses.
   for(int i=0;i<4;i++){
     vec2 d=p-windows[i]*vec2(aspect,1.);
     vec2 extent=i==3?vec2(.004,.007):(i==2?vec2(.006,.021):vec2(.037,.024));
     extent*=lampSize;d.y+=d.x*.039;float b=max(abs(d.x)/extent.x,abs(d.y)/extent.y);
     float hot=1.-smoothstep(.79,1.06,b);
     float f=.92+.058*sin(seconds*3.6+float(i)*3.)+.02*cos(14.*seconds);
     vec3 colour=vec3(1.,.334,.062);
     vec3 warm=colour*(.07+clamp(c.r*4.-.27,0.,1.)+l*1.2);
     night+=f*(warm*hot+amber*.232*exp(-length(d)*(i==3?27.:22.)/lampSize));
     if(i==3)night+=amber*.086*exp(-length(d-vec2(0.,-.127))*11.);
   }
   float path=uv.x*aspect-windows[3].x*aspect-.024;
   float shimmer=noise2(p*vec2(39.,249.)-vec2(seconds*.7,seconds*2.));
   float spread=exp(-abs(path+shimmer*.07)*9.);
   night+=vec3(1.,.38,.054)*spread*smoothstep(.04,.22,uv.y)*(1.-smoothstep(.222,.256,uv.y))*(.117+1.6*pow(shimmer,5.));
   night+=vec3(.036,.15,.29)*smoothstep(.48,1.,l)*river;
   return night;
 }
`;

const shade = `
 varying vec2 coord;
 varying float fire,hue;
 void main(){
   vec2 p=coord;
   float l=length(p);
   float halo=exp(-5.7*l)+.14*exp(-2.55*l);
   float v=p.y*3.98;
   float u=abs(p.x)*5.46;
   float belly=1.-.327*v*v+.11*v;
   float s=abs(v);
   float r=max(s,u/max(.18,belly));
   float ant=min(.31,max(.008,fwidth(r)));
   float body=1.-smoothstep(.91-ant,1.+ant,r);
   float ribs=1.-.48*pow(.5+.5*cos(17.*v),12.);
   float silk=1.-.45*pow(.5+.5*cos(12.*u),8.);
   float weave=ribs*silk*(1.-smoothstep(.83,.94,s));
   vec3 flame=vec3(1.,.136,.008);
   vec3 shell=mix(vec3(1.,.095,.004),vec3(1.,.37,.018),hue);
   vec3 lit=mix(shell,vec3(1.,.995,.69),exp(-10.*length(p+vec2(0.,.141))));
   float edge=1.-smoothstep(.59,1.,l);
   vec3 c=flame*halo*.44+body*(lit*weave*1.64+vec3(.046,.018,.002));
   float rim=step(.858,s)*step(s,.995)*step(u,belly);
   vec3 hot=mix(c,vec3(.173,.027,.001),rim*.82);
   float alpha=fire*max(body,min(1.,halo*.86))*edge;
   gl_FragColor=vec4(hot,alpha);
   #include <colorspace_fragment>
 }
`;

// Transparent lanterns live in front of the valley painting in several
// depth planes. User-released lights have their own origins and lifetimes.
export function festival(
  scene: T.Scene,
  uniforms: Uniforms & { windows: T.IUniform<T.Vector2[]> },
) {
  const count = 89,
    free = 12;
  const geo = new T.PlaneGeometry(1, 1);
  const mesh = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      blending: T.NormalBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
     varying vec2 coord;
     varying float fire,hue;
     void main(){
       coord=uv*2.-1.;
       fire=instanceMatrix[2][2];hue=instanceMatrix[2][1];
       gl_Position=vec4((instanceMatrix*vec4(position.xy,0.,1.)).xy,0.,1.);
     }`,
      fragmentShader: shade,
    }),
    count,
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  mesh.visible = false;
  scene.add(mesh);
  const m = new T.Matrix4(),
    lights: { x: number; y: number; t: number }[] = [];
  let index = 0;
  const places = [
    [4.86, 5.39, 0.393],
    [6.55, 5.39, 0.393],
    [2.32, 5.43, 0.13],
    [4.44, 3.45, 0.14],
  ].map((p) => V(...p));
  const pt = V();
  const rnd = (i: number) => Math.abs(Math.sin(i * 91.202 + 3.32) * 456.007) % 1;
  return {
    launch(x: number, y: number, t: number) {
      lights[index++ % free] = { x, y, t };
    },
    update(cam: T.PerspectiveCamera, t: number, amount: number, still: boolean) {
      uniforms.evening.value = amount;
      mesh.visible = amount > 0.001;
      if (!mesh.visible) {
        lights.length = 0;
        return;
      }
      const aspect = cam.aspect;
      uniforms.lampSize.value = Math.min(1, (18.2 * aspect) / 20.3);
      places.forEach((origin, i) => {
        pt.copy(origin).project(cam);
        uniforms.windows.value[i].set(0.5 + pt.x * 0.5, 0.5 + pt.y * 0.5);
      });
      let total = 0;
      for (let i = 0; i < count; i++) {
        const local = i >= count - free;
        const press = lights[i - count + free];
        if (local && !press) continue;
        const range = rnd(i * 3 + 12.4) ** 3;
        const age = local
          ? (t - press.t) / 6
          : (rnd(i) + (still ? 0 : t) * (0.022 + range * 0.024)) % 1;
        if (age > 1) continue;
        const heading = local ? press.x : 2.37 * (rnd(i + 2.7) - 0.5);
        const drift = still ? 0 : (0.018 + 0.064 * range) * Math.sin(t * 0.43 + i * 2) + 0.1 * age;
        const x = heading + drift * (local ? step(0, 0.31, age) : 1);
        const y = local ? press.y + age * 1.7 : 1.43 * age - 0.24 + 0.17 * rnd(i + 1);
        const r = local ? 0.52 + 0.1 * age : 0.041 + 0.211 * range;
        const tilt = still ? 0 : 0.141 * Math.sin(i * 1.8 + t * 0.94);
        const a = local ? 1 : step(0, 0.31, age) * (0.68 + 0.26 * range);
        const k = amount * a * step(1, 0.85, age);
        const cos = Math.cos(tilt) * r,
          sin = Math.sin(tilt) * r;
        m.set(cos / aspect, -sin / aspect, 0, x, sin, cos, rnd(i - 1.1), y, 0, 0, k, 0, 0, 0, 0, 1);
        mesh.setMatrixAt(total++, m);
      }
      mesh.count = total;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
