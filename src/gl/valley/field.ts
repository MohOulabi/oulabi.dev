// The plan and the painted view share a coordinate system. The wash, marks,
// mill worker and her contact shadows are all evaluated in those coordinates.
export const fieldShader = `
uniform sampler2D field,runner;
uniform vec4 sheet,foot;
uniform float seconds;
uniform sampler2D machine, track;
uniform float repose, facing;uniform sampler2D rest;uniform vec2 cargo;
uniform vec2 arrival;
vec2 toUV(vec2 p){return vec2(p.x/1671.,1.-p.y/941.);}
uniform sampler2D town,wagon;
uniform vec4 townspeople[6],crop[6];
// Cast the same ink wash over the walking figures as over the street.
// No painted residents remain underneath them. All measurements are in
// survey coordinates, so the townspeople share the map's zoom and translation.
vec3 townsfolk(vec3 c,vec2 p,float px,float keep){
  if(p.x<733.||p.x>1468.||p.y<44.||p.y>891.)return c;
  if(p.x<1250.&&p.y>182.&&p.y<548.)return c;
  for(int i=0;i<6;i++){
    if(i==5&&p.y>182.)continue;
    if(i<5&&p.y<188.)continue;
    vec4 actor=townspeople[i];
    vec2 d=p-actor.xy;
    if(abs(d.x)>38.||d.y< -56.||d.y>18.)continue;
    vec2 local=d/vec2(actor.z,abs(actor.z));
    vec4 box=crop[i];
    bool side=box.w<220.;
    float height=i==0?(side?5.:16.):3.9;
    float span=i==0?(side?34.:19.):9.;
    float shadow=length((d-vec2(-3.,.8))/vec2(span,height));
    float amount=actor.w*smoothstep(2.49,2.69,timeline);
    // Painted foliage in front of the alley and the foreground bend
    // occludes each passing body, including the shadow on the paving.
    if((p.x<903.&&p.y>758.)||(p.x<984.&&p.y<141.)){
      vec3 leaf=texture2D(field,toUV(p)).rgb;
      amount*=1.-smoothstep(.015,.102,leaf.g-leaf.b);
    }
    if(p.x>1398.&&p.y<286.){
      amount*=1.-smoothstep(1405.,1428.,p.x);
    }
    if(p.x>1290.&&p.y<264.&&i==0){
      float canopy=237.+(p.x-1340.)*.38;
      amount*=smoothstep(canopy-5.,canopy+11.,p.y);
    }
    if(p.x>1110.&&p.y<145.&&i==5){
      vec3 fabric=texture2D(field,toUV(p)).rgb;
      amount*=1.-smoothstep(.11,.34,fabric.r-fabric.g);
    }
    c*=1.-(.24+.32*keep)*amount*(1.-smoothstep(.0,1.15,shadow));
    if(abs(local.x)>box.z||local.y< -box.w||local.y>(i==0?77.:9.))continue;
    vec2 dimensions=i==0?vec2(1774.,887.):vec2(1254.);
    vec2 st=(box.xy+local)/dimensions;
    st.y=1.-st.y;
    float lod=max(0.,log2(px/abs(actor.z)));
    vec4 sprite=i==0?textureLod(wagon,st,lod):textureLod(town,st,lod);
    float a=smoothstep(.11,.79,sprite.a);
    vec3 dye=sprite.rgb/max(.70,sprite.a);
    float l=dot(dye,vec3(.26,.65,.09));
    vec3 colours=mix(l*vec3(.82,.95,1.09),dye,.71);
    vec3 wash=mix(vec3(.024,.075,.137),vec3(.97,.945,.856),smoothstep(.056,.58,l));
    c=mix(c,mix(wash,colours,keep)*.82,a*amount*(.81+.18*keep));
  }
  return c;
}
// A standing wave off the lip, streamers of foam on the face and
// diverging ripples in the pool below. Each fall has its own grade.
vec3 cascade(vec2 p,vec2 crest,vec2 run,float width,float rate,vec3 c) {
  vec2 d=p-crest;
  float v=d.y/run.y;
  float x=d.x-run.x*v;
  if(v<-.28||v>1.62||abs(x)>1.42*width)return c;
  float age=seconds*rate;
  float lane=x/width;
  float w=1.-smoothstep(.42,1.03,abs(lane));
  float fall=smoothstep(-.17,.08,v)*(1.-smoothstep(.88,1.18,v));
  float flow=age-sqrt(max(.001,v+.2))*7.;
  float film=noise2(vec2(x*.39+v*.67,flow));
  float sparkle=noise2(vec2(x*.66,flow*2.2));
  float glass=.68*smoothstep(.35,.91,film)+.45*smoothstep(.57,.97,sparkle);
  float pool=length(vec2(lane,(v-1.)*3.6));
  float spray=smoothstep(.32,.92,noise2(p*.19-vec2(1.,age*1.4)))*(1.-smoothstep(.15,1.39,pool));
  float rim=pow(.5+.5*sin(pool*28.-age*2.5+film*3.),5.)*(1.-smoothstep(.46,1.4,pool));
  c=mix(c,vec3(.018,.24,.39),.37*w*fall*(1.-film));
  return c+vec3(.78,1.,1.16)*(w*fall*glass+.87*spray+.42*rim);
}
vec3 mechanism(vec3 c,vec2 p,vec2 uv){
  if(p.x<190.||p.x>470.||p.y<490.||p.y>900.)return c;
  // The banner hangs from the painted finial. The distant bank shows
  // through behind the fork tips and between waves of silk.
  if(p.x<422. && p.y>557. && p.y<656.){
    float seam=p.y-(571.+(420.-p.x)*.429);
    float banner=smoothstep(.023,.17,c.r-max(c.b,c.g*.93));
    float mask=smoothstep(231.,249.,p.x)*(1.-smoothstep(15.,26.,abs(seam)));
    c=mix(c,texture2D(field,toUV(p-vec2(1.,37.))).rgb,banner*mask);
  }
  vec4 wheel=texture2D(machine,vec2((p.x-190.)/280.,(900.-p.y)/410.));
  vec2 hub=p-vec2(300.,747.);
  float shadow=1.-smoothstep(93.,103.,length(vec2(hub.x/.472,(hub.y-hub.x*.84)/.896)));
  c=mix(c,vec3(.018,.021,.029),shadow*.94);
  c=c*(1.-wheel.a)+wheel.rgb*vec3(.94,.92,1.);
  // The dressed stone bearing is in front of the axle.
  if(p.y>721.&&p.y<823.&&p.x>263.&&p.x<318.){
    vec2 r=p-vec2(294.,770.);
    float support=1.-smoothstep(-.5,.7,max(abs(r.x+1.)-(r.y< -14.?13.:19.),max(-r.y-44.+abs(r.x)*.35,r.y-46.+abs(r.x)*.37)));
    c=mix(c,texture2D(field,uv).rgb,support);
  }
  if(p.x>288.&&p.y>620.){
    // Streams leave each descending bucket, then accelerate vertically.
    vec2 a=p-vec2(327.,742.);
    float yy=clamp(a.y/107.,-.99,.50);
    float arc=53.7*sqrt(max(.0,1.-yy*yy))+21.*yy;
    float u=a.x-arc;
    float v=a.y+106.;
    float film=(1.-smoothstep(13.,26.,abs(u)))*smoothstep(-3.,23.,v)*(1.-smoothstep(200.,228.,v));
    float wave=seconds*4.37;
    float wet=noise2(vec2(.5*u, v*.052-wave));
    float splinters=noise2(vec2(u*.94,v*.15-wave*2.9));
    float fall=smoothstep(.18,.91,wet)*(.29+.84*splinters);
    c=mix(c,vec3(.039,.26,.47),film*.47);
    c+=vec3(.52,.76,1.)*film*fall*(.44+.66*smoothstep(74.,183.,v));
    c=cascade(p,vec2(387.,803.),vec2(2.,52.),29.,6.2,c);
  }
  return c;
}

vec4 worker(vec2 uv,float f) {
  vec2 cell=vec2(mod(f,4.),floor(f/4.));
  vec3 c=texture2D(runner,vec2((cell.x+uv.x)*.25,1.-(cell.y+uv.y)*.5)).rgb;
  float spill=clamp(c.g-max(c.r,c.b),0.,1.);
  float alpha=1.-smoothstep(.045,.865,spill);
  c.g=min(c.g,max(c.r,c.b)*.89+.003);
  return vec4(c/max(.43,1.-spill),alpha);
}
// The faint sepia and cool ink in the stalls extend over the delivery.
vec3 parcel(vec3 c,vec2 p,vec2 origin,float width,bool apples,float opacity,float wash){
   vec2 d=(p-origin)/width;
   if(opacity<=0.||abs(d.x)>.71||d.y< -1.36||d.y>.22)return c;
   vec2 anchor=apples?vec2(1329.,815.):vec2(1317.,375.);
   vec2 ip=anchor+d*(apples?301.:232.);
   vec4 art=texture2D(rest,vec2(ip.x/1774.,1.-ip.y/887.));
   float a=smoothstep(.16,.87,art.a);
   vec3 pigment=art.rgb/max(.6,art.a);
   float l=dot(pigment,vec3(.26,.65,.09));
   vec3 colour=mix(vec3(.056,.087,.126),vec3(.94,.86,.70),smoothstep(0.,.59,l));
   colour=mix(colour,pigment,.32+.38*wash);
   float shade=1.-smoothstep(.01,.57,length((d+vec2(.07,.036))*vec2(1.,3.45)));
   c*=1.-.33*shade*opacity;
   return mix(c,colour,a*opacity*.92);
}
vec3 footfall(vec3 c,vec2 p){
  if(cargo.x>0.){
    float wash=arrival.y;
    c=parcel(c,p,vec2(1207.-19.*cargo.y,187.-6.*cargo.y),15.,false,cargo.x,wash);
    c=parcel(c,p,vec2(1208.,190.),17.,true,cargo.x*cargo.y,wash);
  }
  vec2 r=p-foot.xy;
  float size=mix(33.7,39.6,smoothstep(133.,812.,foot.y));
  r.x*=facing;
  float f=foot.w;
  float lift=cos(f*1.570796)*.75;
  vec2 local=(r+vec2(0.,lift))/size+vec2(.556,.916);
  if(repose>.5){
    // A separate standing cel. Anchor both boots while the shoulder
    // and basket rise together. Keep the scarf in the meadow wind.
    local=r/(size*.919)+vec2(.574,.982);
    float chest=1.-smoothstep(.45,.85,local.y);
    float breath=.5+.5*sin(1.92*seconds+.24*sin(seconds*.61));
    local.y+=.014*chest*breath;
    local.x+=.004*chest*sin(seconds*1.92-.88);
    float ribbon=(1.-smoothstep(.16,.544,local.x))*(1.-smoothstep(.241,.301,local.y));
    local.y+=ribbon*(.043*sin(local.x*14.+seconds*3.55)+.026*sin(seconds*2.2+local.x*18.));
  }
  float enter=smoothstep(2.79,2.97,timeline);
  float shade=1.-smoothstep(.23,1.,length((r-vec2(1.,.8))/vec2(9.3,3.)));
  vec2 l=vec2(dot(r,vec2(-.87,.49)),dot(r,vec2(.49,.87)));
  shade+=.42*(1.-smoothstep(.3,1.,length((l-vec2(12.,0.))/vec2(20.,7.8))));
  c*=1.-.69*enter*min(shade,1.);
  if(enter>0.&&min(local.x,local.y)>0.&&max(local.x,local.y)<1.){
    vec4 w=repose>.5?texture2D(rest,vec2(.5*local.x,1.-local.y)):worker(local,f);
    if(repose>.5){w.rgb/=max(.66,w.a);w.a=smoothstep(.11,.83,w.a);}
    c=mix(c,w.rgb*vec3(1.,.96,.91),w.a*enter);
    if(cargo.y>0.&&cargo.x<1.){
      vec2 apples=(local-vec2(.53,.26))*vec2(2.62,4.25);
      if(abs(apples.x)<.46&&abs(apples.y)<.45){
        vec2 fresh=vec2(1326.,662.)+apples*vec2(235.,107.);
        vec4 load=texture2D(rest,vec2(fresh.x/1774.,1.-fresh.y/887.));
        float edge=1.-smoothstep(.21,.46,length(apples));
        c=mix(c,load.rgb,load.a*edge*cargo.y*(1.-cargo.x)*.93);
      }
    }
  }
  return c;
}
// Fine broken contour lines and sparse sloping pen hatching.
float luminanceAt(vec2 uv){
  return sqrt(dot(texture2D(field,uv).rgb,vec3(.24,.67,.09)));
}
vec3 surveyColor(vec2 page,vec3 stock){
  vec2 p=sheet.xy+page*sheet.zw;
  vec2 texSize=vec2(1671.,941.);
  vec2 uv=vec2(p.x/1671.,1.-p.y/941.);
  float px=sheet.z/size.x;
  float end=smoothstep(3.79,4.25,timeline);
  float close=smoothstep(2.85,3.35,timeline)*(1.-smoothstep(3.58,4.14,timeline));
  float dry=noise2(p*.024)*.7+noise2(p*.122)*.3;
  vec2 bounds=min(p,texSize-p);
  float limit=min(bounds.x,bounds.y);
  float portrait=1.-smoothstep(.76,1.41,aspect);
  float reach=length((p-vec2(315,740))*vec2(1.,1.07));
  float dip=noise2(p*.006)*.65+dry*.35;
  float tide=(timeline-2.244)*4080.-reach+295.*(dip-.46);
  float advance=smoothstep(-50.,85.,tide)*smoothstep(2.265,2.348,timeline);
  if(limit<0.||advance==0.)return stock;

  vec3 paint=texture2D(field,uv).rgb;
  // Water follows the bend in the gorge. The roof tiles share the river's
  // blues, so confine the moving strands to the course of the river.
  float channel=clamp(505.-.74*p.y,90.,510.)+max(0.,p.y-740.)*1.84;
  float water=(1.-smoothstep(80.,193.,abs(p.x-channel)))*smoothstep(.027,.22,min(paint.g,paint.b)-paint.r);
  if(water>0.){
    float along=p.x-channel;
    vec2 current=vec2(along*.08,p.y*.163-seconds*3.88);
    float gleam=noise2(current+.6*noise2(p*.12));
    float glint=noise2(current*vec2(2.45,.94)-vec2(.4,seconds*.82));
    paint=mix(paint,vec3(.015,.18,.235),water*(1.-glint)*.52);
    paint+=water*smoothstep(.57,.927,gleam*.45+glint*.59)*vec3(.48,.79,.93);
  }
  if(p.x<553.){
    paint=cascade(p,vec2(408.,149.),vec2(-25.,42.),67.,5.2,paint);
    paint=cascade(p,vec2(352.,183.),vec2(-19.,60.),56.,5.59,paint);
    paint=cascade(p,vec2(388.,205.),vec2(-29.,59.),59.,6.3,paint);
    paint=cascade(p,vec2(204.,428.),vec2(-19.,44.),62.,5.6,paint);
    paint=cascade(p,vec2(320.,305.),vec2(-20.,43.),24.,5.2,paint);
  }
  float wind=noise2(p*.009+vec2(seconds*.54,-seconds*.145));
  vec2 grass=vec2(p.x*.1+p.y*.205,p.y*.125);
  float blade=noise2(grass+vec2(wind*2.,0.));
  float green=smoothstep(.03,.25,paint.g-max(paint.r,paint.b));
  // Only modulate the light reflected by existing leaves. The two
  // frequencies follow the same gusts as the grass below the canopy.
  float grove=max(1.-smoothstep(761.,849.,p.x+.51*p.y),smoothstep(990.,1120.,p.x+.66*p.y));
  float shade=noise2(p*.067+vec2(wind*1.83,seconds*.44));
  float light=noise2(p*.21-vec2(seconds*.61,1.5*shade));
  paint*=1.+green*grove*(.32*(shade-.48)+.22*(light-.46));
  // Wind fronts cross the field towards the river.
  float crest=sin(p.x*.036+p.y*.044+seconds*2.24+5.*wind);
  paint*=1.+green*((wind-.5)*.36+smoothstep(.46,.99,crest)*blade*.43);
  paint*=1.-.25*smoothstep(.36,.83,noise2(p*.002+seconds*vec2(.14,.051)));

  vec4 worn=texture2D(track,toUV(p));
  float walked=(1.-smoothstep(foot.z-.018,foot.z+.02,worn.r))*worn.a;
  float dust=.42+.35*dry+.25*blade;
  paint=mix(paint,vec3(.79,.505,.206)*dust,walked*worn.g*(.61+.26*blade));
  paint*=1.-walked*worn.b*.58;
  // Open the short stretch of kerb at the crossing in the revised plan.
  float gate=smoothstep(3.975,4.206,timeline);
  if(gate>0.&&p.x>595.&&p.x<679.&&p.y>770.&&p.y<813.){
    vec2 stone=p-vec2(635.,794.);
    float opening=1.-smoothstep(21.*gate,21.*gate+1.4,abs(stone.x+stone.y*.35));
    float gap=opening*(1.-smoothstep(9.,13.,abs(stone.y+stone.x*.046)));
    vec3 paving=texture2D(field,uv-vec2(0.,.022)).rgb;
    paint=mix(paint,paving*mix(.68,1.,smoothstep(-7.,7.,stone.y)),gap);
  }
  // A small flutter of seedheads just beyond her boots.
  for(int j=0;j<8;j++){
    float age=fract(foot.z*21.+float(j)*.124);
    vec2 seed=foot.xy-vec2(4.+age*(14.+float(j)*2.),-age*18.+19.*sin(age*3.14)+float(j)*1.6);
    float light=(1.-smoothstep(.2,1.5+px,length(p-seed)))*(1.-age);
    paint+=vec3(.88,.72,.42)*light*walked;
  }
  float scale=max(.76,px*.91);
  vec2 dx=vec2(scale/texSize.x,0.),dy=vec2(0.,scale/texSize.y);
  vec2 gr=vec2(luminanceAt(uv+dx)-luminanceAt(uv-dx),luminanceAt(uv+dy)-luminanceAt(uv-dy));
  float ink=smoothstep(.08,.57,length(gr));
  float dark=1.-luminanceAt(uv);
  float hatch=1.-smoothstep(.02,.19,abs(fract((p.x*.74+p.y)*.195)-.5));
  float mark=clamp(ink*.94+smoothstep(.57,.84,dark)*(.23+.34*hatch),0.,1.);
  vec3 blueprint=mix(stock,vec3(.013,.084,.191),mark);
  float red=smoothstep(.23,.57,paint.r-paint.g*1.7);
  float travel=smoothstep(27.,435.,tide);
  // As the drawing closes around the axle, retain the wheel in ink.
  travel*=mix(smoothstep(2.41,2.515,timeline),1.,smoothstep(80.,218.,reach));
  float preserve=1.-smoothstep(315.,970.,reach+232.*(dip-.42));
  float linewash=smoothstep(3.87,4.23,timeline+(p.x/1671.-.56)*.22);
  // As a delivery travels over the drawing it carries the colour of
  // the valley back with it. Let it pool in the market after arrival.
  float paintFront=arrival.x*(1.-smoothstep(136.,327.,distance(p,foot.xy)+75.*(dip-.4)));
  float paintMarket=arrival.y*(1.-smoothstep(130.,482.,distance(p,vec2(1210.,186.))+119.*(dip-.4)));
  float keep=mix(1.,.13+.826*preserve,linewash);
  keep=mix(keep,1.,max(paintFront,paintMarket));
  float journal=smoothstep(4.45,5.03,timeline);
  float pooling=journal*(1.-.42*smoothstep(.26,.81,dip));
  keep=mix(keep,.24+preserve*.35,pooling);
  vec3 finalPaint=mix(blueprint,paint,max(travel*keep,red*.94));
  finalPaint=mix(finalPaint,mechanism(finalPaint,p,uv),travel);
  finalPaint=townsfolk(finalPaint,p,px,keep);
  float rim=mix(portrait*(1.-close),1.,end);
  float fadeRim=max(rim,smoothstep(1671.,1700.,sheet.z)+smoothstep(941.,956.,sheet.w));
  float edgeMask=smoothstep(0.,110.,limit-78.*(dip-.24));
  // Resolve the survey into the page without a rectangular frame, leaving
  // room in opposite corners for the title and the editing tools.
  vec2 q=mix(page,vec2(page.x,(p.y-470.)/941.+.5),portrait);
  float tl=1.-smoothstep(.55,.78,q.x+q.y+dip*.095);
  float br=smoothstep(1.36,1.603,q.x+q.y+dip*.055);
  float clear=end*max(tl,br)*step(1.0501,aspect);
  float margin=1.-smoothstep(.07,.18,min(page.y,1.-page.y));
  if(aspect>1.05){
    float tight=1.-smoothstep(1.29,1.65,aspect);
    float notes=smoothstep(.773-.093*tight,.867-.065*tight,page.x)*smoothstep(.49,.67,page.y);
    float title=(1.-smoothstep(.2+.12*tight,.32+.09*tight,page.x))*(1.-smoothstep(.303,.448,page.y));
    clear=max(clear,end*max(title,notes));
  }
  clear=max(clear,margin*(1.-smoothstep(2.45,2.66,timeline)));
  clear=max(clear,margin*end*(1.-.43*paintMarket));
  float framing=1.-smoothstep(.92,1.12,aspect);
  float book=1.-smoothstep(.147,.241,min(page.y,1.-page.y));
  clear=max(clear,book*framing*(1.-smoothstep(.25,.54,close)));
  float region=advance*mix(1.,edgeMask,min(1.,fadeRim));
  float edgeDetail=(1.-smoothstep(.56,.96,clear));
  float leafEdge=smoothstep(0.,110.,limit-72.*(dip-.25));
  vec3 finalColor=mix(stock,finalPaint,mix(region*(1.-clear)*edgeDetail,leafEdge,journal));
  finalColor=footfall(finalColor,p);
  return finalColor;
}
`;
