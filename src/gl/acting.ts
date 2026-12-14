// One complete illustration. The maker looks across to the wheel and then
// meets the reader's eyes. Repeated invitations extend that moment.
const duration = 10.2;
const delay = 1.42;
function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
export function expression(clock: number, arrive: number | null, greet: number, paused: boolean) {
  if (arrive === null) return 0;
  const t = ((clock - Math.max(arrive, greet)) % duration) - (greet >= arrive ? 0 : delay);
  if (paused) return greet >= arrive ? 1 : 0;
  return ease(t / 0.22) * (1 - ease((t - 3.56) / 0.27));
}

// Eyelid curves in the drawing's pixel coordinates, enlarged 5x here to
// make the landmarks easier to read. The fixed eyelids clip each iris.
// A shared angular target keeps the pupils aligned as the gaze travels.
export const portraitShader = `
vec3 gazeInk(vec2 p,vec3 pigment,bool left,float span) {
  vec2 q=(p-vec2(382.,206.))*5.;
  float x=q.x-(left?366.:887.);
  float top=left ? 235.+.0049*x*x+.000008*x*x*x : 212.+.0036*x*x+.000005*x*x*x;
  float bottom=left ? 308.-.0008*x*x-.03*x : 282.-.00153*x*x-.059*x;
  float lid=min(q.y-top,bottom-q.y);
  float corner=left ? min(q.x-273.,469.-q.x) : min(q.x-786.,990.-q.x);
  float region=smoothstep(-1.5,4.5,lid)*smoothstep(0.,11.,corner);
  if(region<=0.)return pigment;
  float portrait=1.-smoothstep(.78,1.18,aspect);
  float turn=(1.-gaze)*mix(.455,.325,portrait);
  float rise=(1.-gaze)*mix(-.072,.105,portrait);
  vec2 ref=left?vec2(379.,267.):vec2(898.,237.);
  vec2 eye=q-ref+vec2(sin(turn),sin(rise))*87.;
  eye.x/=cos(turn);
  float d=length(eye);
  float a=smoothstep(0.,47.,q.y-top);
  float b=smoothstep(0.,46.,corner);
  vec3 white=mix(vec3(.325,.122,.069),vec3(.788,.61,.51),b)*mix(.27,.96,a);
  vec3 brown=mix(vec3(.023,.009,.006),vec3(.187,.073,.026),smoothstep(-22.,34.,eye.y));
  brown*=.92+.08*cos(atan(eye.y,eye.x)*23.);
  brown=mix(brown,vec3(.017,.006,.004),smoothstep(39.,49.,d));
  brown*=mix(.43,1.,a);
  brown=mix(vec3(.005,.003,.004),brown,smoothstep(17.,25.,d));
  brown+=vec3(1.,.89,.734)*(1.-smoothstep(2.,10.,length(eye-vec2(13.,-9.))));
  brown+=vec3(.266,.19,.16)*(1.-smoothstep(2.,8.,length(eye-vec2(-13.,-13.))));
  vec3 eyeColor=mix(white,brown,1.-smoothstep(49.-span,49.+span,d));
  // Let the original brushwork show in full on eye contact.
  return mix(pigment,eyeColor,region*(1.-smoothstep(.82,1.,gaze)));
}

vec4 drawMaker(vec2 uv,float lod) {
  vec2 p=vec2(uv.x,1.-uv.y)*vec2(1024.,1536.);
  vec4 art=textureLod(maker,uv,lod);
  art.a=smoothstep(.32,.81,art.a);
  if(gaze<1.&&p.x>421.&&p.x<590.&&p.y>243.&&p.y<272.){
    float fp=exp2(lod);
    vec3 ink=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 h=vec2(i%2,i/2)*.5-.25;
      ink+=gazeInk(p+h*fp,art.rgb,p.x<488.,max(2.2,fp*1.3));
    }
    art.rgb=.25*ink;
  }
  return art;
}
`;
