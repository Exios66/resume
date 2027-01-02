import{portraitCard as _i}from"./field-guide.js?v=2f44c2ed67";import{returnable as qi,begin as Xt,compile as xo,sunlight as Ni,waterLight as Pi,swell as Ui,movement as Bi,frames as na,shadowPass as Ci,reefPass as Di,finishPass as Oi,netUnit as Gi}from"./render-passes.js?v=fdd048c478";import{compass as ji}from"./compass.js?v=86b230f3fa";import{printPass as Wi,hitsPrint as Xi}from"./prints.js?v=4fef82bfe1";import{mailPrints as Yi,lying as Hi,mailLabels as Ki}from"./mailpieces.js?v=6f6ffc4d4f";import{origin as bo,livingLabels as Vi}from"./origins.js?v=446f7778fe";import{panelPrints as Zi,panelLabels as Qi,introductions as Ji,studyLabels as en}from"./panels.js?v=43d504a88f";import{hasClock as qa,clockHands as Na}from"./clock.js?v=7834006b44";import{interior as tn,skyBox as an,hallAdditions as on,meshed as nn,gardenPath as rn,roomPath as sn}from"./rooms.js?v=0016eb1203";import{shoal as ln,reefSources as cn,species as Yt,counts as Ht,reach as fn,casters as dn,firsts as go}from"./reef.js?v=2d8a7cfd55";import{pond as hn,pondField as ko,overWater as mn,residents as un}from"./garden.js?v=9ea3c2b332";import{bathysphere as Mo,dome as pn,lamps as ra,signs as Xe,signSize as Eo,screenHigh as To,curtainHigh as zo,arrival as wn,aquariumPath as vn,clearSight as yn,seatBy as xn,onSeat as bn,standing as Ye}from"./aquarium.js?v=31cc17e108";import{hung as yt}from"./bones.js?v=da2c8a875d";import{jellySources as gn}from"./jellies.js?v=e90fb91b0e";import{skins as kn,skinSize as Ao}from"./skins.js?v=53ffe94bb7";import{glassPass as Mn,glassSources as En}from"./glass.js?v=14d31ef94c";import{chandelierPass as Tn,chandelierSources as zn,chandelierLight as An}from"./chandelier.js?v=24b3fce8d1";import{creased as Rn,surfaces as Fn}from"./surfaces.js?v=6ae514c871";import{made as Sn,paletteSource as In,librarySource as Ln}from"./materials.js?v=54bcc9dbd9";import{tilesSource as $n}from"./tiles.js?v=00a2ca3bc7";import{built as _n,passageOf as Pa}from"./threshold.js?v=5d2b900ffa";import{sea as qn,caustics as Nn,net as Ua}from"./water.js?v=a3eb91045c";import{motesPass as Pn,motesSources as Un}from"./motes.js?v=21e03d6ef7";import{paving as Bn,spoutBeat as Cn}from"./places.js?v=82fbe0f093";import{acts as Se,begun as Ro,glowing as Dn,lasts as sa,heads as On,runsOf as Fo,parting as Gn}from"./exhibits.js?v=1331efbd50";import{crowns as jn}from"./flora.js?v=ea2b18a64e";import{wavePass as Wn}from"./waveroom.js?v=1099333a48";import{helm as Kt}from"./helm.js?v=8dc41fafef";import{anthill as Vt}from"./anthill.js?v=d8d141c764";import{monitor as So,onMonitor as Io}from"./mailscreen.js?v=84f6d922ce";import{tubePass as Xn,tubeSources as Yn,tubeLight as Ba}from"./tube.js?v=08111eb6a0";import{lift as q,gateway as Lo,liftPass as Hn,liftSources as Kn,hoisted as Vn,cabLight as Zn,galleryLight as Qn,liftWell as Jn,byLift as lt,fromLift as er,journey as Ca,descent as $o,parting as tr}from"./lift.js?v=622d61ed85";import{pool as Zt,desk as Rt,keyboard as ar,hours as or,wavePath as ir,waveSeat as nr,waveWay as rr,waterAhead as sr,ontoDesk as lr,seatAhead as cr,onWaveSeat as fr,overlooks as dr,sees as Da,lapsBy as hr,dripsBy as mr,dripAt as ur,drips as pr,bellAt as _o}from"./poolroom.js?v=e0b2e5ffa3";import{carried as wr,pigeonholes as vr,letters as yr,posted as xr,post as qo,mailroomPath as br,mailroomWay as gr,chairBy as No,onChair as kr,onDesk as Mr,seat as Er,gate as Po,wall as Ft}from"./mailroom.js?v=355b91e09a";import{cases as Tr}from"./cases.js?v=845240b6ef";import{bays as xt,isGallery as Oa,hallPath as zr,entrance as Uo}from"./bays.js?v=767ddca676";import{lectern as at,lecternLamp as Ar}from"./lectern.js?v=a0c78a6a78";import{vault as Rr}from"./ceiling.js?v=76fd143489";import{door as bt,pivots as Fr,throughDoor as Sr}from"./landmarks.js?v=71885a66bd";import{fleet as Ir,heard as Lr,tags as St,masts as la,mastHigh as $r,runways as he,taxiway as Me,gates as Bo,terminal as ct,level as Ga,movers as _r}from"./airport.js?v=41571452c5";import{lightsPass as qr,lightsSources as Nr}from"./lights.js?v=2f54d10934";import{croaks as Co,caller as Pr}from"./fauna.js?v=3ee9893613";import{windows as ca,moonOver as Do,nightOver as Oo,firmament as Ur,skyPass as Br,openAir as It,places as Cr}from"./firmament.js?v=033b1a784b";import{gardenLife as Dr,gardenSources as Or,visitors as Qt,feeding as Gr,feedingLasts as jr,pondLight as Wr,poolLight as Xr}from"./pond.js?v=cf470285a5";const Go={11:[bo("neuron-atlas",{at:[2.52,-6.65,1.53],w:1.3,face:-.362})],12:[bo("psychometric-digital-twin",{at:[1.98,-7.01,1.52],w:1.25,face:0})]},jo=Object.fromEntries(Object.entries(Go).map(([t,[v]])=>[t,{prints:[v.print],tint:[1,.98,.96]}])),Wo=.07,Yr=`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 smoothed;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform vec4 dial;
// How far the horizon is raised above the middle of the picture.
uniform float lift;
out vec3 world, soft;
out vec2 uv;
flat out int material;
out float phase;
// The depth pass must land every triangle exactly where the shaded pass does.
invariant gl_Position;
${Bi}
#if hall==8
${wr}
#endif
#if hall<0
${Vn}
#endif
void main() {
  uv = vec2(0.);
  soft = vec3(0.);
  material = int(point.w);
  // The fraction of a material says where along its trace, or in which cycle, a vertex sits.
  phase = fract(point.w);
  // Material 16 only casts the kelp's shadow; the animated kelp is drawn with the animals.
  if (material == 16) {
    world = vec3(0.);
    gl_Position = vec4(2.,2.,2.,1.);
    return;
  }
  if (dial.w > 0.) {
    // A dial faces the centre: dial holds the middle of it and its breadth.
    uv = vec2(gl_VertexID % 2, gl_VertexID / 2);
    vec2 bay = normalize(dial.xy);
    world = vec3(dial.xy + vec2(bay.y,-bay.x)*(uv.x-.5)*dial.w, dial.z+(.5-uv.y)*dial.w);
    material = 7;
  } else {
    world = moved(point.xyz * .001, point.w);
#if hall==8
    if (material==34 || material==35) world = delivered(point.xyz*.001,point.w);
#endif
#if hall<0
    // The lift's cab, its doors and its dial (lift.js). From 256 on are the library's materials (materials.js).
    if (material>31 && material<256) { world = hoisted(world,material>>5); material &= 31; }
    // The hall's piers, benches and cornices are cut from the entrance's travertine, each pier from a block of its own.
    else if (material==1) material = ${Sn("ivory")}+16*((int(floor(atan(world.x,world.y)*${(3/Math.PI).toFixed(6)}+6.))*3)%10);
#endif
    // What an exhibit has moved is lit by its faces: its smooth normals describe it at rest.
    if (distance(world,point.xyz*.001)<1e-4) soft = smoothed.xyz;
#if hall==1
    // An airliner is stiff: its normals turn with it.
    if (phase==${St[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${St[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${St[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,Hr=`#version 300 es
#define PLAIN (part<=0)
// Where the museum's own stone is laid (materials.js): the hall, and the rooms with its doorway (threshold.js).
#define STONE (PLAIN && (hall<0${[..._n].map(t=>" || hall=="+t).join("")}))
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${ra.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*_r}];
#endif
${Ni}
${Pi}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${Ui}
${Ro}
${Dn}
${Wr}
#if hall==7 && PLAIN
${jn}
#endif
#if part==3
${Rr}
#endif
#if hall==8
${vr}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${Ft.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${Po.map(t=>t.toFixed(2)).join(",")})-p;
  float far=dot(to,to);
  sum+=vec3(1.,.70,.56)*(.35+.65*max(0.,dot(n,to*inversesqrt(far))))*8.5/(5.+far);
  to=lampAt-p; far=dot(to,to);
  // The green shade lets the light out below it alone.
  sum+=vec3(1.,.80,.46)*(.3+.7*max(0.,dot(n,to*inversesqrt(far))))*1.5/(.55+far)*smoothstep(-.02,.10,to.z);
  return sum;
}
#endif
#if hall==6
uniform sampler2D lettering;
#if !STONE
// The stone library brings its own.
uniform sampler2D grown;
#endif
${qn}
${An}
// The halls are lit by the sea: whatever window a surface can see, and the sconces between them.
vec3 indoors(vec3 p, vec3 n, float up) {
  vec3 sum=vec3(.105,.125,.195)+vec3(.03,.06,.08)*up;
  vec3 to=vec3(0.);
  float open=0.;
  if (p.x>14.2) { to=vec3(14.,clamp(p.y,.8,15.2),clamp(p.z,.4,4.4))-p; open=1.; }
  else if (abs(p.x)<6.8) {
    if (p.y<.4) to=vec3(clamp(p.x,-6.3,6.3),0.,clamp(p.z,.3,6.3))-p;
    else if (p.y>15.6) to=vec3(clamp(p.x,-6.3,6.3),16.,clamp(p.z,.3,4.8))-p;
    // In the tunnel and the dome the water is all round and brightest overhead.
    if (p.y>.1 && p.y<15.9) sum+=vec3(.10,.44,.56)*(.35+.85*up)+fromChandelier(p,n); else open=1.;
  } else {
    // Each passage is lit by the small tank in its wall.
    to=vec3(clamp(p.x,7.7,12.8),p.y<8. ? -3. : 19.,1.7)-p; open=.55;
  }
  if (open>0.) {
    float d=dot(to,to), facing=max(0.,dot(n,to*inversesqrt(d+1e-4)));
    sum+=open*vec3(.15,.62,.80)*(.16+.95*facing)/(.75+.105*d);
    // The surface of the tank throws its net of light through the glass, softer the further it falls.
    vec2 q=abs(n.z)>.6 ? p.xy : abs(n.x)>abs(n.y) ? p.yz : p.xz;
    float net=lightNet(q*.17+vec2(.13,.07)*p.z,clockTime*.8,1.2+.16*sqrt(d));
    sum+=open*vec3(.20,.74,.84)*net*net*1.9/(1.+.055*d)*(.35+.65*max(facing,.6*abs(n.z)));
  }
  if (p.y>16.2 && abs(p.x)<6.6) {
    // A lamp hidden over the north gallery washes down its far wall, the ammonite on it and the signs beside it.
    vec3 v=vec3(clamp(p.x,-2.2,2.2),20.75,4.9)-p;
    float d=dot(v,v);
    sum+=vec3(1.,.74,.50)*max(0.,dot(n,v*inversesqrt(d)))*3.6/(1.6+d);
  }
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ra.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
  for (int i=0;i<LAMPS;i++) {
    // The light stands a hand's breadth off its wall, so the wall itself glows round it.
    vec3 v=lamps[i]-p+n*.22;
    float d=dot(v,v);
    if (d<30.) sum+=vec3(1.,.63,.34)*(.20+.80*max(0.,dot(n,v*inversesqrt(d))))*.92/(.34+d)*(1.-d/30.);
  }
  return sum;
}
// What a polished thing in the halls mirrors: the lit window its reflection passes through, soft at the
// edges, the lamps, and otherwise the dark blue of the walls.
float pane(vec2 q, vec4 w) { vec2 e=smoothstep(vec2(-.25),vec2(.25),q-w.xz)*smoothstep(vec2(-.25),vec2(.25),w.yw-q); return e.x*e.y; }
vec3 indoorsSeen(vec3 p, vec3 d) {
  vec3 dark=mix(vec3(.022,.034,.075),vec3(.045,.085,.16),smoothstep(-.5,.6,d.z)), sea=vec3(0.);
  float open=0., high=0.;
  if (abs(p.x)<3.1 && p.y>-.2 && p.y<16.2) { open=1.; high=2.+7.*max(0.,d.z); }
  else {
    float t=p.x>14.2 ? (14.-p.x)/min(d.x,-1e-3) : p.y<.4 ? -p.y/max(d.y,1e-3) : (16.-p.y)/min(d.y,-1e-3);
    bool ahead=p.x>14.2 ? d.x<0. : p.y<.4 ? d.y>0. : d.y<0.;
    vec3 at=p+d*t;
    if (ahead && t>0. && t<40.) {
      if (p.x>14.2) open=max(max(pane(at.yz,vec4(.8,5.2,.3,4.5)),pane(at.yz,vec4(5.8,10.2,.3,4.5))),pane(at.yz,vec4(10.8,15.2,.3,4.5)));
      else if (abs(p.x)<6.9) open=pane(at.xz,vec4(-6.4,6.4,.26,p.y<.4 ? 6.34 : 4.9));
      else open=pane(at.xz,vec4(7.6,12.9,.72,2.5));
      high=at.z+6.*max(0.,d.z);
    }
  }
  sea=mix(vec3(.02,.16,.26),vec3(.30,.88,1.),smoothstep(-.5,7.5,high));
  vec3 sum=mix(dark,sea,open);
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ra.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
  for (int i=0;i<LAMPS;i++) {
    vec3 v=lamps[i]-p;
    sum+=vec3(1.,.66,.30)*smoothstep(.955,.998,dot(d,normalize(v)))/(1.+.08*dot(v,v));
  }
  return sum;
}
// Lines of a lattice an even distance apart, w metres broad, that melt into their mean when too fine to see.
float ruled(float x, float w) { float e=fwidth(x)*.75+1e-5, d=abs(fract(x)-.5); return mix(smoothstep(.5-w-e,.5-w+e,d),2.*w,smoothstep(.25,.6,e)); }
#endif
// Where each koi's shadow lies on the pond's floor: its middle, then its heading over its length.
uniform vec4 koi[26];
// Alpha is the light a surface gives off, which the finishing pass turns into glow.
// In the aquarium's cached reef it is instead how far a face looks up.
out vec4 color;
// Four hardware-filtered taps on a rotated grid, offset along the normal to
// keep broad faces free of acne and edges soft at a consistent width.
float lit(vec3 n) {
  vec3 c = lightSpace(world+n*.018)*.5+.5;
  float s = 0.;
  for (int i=0;i<4;i++) {
    vec2 o = vec2(i==0||i==3 ? .6 : -.6, i<2 ? 1.4 : -1.4);
    if (i%2==1) o = o.yx;
    s += texture(shade, vec3(c.xy+o/1536., c.z-.0007));
  }
  return s*.25;
}
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 a=i.xy+i.z*vec2(37.,17.), b=a+vec2(37.,17.);
  vec4 near=vec4(hash(a),hash(a+vec2(1,0)),hash(a+vec2(0,1)),hash(a+vec2(1)));
  vec4 far=vec4(hash(b),hash(b+vec2(1,0)),hash(b+vec2(0,1)),hash(b+vec2(1)));
  vec4 v=mix(near,far,f.z);
  vec2 w=mix(v.xz,v.yw,f.x);
  return mix(w.x,w.y,f.y);
}
${Fn}
#if STONE
${Ln}
#if hall==5
${$n}
#endif
#endif
float cloud(vec3 p) {
  return .53*noise3(p)+.27*noise3(p*2.03+7.1)+.13*noise3(p*4.1+3.7)+.07*noise3(p*8.3+1.9);
}
// The night outside, in the rooms that are open to it (firmament.js).
//firmament
#if hall==7 && SKY
${Xr}
#endif
// Joints between paving slabs in running bond, one pixel wide at any distance, and each slab's shade.
vec2 paving(vec2 p, vec2 size) {
  vec2 g=p/size;
  g.x+=.5*mod(floor(g.y),2.);
  vec2 edge=(.5-abs(fract(g)-.5))*size, w=fwidth(p)*.7+.006;
  float joint=max(1.-smoothstep(0.,w.x,edge.x),1.-smoothstep(0.,w.y,edge.y))*min(1.,.014/max(w.x,w.y)+.25);
  return vec2(joint,hash(floor(g)+17.));
}
// A light runs forward along a trace: a bright head and a short fading wake.
float comet(float at, float speed, float heads) {
  float behind=fract(clockTime*speed-at*heads);
  return exp(-behind*46./heads)+.6*smoothstep(.994,1.,behind);
}
void main() {
  vec3 n = normalize(cross(dFdx(world),dFdy(world))), flatFace = n;
  float dist = length(world.xy-eye.xy);
#if PLAIN && (hall==0 || hall==4)
  // What the depth pass left out may not show either.
  if (undrawn(world,phase,material)) discard;
#endif
#if hall<0
  ${Jn}
#endif
  if (material == 7) {
    color = texture(medal,uv);
    return;
  }
  float az = atan(world.x,world.y);
#if SKY
  if (material == 6) {
    if (hall>=0) {
#if OPEN
      color=heavens(normalize(world-vec3(eye.xy,stature)));
#endif
      return;
    }
    float k = mod(floor(az/1.047198+.5),6.);
    float t = k*1.047198;
    // Each bay is a window on the night over its own room. The picture hangs well behind the glass, so it slides past the
    // arch as one walks by; beyond its edge it runs on in reverse.
    vec3 ray=world-vec3(eye.xy,stature);
    vec2 across=vec2(cos(t),-sin(t)), out_=vec2(sin(t),cos(t));
    ray/=max(.18,dot(ray.xy,out_));
    vec2 p=vec2(dot(world.xy,across)+dot(ray.xy,across)*${ca.behind.toFixed(2)},world.z+ray.z*${ca.behind.toFixed(2)}-(${ca.low.toFixed(2)}))/${ca.size.toFixed(2)}+vec2(.5,0.);
    p.y=1.-p.y;
    vec2 q=.003+.994*(1.-abs(1.-mod(p+2.,2.))), side=1./vec2(3,2);
    vec3 view=textureGrad(paintings,(q+vec2(mod(k,3.),floor(k/3.)))*side,dFdx(p)*side,dFdy(p)*side).rgb;
    color=vec4(view,.30*smoothstep(.66,1.,max(view.r,view.g)));
    return;
  }
  if (material==9) {
    // The reef composite redraws open water every frame from this marker.
    // The reef's composite draws open water, every frame (render-passes.js).
    color = vec4(0.);
    return;
  }
#if hall==3
  if(material==11 && hall==3) {
    // Analytic gradient of the two model wave fields in rooms.js, moving with them.
    vec3 k=swell(world.xy);
    float passing=train(world.y).y*landing(world.xy);
    float a=cos(k.x), b=sin(k.y), c=cos(k.z);
    vec2 slope=hush()*(1.-.8*shelter(world.xy))*vec2(1.08*a-.24*b+.38*c,.378*a-.72*b-.38*c)+vec2(0.,passing);
    slope*=mix(.3,1.,clearOf(world.xy));
    // The same three fine ripples as the wave room, on the normal only. Fade them
    // with distance and pixel footprint so the far ridges don't sparkle in motion.
    vec2 p=world.xy;
    float t=clockTime, footprint=max(length(dFdx(p)),length(dFdy(p)));
    float fine=exp(-dist*.085)*(1.-smoothstep(.045,.20,footprint));
    vec2 smallWave=.020*vec2(.62,.78)*cos(dot(p,vec2(.62,.78))*5.3-t*2.1)
                  +.017*vec2(-.83,.55)*cos(dot(p,vec2(-.83,.55))*8.1+t*2.7+1.3)
                  +.012*vec2(.97,-.2)*cos(dot(p,vec2(.97,-.2))*12.7-t*3.4+4.);
    vec2 q=p*.27+slope*.035;
    float h=lightNet(q,t,1.4);
    vec2 ripple=vec2(lightNet(q+vec2(.02,0.),t,1.4),lightNet(q+vec2(0.,.02),t,1.4))-h;
    // Break up the reflected moon along the moving faces, especially right by the pier.
    vec2 flow=p*vec2(.46,1.02)+slope*.09+vec2(-.037,.08)*t;
    vec2 grain=texture(grains,flow).rg-.5;
    vec3 n=normalize(vec3(-slope+fine*(.31*grain-2.6*smallWave-.21*ripple),1.));
    vec3 ray=normalize(vec3(eye.xy,stature)-world);
    float toward=dot(n,ray);
    float grazing=1.-clamp(abs(toward),0.,1.);
    float fresnel=(.02+.98*pow(grazing,5.))*smoothstep(-.4,.12,toward);

    // Look a short way into the swell. Refraction bends the moving net of
    // light through the crests without introducing a tiled pool floor.
    vec3 through=refract(-ray,n,.7502);
    float high=smoothstep(-.9,1.05,world.z);
    vec2 uv=p+through.xy*mix(.84,.26,high);
    float netLight=caustic(uv*1.14+slope*.10,t*.65);
    vec3 base=mix(vec3(.010,.085,.17),vec3(.022,.42,.49),high);
    base+=vec3(.10,.46,.38)*smoothstep(.2,1.,world.z)*pow(max(0.,-dot(normalize(vec3(slope,0.)+1e-4),ray)),2.)*.6;
    base+=vec3(.12,.44,.42)*(.27*netLight*netLight+.22*netLight)*(.45+.55*high);

    // Reflect this hall's own sky: its aurora, moon and mountains. A steep face can turn the ray
    // back into the next wave; there the water stays teal instead of mirroring sky.
    vec3 r=reflect(-ray,n);
    float skyWeight=smoothstep(-.04,.23,r.z);
    base+=vec3(.14,.29,.36)*grazing*grazing*smoothstep(-.5,.1,toward);
    if(skyWeight>0.) {
      folds=6;
      vec3 sky=heavens(normalize(vec3(r.xy,max(r.z,.012)))).rgb;
      base=mix(base,sky,(.085+.48*fresnel)*skyWeight);
    }
    const vec3 moon=${Do(3)};
    float gleam=clamp(dot(r,moon),0.,1.);
    float sun=.32*pow(gleam,24.)+.83*pow(gleam,112.);
    float crest=smoothstep(.62,1.05,world.z+.25*ripple.x+.34*grain.x);
    // Break the foam into thin branching strands pulled along the crest.
    float lace=lightNet(flow*.58+grain*.08,t*.82,0.);
    float foam=crest*(.32+.68*smoothstep(.19,.72,h+netLight*.4+grain.y+lace*.65));
    foam+=.28*smoothstep(.32,.82,world.z)*smoothstep(.34,.67,lace)*fine;
    base=mix(base,vec3(.80,.97,.95),foam*.86);
    base+=vec3(1.,.84,.48)*sun;
    // The nearest post on each side of the pier casts a small amber reflection.
    vec3 lamp=vec3(1.74*sign(p.x),clamp(floor(p.y+.5),-6.,5.),.85)-world;
    float range2=dot(lamp,lamp);
    float glint=clamp(dot(r,lamp)*inversesqrt(max(.001,range2)),0.,1.);
    base+=vec3(.92,.52,.14)*(.055+.58*pow(glint,24.)*(1.-smoothstep(.27,.5,abs(lamp.y))))*(1.-smoothstep(.25,4.,range2));
    vec3 rgb=mix(base,vec3(.06,.24,.30),smoothstep(6.,20.,dist)*.6);
    color=vec4(pixelate(rgb),.5*sun);
    return;
  }
#endif
#if hall==7
  if(material==11) {
    // Garden pools: a pebbled bed seen through moving water, and the painted night on top of it.
    color=vec4(pixelate(pool(world,vec3(eye.xy,stature),lit(vec3(0,0,1)),clockTime)),0.);
    return;
  }
#endif
#if hall==7
  if (material==25) {
    // The koi pond's surface, laid over what swims below it: clear underfoot, a mirror far off.
    vec3 ray=normalize(world-vec3(eye.xy,stature));
    vec2 slope=stir(world.xy,length(world.xy-eye.xy),clockTime)+ripples(world.xy,clockTime)*.17;
    vec3 wave=normalize(vec3(-slope,1.));
    float facing=.02+.98*pow(1.-clamp(-dot(ray,wave),0.,1.),4.);
    vec3 mirror=heavens(reflect(ray,wave)).rgb;
    float moon=pow(max(0.,dot(reflect(ray,wave),${Do(7)})),140.)*lit(vec3(0,0,1));
    // The falls whiten the water where they land, in cells that open and drift away.
    float d=length(world.xy-vec2(3.62,18.42)), cells=lightNet(world.xy*.52-vec2(.06,-.09)*clockTime,clockTime*3.,.6);
    float foam=smoothstep(.10,.62,cells+.9*exp(-d*2.6)-.25)*exp(-1.55*max(0.,d-.25));
    color=vec4(pixelate(mirror*1.05+vec3(1.,.88,.66)*moon+foam*vec3(.72,.86,.86)),clamp(.05+.90*facing+moon*.6+foam*.75,0.,.95));
    return;
  }
#endif
#endif
#if part==3
  // The hall's painted ceiling, seen through its flat lid.
  vec4 night=nightVault(world,normalize(world-vec3(eye.xy,stature)));
  color=vec4(pixelate(night.rgb),night.a);
#elif part==2
  color=vec4(0.);
#else
  ${In}
  // Lay the stone along the face it is cut into, so fluting and steps keep its scale.
  vec3 side=abs(n);
  // Round things are lit as round, facing whichever way their triangle does.
  if (dot(soft,soft)>.2) {
    vec3 s=normalize(soft)*sign(dot(soft,flatFace)+1e-6);
    if (dot(s,flatFace)>.3) n=s;
  }
  vec2 p=side.z>max(side.x,side.y) ? world.xy : side.x>side.y ? world.yz+3.1 : world.xz+7.7;
#if hall<0 && PLAIN
  if (material>=256) {
    // The plinths are turned (hallwork.js): they are lit as round though they are built of flats, and their grain runs
    // round them. It closes at the back, toward the mural.
    // The bays are counted from 0 to 5, so that the south one is the same on both sides of the turn's end.
    float bay=mod(round(atan(world.x,world.y)/1.0471976),6.), turn=bay*1.0471976;
    vec2 front=-vec2(sin(turn),cos(turn)), away=world.xy+5.4*front;
    if (dot(away,away)<2.6) {
      n.xy=normalize(away+1e-6)*length(n.xy)*sign(dot(away,n.xy));
      if (side.z<.9) p=vec2(1.25*atan(front.x*away.y-front.y*away.x,dot(front,away)),world.z)+2.3*bay;
    }
  }
#endif
  // Snap the grain to 11 mm texels, but filter it by the smooth coordinate: derivatives of
  // the snapped one are zero or huge, which turned every distant floor to static.
  vec2 texel=floor(p*88.)/88.*.21, right=dFdx(p)*.21, down=dFdy(p)*.21;
#if STONE
  // The library's stones read their own.
  vec4 grain=material<256 ? textureGrad(grains,texel,right,down) : vec4(0.);
#else
  vec4 grain=textureGrad(grains,texel,right,down);
#endif
  float wide=sqrt(max(dot(right,right),dot(down,down)))/.21;
  vec3 base=palette[material<256 ? material : 0];
  float glow=0.;
  // What a highlight does here: how tight it is, and how strong. Brass mirrors the room as well.
  bool metal=material==0;
  vec2 sheen=metal ? vec2(48.,.82) : vec2(19.,.19);
#if PLAIN && hall==5
  if (material==2 && side.z>.9 && world.z<.03) base=chequered(world.xy,wide,n,sheen,metal);
  else
#endif
#if PLAIN
  if(material<=3) {
    // Broad clouds with veins that break up, two scales deep. Brass keeps only a brushed grain.
    vec4 broad=textureGrad(grains,texel*.41+.3,right*.41,down*.41);
    base*=.94+.1*grain.b;
    if (material>0) {
      base*=.86+.28*broad.r;
      float vein=broad.a*.8+grain.a*.35*broad.g;
      base=mix(base,material==1 ? base*vec3(.60,.52,.56) : base+vec3(.17,.17,.19),vein*(material==1 ? .62 : .7));
      // Honed, not perfect: a slow unevenness that shows where light skims it, and veins cut a little proud.
      n=relief(n,side,p,.21,vec4(.35,0.,.25,.5),.42,wide);
    } else {
      // Brass: brushed along its length, darker where hands never reach, green in the damp.
      float worn=grain.r, pits=grain.b;
      n=relief(n,side,p,.9,vec4(0.,.2,.8,0.),.13,wide);
      base*=.78+.34*worn;
      base=mix(base,hall==6 ? vec3(.30,.33,.22) : vec3(.34,.24,.14),smoothstep(.58,.78,worn+.12*pits)*.45);
    }
    // The walked floors are laid stone, not one poured sheet.
    if (side.z>.9 && world.z<.03 && (material==1 || material==2) && hall!=5 && hall!=6 && hall!=3 && hall>=0) {
      vec2 slab=paving(world.xy,hall==7 ? vec2(1.17,.62) : vec2(1.5,1.));
      base*=(.88+.2*slab.y)*(1.-(material==1 ? .5 : .62)*slab.x);
    }
  }
  if(material==12) {
    // Planks: long fibres, a tone for each board.
    vec2 q=side.z>.9 ? (hall==3 ? p.yx : p) : p.yx;
    base*=.60+.42*noise(q*vec2(2.1,34.))+.22*noise(q*vec2(.7,9.));
    // Rings sweep round a knot, and the fibres stand up a little.
    float ring=sin((q.y*7.+1.6*noise(q*vec2(.55,2.6)))*9.);
    base*=.92+.12*ring;
    n=relief(n,side,p,.6,vec4(.1,.3,.6,0.),.38,wide);
  }
#endif
#if hall==1
  // Aircraft are painted metal: smooth, and a little grey with use.
  if (material==28) base*=.80+.05*grain.r;
  else
#endif
  if(material>=13) base*=.74+.40*grain.g;
#if STONE
  if (material>=256) {
    int id=material&15;
#if hall<0
    // A pier is built of drums. Each begins at another place in the stone, and a fine joint shows where it lies on the next.
    float drum=world.z/1.02, on=step(.9,world.z)*step(side.z,.7), tall=1.02;
    // Round the two doors upstairs (upper.js) the joints point to the middle of the arch, as they do at the rooms' own doors.
    vec2 arc=vec2(world.y,world.z-${(q.up+Lo.spring).toFixed(3)});
    if (arc.y>0. && length(arc)<${(Lo.half+.26).toFixed(3)} && abs(world.x)>8.) { drum=atan(arc.y,arc.x)*${(9/Math.PI).toFixed(6)}; tall=length(arc)*${(Math.PI/9).toFixed(6)}; on=1.; }
    if (id==IVORY) p+=floor(drum)*on*vec2(1.37,.53);
    base=quarried(id,(material-256)>>4,p,side,wide,n);
    if (id==IVORY) base*=1.-.42*on*(1.-smoothstep(.003,.003+max(wide,.002),(.5-abs(fract(drum)-.5))*tall))*min(1.,.008/wide);
#else
    base=quarried(id,(material-256)>>4,p,side,wide,n);
#endif
    metal=metals[id];
    sheen=finishes[id].yz;
  }
#endif
#if hall==7 && PLAIN
  if (material==31 || material==32) {
    // Two layers of flowers, or of maple leaves, over the shade between them, until they are too far off
    // to tell apart.
    // Laid along whichever of seven directions a face is nearest to, so none is drawn long.
    bool maple=material==32;
    vec3 a, b;
    faceAxes(side,a,b);
    if (dot(side,vec3(.57735))>max(side.x,max(side.y,side.z))) {
      vec3 d=sign(flatFace)*.57735;
      a=normalize(vec3(d.y,-d.x,0.)); b=cross(d,a);
      p=vec2(dot(world,a),dot(world,b))+d.xy*3.;
    }
    vec2 wide=fwidth(p)*6.4;
    float clear=1.-smoothstep(.32,1.,max(wide.x,wide.y)), drift=smoothstep(.25,.8,noise3(world*1.6));
    base=maple ? mix(vec3(.46,.045,.035),vec3(.90,.36,.07),drift) : mix(vec3(.90,.47,.60),vec3(1.,.76,.82),drift);
    base*=.72+.42*grain.g;
    if (clear>0.) {
      vec4 f=flowerAt(p,6.4,0.,maple);
      float under=0.;
      if (f.z<0.) { f=flowerAt(p,7.9,3.,maple); under=1.; }
      vec3 c=(maple ? vec3(.19,.025,.03) : vec3(.50,.15,.29))*(.6+.6*grain.g);
      if (f.z>=0.) {
        if (maple) {
          c=mix(mix(vec3(.50,.04,.035),vec3(.98,.46,.08),drift),vec3(1.,.70,.20),smoothstep(.72,1.,f.w))*(.72+.75*f.z);
          c*=.86+.14*smoothstep(.02,.05,abs(sin((atan(f.y,f.x)+f.w)*2.5))*f.z);
        } else {
          c=mix(vec3(.97,.55,.68),vec3(1.,.90,.92),smoothstep(.10,.50,f.z)*.75+.5*(f.w-.45));
          c=mix(c,vec3(.80,.13,.34),(1.-smoothstep(.05,.20,f.z)));
          c=mix(c,vec3(1.,.84,.42),step(.72,fract(atan(f.y,f.x)*1.432+f.w))*(1.-smoothstep(.0,.05,abs(f.z-.17))));
        }
        c*=(1.-.40*under)*(.86+.28*f.w);
        n=normalize(n+((a*f.x+b*f.y)*(maple ? .5 : 1.1)+(vec3(fract(f.w*7.13),fract(f.w*31.7),fract(f.w*91.3))-.5)*.75)*clear);
      }
      base=mix(base,c,clear);
    }
  }
#endif
#if hall==7 && !PLAIN
  if (material==23) {
    // Moss: deep cushions, with pale new growth on their crowns.
    float cushion=noise(world.xy*3.7), tuft=noise(world.xy*41.);
    base*=.55+.75*cushion+.45*tuft*tuft;
    base+=vec3(.10,.13,.02)*smoothstep(.62,.9,cushion);
    n=normalize(n+.55*vec3(noise(world.xy*9.)-.5,noise(world.xy*9.+5.)-.5,0.));
  }
  if (material==22) {
    // Raked pebbles, each its own tone.
    vec2 g=world.xy*9., cell=floor(g);
    float near=9., tone=0.;
    for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
      vec2 k=cell+vec2(i,j);
      float d=length(g-k-.5-(vec2(hash(k),hash(k+5.))-.5)*.7);
      if (d<near) { near=d; tone=hash(k+9.); }
    }
    base*=(.55+.75*tone)*(1.-.55*smoothstep(.30,.62,near));
  }
  if (material==29) {
    // Granite, pitted and flecked, with moss where it can settle.
    float pit=noise3(world*9.), fleck=noise3(world*43.);
    vec3 bump=vec3(noise3(world*9.+vec3(.4,0.,0.)),noise3(world*9.+vec3(0.,.4,0.)),noise3(world*9.+vec3(0.,0.,.4)))-pit;
    n=normalize(n-bump*1.7);
    base*=.62+.5*pit+.45*fleck*fleck;
    float moss=smoothstep(.35,.8,n.z)*smoothstep(.44,.62,cloud(world*2.6+3.));
    base=mix(base,vec3(.17,.30,.10)*(.6+.8*fleck),moss*.9);
  }
  if (material==30) base*=mix(vec3(.70,.44,.62),vec3(1.36,2.25,1.25),smoothstep(.25,.85,noise3(world*1.7)));
  if (material==24) {
    // Falling water: strands that stretch as they fall.
    float strand=noise(vec2(dot(world.xy,vec2(9.,-26.)),world.z*3.+clockTime*5.5));
    base=mix(vec3(.16,.44,.50),vec3(.93,.99,1.),smoothstep(.34,.72,strand+.25*noise(world.xy*40.+world.z*9.+clockTime*7.)));
  }
#endif
#if hall==6 && PLAIN
  bool jewel=inSmallTank(world), reef=jewel || submerged(world);
  if (reef && material!=9) {
    // Living colour, not enamel: each kind of coral has its own, paler where it grows.
    if (material==8) base=vec3(.98,.36,.46); else if (material==13) base=vec3(.98,.60,.50); else if (material==14) base=vec3(.34,.62,.30);
    else if (material==17) base=vec3(.60,.36,.50); else if (material==20) base=vec3(.16,.58,.66); else if (material==27) base=vec3(1.,.50,.20);
    else if (material==0) base=vec3(.95,.72,.24);
    base*=.80+.35*noise3(world*5.);
  }
  if (reef && (material==0 || material==8 || material==17 || material==20 || material==27 || material==13 || material==14)) {
    vec3 c=cups(p*(material==20 || material==27 ? 34. : 46.));
    float wide=max(fwidth(p.x),fwidth(p.y))*46., clear=1.-smoothstep(.35,1.1,wide);
    // A pale rim round each cup, a dark mouth, and the living tissue between.
    float mouth=(1.-smoothstep(.08,.20,c.x)), rim=smoothstep(.16,.26,c.x)*(1.-smoothstep(.30,.42,c.x));
    base*=mix(1.,.72+.35*c.z,clear);
    base=mix(base,base*.28,mouth*clear*.85);
    base+=(base*.55+vec3(.10,.09,.07))*rim*clear;
    n=pitted(n,world,46.,.8*clear);
  }
  if (reef && material==18) {
    // Shell: fine growth lines, ribbed and a little pearly.
    float line=.5+.5*sin(world.z*230.+6.*noise(world.xy*14.));
    base*=.80+.24*line;
  }
  if (reef && material==22) {
    // Brain coral: a maze grown by skins.js, wrapped over the dome. Ridges are pale, grooves deep green.
    vec2 q=abs(n.z)>.55 ? world.xy : vec2(atan(n.y,n.x)*.5,world.z);
    float maze=texture(grown,q*1.15).b, wide=max(fwidth(q.x),fwidth(q.y))*150.;
    maze=mix(maze,.5,smoothstep(.6,2.2,wide));
    base=mix(vec3(.10,.26,.15),vec3(.74,.66,.34),maze)*(.8+.3*noise(world.xy*3.+world.z));
    n=normalize(n+vec3(dFdx(maze),dFdy(maze),0.)*.35);
  }
  if (reef && (material==2 || material==3)) {
    // Living rock: crusts of pink and ochre algae over grey limestone, pitted at two scales.
    float crust=cloud(world*1.9), pit=noise3(world*11.), fine=noise3(world*34.);
    base=mix(vec3(.27,.25,.23),vec3(.52,.45,.35),smoothstep(.33,.62,crust));
    base=mix(base,vec3(.60,.25,.36),smoothstep(.55,.70,cloud(world*1.5+5.))*.72);
    base=mix(base,vec3(.30,.34,.13),smoothstep(.55,.70,cloud(world*1.2+11.))*.72);
    // Pits, grit and the cracks that worms and time have opened.
    float grit=noise3(world*83.), crack=1.-abs(2.*noise3(world*4.7+2.*crust)-1.);
    base*=(.50+.46*pit+.26*fine+.20*grit)*(1.-.55*smoothstep(.90,.985,crack));
    base+=vec3(.16,.13,.10)*smoothstep(.70,.92,fine*grit*1.6);
    n=pitted(pitted(n,world,11.,1.5),world,37.,.75);
  }
#else
  const bool reef=false;
#endif
  vec3 light=normalize(vec3(sunFrame.xy,1.));
  vec3 view=normalize(vec3(eye.xy,stature)-world);
#if hall==8 && GROUND
  if (material==36) {
    // Light pours down the wall from under its cornice and fades toward the counter.
    float wash=1.05*smoothstep(${(Ft.low-1.2).toFixed(2)},${(Ft.low+Ft.rows*Ft.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${Ft.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${St[0]})<.002 || abs(phase-${St[1]})<.002 || abs(phase-${St[2]})<.002, tarmac=world.z<${(Ga+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(Me.x-Me.half-.25).toFixed(2)})*step(q.y,${ct.y.toFixed(2)}), way=(1.-smoothstep(${Me.half.toFixed(2)}+.25,${Me.half.toFixed(2)}+.25+aw,abs(ax-(${Me.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(he.east.half+.3).toFixed(2)},${(he.east.half+.3).toFixed(2)}+aw,abs(ax-(${he.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${Me.x.toFixed(2)},ax);
    vec2 slab=paving(q,vec2(1.9,1.9));
    float worn=cloud(vec3(q*.55,1.)), wetness=smoothstep(.42,.66,cloud(vec3(q*vec2(.8,.35),7.)));
    vec3 grass=vec3(.018,.044,.034)*(.6+.9*noise(q*vec2(9.,5.))), asphalt=vec3(.050,.056,.074)*(.75+.55*worn), concrete=vec3(.120,.124,.140)*(.82+.26*slab.y)*(1.-.45*slab.x)*(.85+.3*worn);
    base=mix(grass,asphalt,max(way,max(strip,yard)));
    base=mix(base,concrete,apron);
    // Rubber, where the wheels come down.
    if (q.x>0.) base*=1.-.45*strip*smoothstep(${(he.east.to-14).toFixed(1)},${(he.east.to-7).toFixed(1)},q.y)*(1.-smoothstep(${(he.east.to-5).toFixed(1)},${(he.east.to-1).toFixed(1)},q.y))*(1.-smoothstep(.35,.75,abs(abs(ax-(${he.east.x.toFixed(2)}))-.45)));
    // Paint: white on the runways, yellow for the way to a gate.
    float r=abs(ax-(${he.east.x.toFixed(2)})), white=0., yellow=0., top=q.x>0. ? ${he.east.to.toFixed(2)} : ${he.west.to.toFixed(2)};
    float within=step(${he.east.from.toFixed(2)},q.y)*step(q.y,top);
    white=within*(1.-smoothstep(.045,.045+aw,abs(r-2.12)));
    white=max(white,within*(1.-smoothstep(.055,.055+aw,r))*(1.-smoothstep(.30,.30+e.y,abs(fract(q.y/2.4)-.5)*1.)));
    float keys=(1.-smoothstep(.27,.27+aw/.52,abs(fract(r/.52)-.5)))*step(r,1.95)*step(.16,r);
    white=max(white,keys*max(step(top-2.1,q.y)*step(q.y,top-.35),step(${he.east.from.toFixed(2)}+.35,q.y)*step(q.y,${he.east.from.toFixed(2)}+2.1)));
    white=max(white,within*(1.-smoothstep(.30,.30+aw,abs(r-1.0)))*(1.-smoothstep(.75,.75+e.y,abs(q.y-top+6.))));
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${Me.x.toFixed(2)}))))*step(${Me.from.toFixed(2)},q.y)*step(q.y,${Me.to.toFixed(2)});
    ${Bo.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${Me.x.toFixed(2)}));`).join(" ")}
    ${Bo.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
    float scuff=.55+.45*smoothstep(.30,.55,noise(q*7.));
    base=mix(base,vec3(.62,.64,.66),white*scuff);
    base=mix(base,vec3(.72,.50,.10),yellow*scuff*.85*(1.-white));
    n=normalize(vec3((noise(q*1.7)-.5)*.05,(noise(q*1.7+9.)-.5)*.05,1.));
  }
#endif
  float face=max(0.,dot(n,light));
  float shadow=lit(n);
  float sky=.5+.5*n.z;
  vec3 ambient=mix(vec3(.29,.21,.24),vec3(.56,.67,.86),sky);
  float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
  float spec=max(0.,dot(n,normalize(view+light)));
  vec3 key=vec3(1.,.81,.54);
  if(hall==2) key=vec3(1.,.47,.68);
  if(hall==3 || hall==6) key=vec3(.42,.92,1.);
  if(hall==4) key=vec3(1.,.59,.31);
  // On the airfield it is night: the moon is all that lights what the lamps do not.
  if(hall==1) { key=vec3(.60,.74,1.)*.72; ambient*=vec3(.50,.56,.72); }
  // Ease large pale floors below white, so the slabs and shadows keep their detail.
  float ease=material==1 && side.z>.9 ? .80 : 1.;
  vec3 rgb=base*(ambient+key*(.18+.83*shadow)*face)*ease;
  if (metal && hall!=6) {
    // Metal has no colour of its own but what it mirrors, tinted.
    vec3 seen=surroundings(reflect(-view,n));
    rgb=mix(rgb*.42,seen*mix(base*1.35,vec3(1.,.93,.80),fresnel*.6)*(.55+.55*shadow),.72);
  }
  rgb+=key*shadow*pow(spec,sheen.x)*sheen.y;
  rgb+=fresnel*mix(vec3(.075,.16,.22),key,.33)*.31;
  if(metal) rgb+=vec3(.10,.050,.012);
  // The sculpture in the middle of a study room lights what stands around it.
#if hall==0 || hall==2 || hall==4 || hall==5
  if (hall==0 || hall==2 || hall==4 || hall==5) {
    vec3 to=vec3(0.,hall==5 ? 4.5 : 2.42,2.2)-world;
    float far=dot(to,to);
    vec3 lamp=hall==2 ? vec3(1.,.56,.30) : hall==4 ? vec3(.25,.80,.85) : vec3(.22,.74,.95);
    rgb+=base*lamp*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*2.6/(1.+far);
    if (side.z>.9 && world.z<.03) {
      // Polished stone carries a soft reflection of it toward the visitor.
      vec3 mirror=reflect(-view,vec3(0.,0.,1.));
      vec3 hit=world+mirror*max(0.,(to.y)/max(mirror.y,.05));
      vec2 off=(hit.xz-vec2(0.,2.2))/vec2(1.5,1.1);
      rgb+=lamp*.20*exp(-dot(off,off))*step(world.y,2.4);
    }
  }
#endif
#if PLAIN
  float spike=0., rest=1.;
#if hall>=0
  // The hall's light comes through the door behind the visitor and falls along the floor.
  {
    const float front=hall==6 ? ${bt.at(6).toFixed(2)} : ${bt.at(0).toFixed(2)};
    vec3 to=vec3(0.,front-.6,1.5)-world, warm=vec3(1.,.62,.30);
    float far=dot(to,to), spread=abs(world.x)/max(.4,world.y-front+2.);
#if STONE
    // The museum's own doorway is dim, so that the eye goes out to the world. The passage begins behind the wall's face,
    // not at it, where rounding would choose between the two.
    bool within=world.y<front-.02;
    if (within) { rgb*=.22; warm=vec3(1.,.74,.49); }
    float strength=within ? .46 : 2.6*(1.-smoothstep(.25,.75,spread))*(material>=256 ? .45 : 1.);
#else
    float strength=world.y>front ? 2.6*(1.-smoothstep(.25,.75,spread)) : 3.2;
#endif
    rgb+=base*warm*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*strength/(1.6+far);
  }
#endif
#if hall==8
  // Little of the lamps' light reaches into the passage at the door.
  vec3 lamps_=lamplight(world,n)*(world.y<${(bt.at(8)-.02).toFixed(2)} ? .25 : 1.);
  // Brass keeps its reflections and only warms to the lamps; everything else is lit by them.
  rgb=material==0 ? rgb*.80+vec3(.80,.56,.30)*min(lamps_,vec3(1.1))*.20 : mix(rgb,base*lamps_*ease,.62);
  if (material==34 || material==35) {
    // A letter is lit from both sides, so it reads whichever way it lies; its seal has the colour of its kind.
    int k=int(phase*${qo.length}.);
    vec4 how=mail[2*k+1];
    vec3 ink=inks[kindOf[k]];
    rgb=material==35 ? ink*(.62+.5*how.w) : base*(.62+.30*abs(n.z)+.12*n.x)+ink*how.w*.55;
    glow=.16+.5*how.w;
  }
  if (material==14) { rgb=vec3(.10,.42,.22)*(1.1+.5*max(0.,-n.y))+vec3(.5,.9,.5)*fresnel*.25; glow=.30; }
#endif
#if hall==0
  // The orrery's lamp lights its worlds on the side that faces it.
  {
    vec3 to=vec3(${Fr[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${sa(2)});
  if (material==3 && world.z>.05) { rgb+=spike*vec3(1.05,.42,.36); glow=.75*spike; }
  // The nucleus of the great cell lights the cell from inside.
  {
    vec3 to=vec3(0.,7.6,6.5)-world;
    float far=dot(to,to);
    if (material==3) rgb+=base*vec3(2.2,.75,1.5)*(.3+.7*max(0.,dot(n,to*inversesqrt(far))))*2.2/(.6+far);
  }
#endif
  if(material==4 || material==5 || material==8) {
    rgb=base;
    glow=material==8 ? .15 : .55;
#if hall==8
    // The gate brightens as each letter passes through it.
    if (material==8 && abs(world.x)<.5 && abs(world.y-${Po[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${qo.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
      reading=min(1.,reading);
      rgb=base*(.55+.35*n.z+.25*n.x)+vec3(.10,.12,.16)*fresnel+vec3(1.,.82,.80)*reading*.7;
      glow=.22+.7*reading;
    } else if (material!=8) { rgb=base*.92; glow=.7; }
#endif
    if (material==8 && (hall==0 || hall==4)) { rgb=phase>.5 ? vec3(1.,.88,.60) : vec3(.80,1.,1.); glow=1.; }
    else if (traced(world,phase,material) || (hall==2 && phase>0. && world.y>1.6 && abs(world.x)<1.9)) {
      // The trace is coloured by model time, and lights run along it in that order.
      vec3 early=hall==2 ? vec3(.86,.22,.42) : vec3(.13,.36,.86), late=hall==2 ? vec3(1.,.78,.38) : vec3(.42,.95,.95);
#if hall==0
      // The second path, a millionth of a unit away at the start.
      if (material==5) { early=vec3(.80,.43,.15); late=vec3(1.,.76,.36); }
#endif
      float head=comet(phase,.045,3.);
      vec3 body=mix(early,late,smoothstep(.05,.95,phase))*(.62+.12*n.z);
      rgb=body+vec3(1.,.96,.86)*min(1.,head)*.85;
      glow=.16+.84*min(1.,head);
#if hall==0 || hall==4
      // Set going, the trace is drawn again: brightest behind its bead, dimmer the longer ago.
      float on=acting(hall==0 ? ${sa(0)} : ${sa(4)}), at=drawing();
      float fresh=wake(phase,at,hall==0 ? 13. : 11.), hot=wake(phase,at,420.);
      vec3 tint=material==5 ? vec3(1.,.70,.28) : vec3(.36,.88,1.);
#if hall==4
      // The fold: where the path climbs off its disc and is thrown back.
      tint=mix(tint,vec3(1.,.70,.28),smoothstep(1.15,1.5,world.y));
#endif
      rgb=mix(rgb,body*(hall==4 ? .62 : .46)+tint*fresh*.9+hot,on);
      glow=mix(glow,.05+.75*fresh+.2*hot,on);
#else
      rgb=rgb*mix(1.,rest,.7)+vec3(1.,.62,.42)*burst(world.z+.30*(world.y+5.))*.8;
#endif
#if hall==1
    } else if (craft) {
      // Cabin windows.
      rgb=base*.95; glow=.30;
#endif
    } else if (hall==1 && phase>0. && world.z<.2) {
      // Approach lights chase toward the threshold, as on a real runway.
      float head=comet(phase,.42,1.);
      rgb=base*(.42+.75*head);
      glow=.12+.88*min(1.,head);
    } else if (hall==1 && phase>.5) {
      float head=comet((phase-.5)*2.,.09,1.);
      rgb=base*.62+vec3(1.,.95,.8)*min(1.,head)*.7;
      glow=.12+.88*min(1.,head);
    } else if (hall==5 && phase>0.) {
      // Each cell keeps the order the ant last turned it, so the highway is always written last.
      float head=comet(phase,.06,1.);
      // Started again, the newest tiles burn white where the ant has just been.
      if (since>=0.) head=1.6*acting(${sa(5)})*wake(phase,since/${(Se[5].lasts-1).toFixed(1)},70.);
      rgb=mix(vec3(.30,.70,.78),vec3(1.,.74,.36),smoothstep(.86,.91,phase))*(.72+.2*n.z-.12*n.x)+vec3(.8,.9,.8)*min(1.,head)*.5;
      glow=.22+.7*min(1.,head);
    } else if (hall==4 && phase>0.) {
      float head=comet(phase,.07,2.);
      rgb=base*(.66+.5*head);
      glow=.18+.8*min(1.,head);
    } else if (hall==2) {
      // Spikes climb the fibres and fire their tips; the terminals along the path rise from shade.
      float fire=pow(.5+.5*sin(world.z*1.6-clockTime*1.9+world.y*.8+world.x*.35),6.);
      fire=max(fire*rest,spike);
      if (material==8) rgb=mix(vec3(.17,.03,.13),base,smoothstep(.02,world.z>1. ? .5 : .85,world.z))*(.62+.25*face+.35*fire);
      else rgb=base*(.62+.5*fire);
      glow=(material==8 ? .06 : .16)+.6*fire;
    } else if (hall==7) {
      // Petals and pollen only catch the light.
      { rgb=base*(ambient*1.12+key*(.22+.55*shadow)*(.4+.6*abs(dot(n,light)))); glow=0.; }
    } else if (hall==6) { if (reef) { rgb*=.8; glow=0.; } }
    else if (hall==1 && material==4) { rgb*=.80; glow=.22; }
  }
#endif
#if hall==6
  bool lamplit=!reef && (material==4 || material==5 || material==26 || material==34);
  if (reef) {
    // Sunlight fades and turns blue on its way down.
    rgb*=jewel ? vec3(.92,1.12,1.10)*(.40+.60*smoothstep(.5,2.5,world.z)) : (.16+daylight(world.z))*vec3(.98,.96,.92);
  } else if (!lamplit) {
    // The floors are dark terrazzo, flecked with shell, in slabs edged with pewter.
    if (side.z>.9 && world.z<.02 && material==2) {
      vec2 slab=paving(world.xy,vec2(1.6,1.6)), g=world.xy*27.+1.3*noise(world.xy*9.), cell=floor(g);
      float chip=hash(cell), fine=(1.-smoothstep(.3,1.2,max(fwidth(g.x),fwidth(g.y))));
      base=vec3(.055,.085,.13)*(.86+.28*slab.y);
      base=mix(base,mix(vec3(.72,.74,.70),vec3(.20,.62,.62),step(.5,fract(chip*17.))),step(.90,chip)*(1.-smoothstep(.2,.46,length(fract(g)-.5)))*fine*.26);
      base=mix(base,vec3(.24,.32,.40),slab.x*.55);
    }
    float shine=material==10 ? .34 : material==19 ? .22 : side.z>.9 ? .05 : .09;
    vec3 across, along;
    faceAxes(side,across,along);
    // Dark timber and plaster take the lantern light below and leave the ceiling to the sea.
    float gloom=mix(1.,.42,smoothstep(2.6,7.,world.z));
    if (material==2 && side.z<.5 && world.z<1.32 && world.z>.02) {
      // The halls wear glazed tiles to shoulder height, laid like scales, no two fired alike.
      if (world.z>1.27) { base=vec3(.050,.042,.045)*(.7+.5*grain.b); shine=.20; }
      else {
        vec4 tile=scales(p/.155);
        base=mix(vec3(.016,.040,.105),vec3(.026,.105,.185),tile.w*tile.w);
        base=mix(base,vec3(.42,.50,.56),step(.987,tile.w));
        base*=.84+.28*grain.r;
        n=normalize(flatFace+(across*tile.x+along*tile.y)*.34);
        base*=1.-.75*tile.z;
        shine=.50*(1.-tile.z);
      }
    } else if (material==2 && side.z<.5 && world.z>1.32 && abs(world.x)<6.6 && (world.y<.001 || world.y>15.999)) {
      // Above them, upright slats of charred cedar stand a finger apart before the wall.
      float u=dot(world,across)/.092, e=fwidth(u), q=fract(u)-.5, board=hash(vec2(floor(u),3.));
      float slat=1.-ruled(u,.17), clear=1.-smoothstep(.22,.7,e);
      base=mix(vec3(.014,.016,.026),vec3(.185,.130,.100)*(.70+.55*board+.35*noise(vec2(u*9.,world.z*1.6))),slat)*gloom;
      n=normalize(flatFace+across*q*1.5*clear*slat);
      shine=.10*slat;
    } else if (material==2 && side.z>.9 && world.z>2.2) {
      // Overhead run fine battens, with the dark between them.
      float u=(abs(world.x)<6.9 ? world.y : world.x>14. ? world.y : world.x)/.155;
      base=mix(vec3(.010,.012,.022),vec3(.095,.072,.066),1.-ruled(u,.26))*.8;
      shine=.04;
    } else if (material==2 && side.z<.5 && world.z>1.32) {
      // The passages and the gallery are plastered the blue of deep water, drawn smooth by hand.
      base=mix(vec3(.030,.052,.108),vec3(.046,.082,.150),cloud(world*vec3(.9,.9,2.6)))*(.9+.18*grain.r)*gloom;
      shine=.07;
    }
    if (material==35) { base=vec3(.30,.25,.21)*(.45+.75*noise(vec2(world.x*70.,world.z*3.))); shine=.14; }
    if (material==36) { base=vec3(.050,.040,.040)*(.62+.75*noise(vec2(dot(world,across)*46.,dot(world,along)*2.2)))*mix(1.,gloom,.6); shine=.12; }
    if (material==12) { base*=vec3(1.18,1.42,1.60); shine=.13; }
    if (material==29) { base=vec3(.20,.23,.27); shine=.30; }
    if (material==21) {
      // Indigo cloth, and one white crest across the three leaves: waves inside a ring.
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((zo[0]+zo[1])/2-.02).toFixed(3)});
      float d=length(q), e=fwidth(d)+.002, weave=.86+.14*sin(world.y*900.)*sin(world.z*900.);
      vec2 cell=vec2(fract(q.x/.17+.5*mod(floor(q.y/.055),2.))-.5,fract(q.y/.055)*.32);
      float ring=abs(fract(length(cell)*4.6)-.5), mark=(1.-smoothstep(.235,.235+e,d))*smoothstep(.16,.26,ring)*(1.-smoothstep(.02,.05,e));
      mark=max(mark,(1.-smoothstep(.012,.012+e,abs(d-.262))));
      base=mix(vec3(.022,.040,.135)*(.8+.4*cloud(world*3.)),vec3(.74,.70,.62),mark)*weave;
      shine=0.;
    }
    if (material==28) {
      // Each sign shows its own cell of the sheet they were drawn on.
      int which=int(phase*8.);
      const vec3 middle[${Xe.length}]=vec3[${Xe.length}](${Xe.map(([t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 right[${Xe.length}]=vec3[${Xe.length}](${Xe.map(([,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 upward[${Xe.length}]=vec3[${Xe.length}](${Xe.map(([,,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${Xe.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${Eo[0].toFixed(4)},-dot(from,upward[which])/${Eo[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${Mo[0].toFixed(3)},${Mo[1].toFixed(3)},1.12);
      float round1=atan(q.y,q.x)*8./6.28318, seam=abs(fract(round1)-.5), belt=abs(q.z);
      float edge=min((.5-seam)*.68,abs(belt-.55));
      vec2 stud=vec2(edge-.045,fract((abs(belt-.55)<.08 ? round1*9. : q.z*13.))-.5)*vec2(1.,.075);
      float rivet=(1.-smoothstep(.010,.016,length(stud))), weep=cloud(vec3(round1*2.6,q.z*.7,3.))*smoothstep(-.6,.7,-q.z+.4);
      float chip=smoothstep(.66,.72,cloud(world*11.)+.16*(1.-smoothstep(.0,.05,edge)));
      base=vec3(.56,.50,.40)*(.72+.35*cloud(world*4.));
      base=mix(base,vec3(.42,.16,.06),smoothstep(.40,.66,weep)*.65);
      base=mix(base,vec3(.26,.15,.10)*(.6+.8*noise3(world*60.)),chip);
      base*=1.-.55*(1.-smoothstep(.0,.012,edge));
      base+=vec3(.18,.15,.10)*rivet;
      n=normalize(pitted(n,world,26.,.25)+n*rivet*.4);
      shine=.30*(1.-chip);
    }
    if (material==19) {
      // Old leather: a fine pebble, creased and polished where people sit.
      vec3 c=cups(p*92.);
      float clear=1.-smoothstep(.4,1.2,max(fwidth(p.x),fwidth(p.y))*92.);
      base=mix(vec3(.30,.055,.045),vec3(.50,.12,.07),cloud(world*3.))*mix(1.,.62+.6*smoothstep(.0,.35,c.y),clear);
      n=normalize(n+(vec3(c.y,-c.y,0.)-.2)*.12*clear);
    }
    // Old bone: ivory gone the colour of tea in its hollows, pitted where it was once alive.
    if (material==18) { base=mix(vec3(.62,.55,.44),vec3(.84,.79,.69),smoothstep(.20,.70,cloud(world*vec3(2.,7.,7.))))*(.86+.18*noise3(world*70.)); n=pitted(n,world,58.,.45); shine=.05; }
    vec3 fill=indoors(world,n,sky);
    // Small lamps in the floor warm the bones from underneath, and the sea edges them with blue.
    if (material==18 && world.z>3.) fill+=vec3(1.,.82,.62)*(.06+.38*max(0.,-n.z)+.16*max(0.,world.y<0. ? -n.y : world.x>14. ? n.x : n.y));
    if (material==28) fill+=vec3(1.05,.98,.88);
    rgb=base*fill*1.75;
    // Metal and enamel catch the window as a soft sheen.
    vec3 glint=reflect(-view,n);
    vec3 mirrored=indoorsSeen(world,glint);
    if (material==0) {
      // The frame of the tunnel and the dome is dark sea-blue steel, so that the eye goes past it to the water. The
      // fittings everywhere else are pewter: they give the light back with most of its colour gone.
      float from=distance(world.xy,vec2(0.,${pn.y.toFixed(1)}));
      // The lines along the tunnel's floor belong to the frame; the nautilus in the dome's floor does not.
      bool frame=world.y>-.1 && world.y<16.1 && (from<3.15 ? world.z>.03 || abs(world.x)>1. && from>2.6 : abs(world.x)<1.5);
      base=(frame ? vec3(.20,.29,.40) : vec3(.80,.84,.88))*(.84+.24*grain.r);
      vec3 calm=mix(mirrored,vec3(dot(mirrored,vec3(.30,.45,.25))),frame ? .45 : .62);
      rgb=mix(rgb,vec3(dot(rgb,vec3(.3,.5,.2))),frame ? 1. : .5)*(frame ? vec3(.155,.205,.27) : vec3(.30))
        +calm*mix(base*1.4,vec3(.90,.96,1.),fresnel*.7)*(frame ? .78 : 1.);
    }
    else rgb+=mirrored*shine*(.25+1.6*fresnel);
  }
  if (material==26 && !reef) {
    // Lantern paper: brightest round the flame, with the fibres of the sheet showing through.
    float near=4.;
    vec3 flame=vec3(0.);
    const vec3 lamps[LAMPS]=vec3[LAMPS](${ra.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<LAMPS;i++) if (distance(lamps[i],world)<near) { near=distance(lamps[i],world); flame=lamps[i]; }
    rgb=mix(vec3(.62,.35,.16),vec3(1.,.86,.62),exp(-7.*pow(abs(world.z-flame.z),2.)))*(.80+.24*noise(vec2(dot(world.xy,vec2(1.))*60.,world.z*9.)));
  }
  if (material==34) {
    // Screens of paper on a hemp-leaf lattice, lit from behind.
    vec2 q=vec2(world.z,world.x)/.24;
    // Its triangles, each split by how near a point is to every side.
    vec2 c=fract(vec2(q.x-q.y*.57735,q.y*1.1547));
    vec3 b=c.x+c.y<1. ? vec3(c,1.-c.x-c.y) : vec3(1.-c,c.x+c.y-1.);
    float w=min(b.x,min(b.y,b.z)), e=max(fwidth(q.x),fwidth(q.y));
    // From each triangle's middle a line runs to every corner, and from there on along its sides.
    float second=b.x+b.y+b.z-w-max(b.x,max(b.y,b.z));
    float spoke=abs(second-w), wood=max((1.-smoothstep(.040,.040+e,w)),(1.-smoothstep(.050,.050+e,spoke)));
    wood=mix(wood,.30,smoothstep(.28,.8,e));
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((To[0]+To[1])/2).toFixed(2)})))+.10*noise(q*9.);
    rgb=mix(vec3(.98,.80,.56)*even*.80,vec3(.070,.045,.034),wood);
  }
  // Pale bone faces the sea's light. Seen across the tank it would shine like a lamp, so it dims and greys with the water.
  if (material==18) rgb=mix(rgb,vec3(.50,.54,.52)*dot(rgb,vec3(.3,.5,.2)),.85*smoothstep(.5,6.,wet(vec3(eye.xy,stature),world)));
#if STONE
  // The sea's light hardly reaches into the passage at the door, which the lit doors warm as they do every other.
  // The wall to either side stands as far back as the passage and keeps its own light.
  if (world.y<${(bt.at(6)-.02).toFixed(2)} && abs(world.x)<${(bt.half+.12).toFixed(2)} && material!=5) {
    vec3 to=vec3(0.,${(bt.at(6)-.6).toFixed(2)},1.5)-world;
    float far=dot(to,to);
    rgb=rgb*.20+base*vec3(1.,.80,.60)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*.40/(1.6+far);
  }
#endif
  // Whatever lies between the visitor and this point is seen through that much water.
  rgb=through(rgb,vec3(eye.xy,stature),world);
#endif
#if hall==7
  if (hall==7) {
    if (material==26) {
      // Lantern panes breathe like a flame.
      rgb=base*(1.02+.07*sin(clockTime*3.1+world.x*5.+world.y)+.05*sin(clockTime*7.7+world.y*3.));
      glow=.62;
    } else if (world.y>8.6) {
      // Lanterns pool warm light on the stone, moss and timber round the pond.
      vec3 lamps[7]=vec3[7](vec3(-4.45,17.55,.42),vec3(4.35,12.9,.42),vec3(-2.35,9.45,.42),vec3(2.35,9.45,.42),vec3(0.,14.4,.85),vec3(0.,22.,2.34),vec3(-3.35,23.1,.5));
      for (int i=0;i<7;i++) {
        vec3 to=lamps[i]-world;
        if (i==4) to.xy=vec2(2.2*sign(world.x),14.4+1.7*sign(world.y-14.4))-world.xy;
        if (i==6) to.x=3.35*sign(world.x)-world.x;
        float far=dot(to,to);
        rgb+=base*vec3(1.,.58,.24)*(.35+.65*max(0.,dot(n,to*inversesqrt(far))))*.38/(.22+far);
      }
    }
#if GROUND
    if (world.z<-.1 && pondField(world.xy)<1.08) {
      // On the pond's floor: a soft shadow for every koi, then the water above it.
      float cover=1.;
      if (material==22) for (int i=0;i<26;i++) {
        vec2 q=world.xy-koi[i].xy, at=vec2(dot(q,koi[i].zw),dot(q,vec2(-koi[i].w,koi[i].z))*3.2);
        cover*=1.-.55*exp(-dot(at,at)*1.6);
      }
      rgb=immersed(rgb*cover,world,vec3(eye.xy,stature),shadow,clockTime);
    }
#else
    // Stems and piers fade into the green below the waterline.
    if (world.z<-.1 && pondField(world.xy)<1.) rgb=mix(rgb*vec3(.55,.82,.78),vec3(.012,.115,.125),1.-exp((world.z+.1)*2.2));
    if (material==13 || material==18 || material==30 || material==31 || material==32) {
      // Petals and thin leaves pass light on: a crown glows from within, most where the moon is behind it.
      float behind=pow(max(0.,-dot(view,light)),2.);
      vec3 lit1=base*(material==32 ? vec3(1.15,.95,.8) : vec3(1.04,.86,.90));
      rgb=mix(rgb,lit1*(.86+.30*sky+.9*behind),.46);
    }
#endif
    rgb*=vec3(1.05,1.,.93);
    // Night mist lies on the pond and thins with height; a sight line gathers it as it passes through.
    vec3 line=world-vec3(eye.xy,stature);
    float drop=min(-.05,world.z-stature), low=(exp(-2.6*max(0.,world.z+.1))-exp(-4.9))/(-2.6*drop);
    vec2 over=eye.xy+line.xy*.72;
    float bank=(1.-smoothstep(.55,1.5,pondField(over)))*(.45+.9*noise(over*.55+vec2(clockTime*.045,-clockTime*.03)));
    rgb=mix(rgb,vec3(.30,.47,.50),(1.-exp(-.30*bank*low*length(line)))*step(world.z,1.7)*(1.-.7*glow));
  }
#endif
#if hall<0
  if (hall<0) {
    // The clerestory lights rake the fluting and reflect along the floor.
    float arch=mod(az+.523599,1.047198)-.523599;
    vec2 pier=vec2(abs(sin(arch))*length(world.xy)-2.08,cos(arch)*length(world.xy)-5.85);
    float d=dot(pier,pier);
    rgb+=vec3(1.,.56,.22)*(.18/(.06+d+pow(abs(world.z-3.66),2.))+.075/(.55+d))*(material==5 ? 0. : 1.);
    // The reading lamp over the guest book lights what lies below its shade.
    vec3 to=vec3(${Ar.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${Zn}
    ${Qn}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${la.length}]=vec2[${la.length}](${la.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${la.length};i++) {
      vec3 to=vec3(masts[i],${$r.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(ct.y-ct.deep).toFixed(2)}-world.y))*step(abs(world.x),${ct.half.toFixed(1)})*step(world.y,${ct.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${he.east.x.toFixed(2)}))-(${he.east.half.toFixed(2)})), b=(fract((world.y-(${he.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(he.east.to+1).toFixed(1)} : ${(he.west.to+1).toFixed(1)})*step(${(he.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${Me.x.toFixed(2)}))-(${Me.half.toFixed(2)})); b=(fract((world.y-(${(Me.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(Me.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${Ga.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${Ga.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(ct.y-ct.deep-.1).toFixed(2)} && world.y<${ct.y.toFixed(1)} && !side1;
    rgb=vec3(1.,.66,.33)*(.52+.22*noise(vec2(u*3.1,4.)));
    if (hall1) {
      rgb*=.74+.42*smoothstep(0.,1.9,v)+.25*exp(-pow(abs(v-1.05)*7.,2.));
      vec2 cell=vec2(floor(u/.31),0.), at=vec2((fract(u/.31)-.5)*.31+.07*(hash(cell+3.)-.5),v);
      float who=step(.52,hash(cell)), body=length((at-vec2(0.,.12))/vec2(.034,.125)), head=length((at-vec2(0.,.262))/.026);
      rgb=mix(rgb,vec3(.10,.055,.05),who*max((1.-smoothstep(.85,1.15,body)),(1.-smoothstep(.8,1.2,head)))*.85);
      float pane=max((1.-smoothstep(.016,.016+wide,abs(fract(u/.52)-.5)*.52)),(1.-smoothstep(.013,.013+high,abs(v-.62))));
      rgb=mix(rgb,vec3(.045,.045,.07),pane*.9);
    }
    glow=.34;
  }
  if (material==34) { rgb=vec3(1.,.64,.34)*.50; glow=.10; }
#endif
#if hall==3
  ${Ba(Kt.tube)}
#elif hall==5
  ${Ba(Vt.tube)}
#elif hall==8
  ${Ba(So.tube)}
#endif
#if hall!=6 && hall!=8
  vec3 mist=hall==4?vec3(.58,.28,.22):hall==2?vec3(.16,.05,.18):hall==1?vec3(.055,.095,.175):vec3(.10,.17,.29);
  rgb=mix(rgb,mist,smoothstep(hall==1 ? 9. : 5.,hall==1 ? 40. : 18.,dist)*.45*(1.-.6*glow));
#endif
  #if hall==6
  // The cached reef keeps how far a face looks up, or marks a lamp, for the composite that lights it again.
  color=vec4(pixelate(rgb),lamplit ? .15 : .2+.8*max(n.z,0.));
#else
  color=vec4(pixelate(rgb),glow);
#endif
#endif
}`,Xo=`#version 300 es
precision lowp float;
void main() {}`,Yo=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${Ro}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,T,G){const D=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!D)throw Error("WebGL 2 unavailable");const C=qi(D),N=["murals.webp?v=8d6237cd01","signs.webp?v=865bf177d2"],y=N.map(()=>new Image),m=()=>{for(const k of y)k.removeAttribute("src")};try{G.throwIfAborted(),G.addEventListener("abort",m,{once:!0}),N.forEach((b,h)=>{y[h].src=new URL(b,import.meta.url)});const k=await Kr(D,t,v,T,G,y);return G.throwIfAborted(),k.close=C,k}catch(k){throw m(),C(),k}finally{G.removeEventListener("abort",m)}}async function Kr(t,v,T,G,D,C){const N=(r,u)=>[Yr,Hr].map(g=>g.replace(`
`,`
#define hall (`+r+`)
#define part (`+u+`)
#define OPEN `+Number(It(r))+`
`).replace("//firmament",()=>u===2&&It(r)?Ur(r):""));for(const r of[N(-1,-1),N(-1,3),cn,gn,Or,En,zn,Un,Nr,Yn,Kn])Xt(t,...r);const y=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:D}).then(r=>{if(!r.ok)throw Error("Missing room geometry");return r.arrayBuffer()}).catch(r=>{throw Object.assign(Error("The rooms did not download",{cause:r}),{again:!0})}),m=4+8*new DataView(y).getUint32(0,!0);if(m>=y.byteLength||(y.byteLength-m)%6)throw Error("Invalid mesh");const k=new Map,b={program:null};function h(r,u,g){let x=k.get(r+"/"+u);if(!x){const[M,I]=N(r,u),R=xo(t,M,I);x={program:R};for(const F of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist","turned","vista","galaxy","vantage","pixel","drifting"])x[F]=t.getUniformLocation(R,F);t.useProgram(R);for(const[F,j]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(R,F),j);if(t.uniform4f(t.getUniformLocation(R,"sunFrame"),...g),u===0){const F=j=>{const A={program:xo(t,M,j)};for(const _ of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])A[_]=t.getUniformLocation(A.program,_);return A};x.outline=F(Xo),(r===0||r===4)&&(x.drawing=F(Yo(r))),t.useProgram(R)}k.set(r+"/"+u,x)}return b.program=x.program,t.useProgram(x.program),x}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const d=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,d);const p=new Int16Array(y,4,(m-4)/2),K=on(),W=welded(K);for(let r=0;r<p.length;r+=4)p[r+2]===-105&&Math.hypot(p[r],p[r+1])<1e3&&(p[r+2]=-5);const E=new Int16Array(p.length+W.vertices.length);E.set(p),E.set(W.vertices,p.length),t.bufferData(t.ARRAY_BUFFER,E,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const z=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,z);const s=new Uint16Array(y,m),Y=new Uint16Array(s.length+W.index.length),ne=r=>[0,1,2].every(u=>p[4*s[r+u]+2]>8600)&&ge(r)>.5,ge=r=>{const[u,g,x]=[0,1,2].map(F=>[...p.subarray(4*s[r+F],4*s[r+F]+3)]),[M,I]=[g,x].map(F=>F.map((j,A)=>j-u[A])),R=[M[1]*I[2]-M[2]*I[1],M[2]*I[0]-M[0]*I[2],M[0]*I[1]-M[1]*I[0]];return Math.abs(R[2])/(Math.hypot(...R)||1)},[de,ue,le]=[[],[],[]],Pe=r=>[0,1,2].some(u=>p[4*s[r+u]+2]>8560);for(let r=0;r<s.length;r+=3)(ne(r)?ue:Pe(r)?le:de).push(...s.subarray(r,r+3));const Q=de.length;de.push(...le),s.set(de),s.set(ue,de.length),Y.set(s),Y.set(W.index.map(r=>r+p.length/4),s.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,Y,t.STATIC_DRAW);const f=[];for(let r=0,u;r<de.length;r=u){let g=1/0,x=-1/0,M=1/0,I=-1/0;u=Math.min(r+384,r<Q?Q:de.length);for(let R=r;R<u;R++){const F=4*Y[R],j=E[F]*.001,A=E[F+1]*.001;g=Math.min(g,j),x=Math.max(x,j),M=Math.min(M,A),I=Math.max(I,A)}f.push({start:r,end:u,x:(g+x)/2,y:(M+I)/2,r:Math.hypot(x-g,I-M)/2})}function U(r,u,g,x,M){const I=Math.sin(g),R=Math.cos(g),F=Math.hypot(1,x),j=M?de.length:Q;let A=0;t.enable(t.CULL_FACE);for(const _ of f){if(_.start>=j)break;const O=_.x-r,V=_.y-u;O*I+V*R+_.r*F>=Math.abs(O*R-V*I)*x||(_.start>A&&t.drawElements(t.TRIANGLES,_.start-A,t.UNSIGNED_SHORT,2*A),A=_.end)}A<j&&t.drawElements(t.TRIANGLES,j-A,t.UNSIGNED_SHORT,2*A),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,W.index.length,t.UNSIGNED_SHORT,2*s.length)}function L(r){const u=t.createTexture();return t.bindTexture(t.TEXTURE_2D,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,r),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),u}const re=T.map(L);await new Promise((r,u)=>{const g=()=>u(D.reason);if(D.aborted)return g();D.addEventListener("abort",g,{once:!0}),Promise.all(C.map(x=>x.decode())).then(r,u).finally(()=>D.removeEventListener("abort",g))}),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,C[0]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,C[1]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const ae=stone();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,ae),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,Ao,Ao,0,t.RGBA,t.UNSIGNED_BYTE,kn()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+Gi),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,Ua.size,Ua.size,Ua.frames,0,t.RED,t.UNSIGNED_BYTE,Nn()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const $=Ci(t,b),me=Di(t,b),P=Oi(t,b),ee=ln(t,b),ye=Dr(t,b),ot=Mn(t,b),Z=Tn(t,b),He=Pn(t,b),it=qr(t,b),Ee=Wn(t),Ue=Wi(t,b,{8:Yi,...Zi,...jo},()=>v.dispatchEvent(new Event("reprinted"))),Ie=Xn(t,b,{3:Kt.tube,5:Vt.tube,8:So.tube}),gt=Hn(t,b),Te=Br(t),H=[0,1,0,0];let ze=null,xe,ft=null,se=-1;const dt=t.createBuffer(),Lt=t.createBuffer(),Be=t.createBuffer();let Ce=-1,$t=0,Ke=0,ht,mt;const nt=document.querySelector(".rotunda .quality"),Ae=frameBudget(),Ve=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function De(r,u,g,x){const M=v.clientWidth,I=v.clientHeight,R=Math.min(2,devicePixelRatio),F=Ae.sample(r,M,I,R,u,g,x),j=u?R:3840/Math.max(M,I),A=Math.min(j,F/Math.max(M,I),Math.sqrt(8294400/(M*I)),Ve/Math.max(M,I)),[_,O]=bufferSize(M,I,A);return(_!==v.width||O!==v.height)&&(v.width=_,v.height=O,Ae.resetSamples()),[_,O]}function Le(r,u,g){return r<0?[Math.min(u*1.65,g*1.22),na.gallery]:[Math.min(u*(r===6?1.64:1.24),g*1.16),r===6?na.tank:r===7?na.garden:na.gallery]}function Ze(r,u,g,x,M,I,R,F,j){const[A,_]=Le(x,R,F),O=Math.max(-.9,Math.min(1.05,Wo+(x===7?.27*mn(r,u):pt[x]?.raised?.(u)??0)+I)),V=ft!==null&&M-ft<Se[x]?.lasts?M-ft:-1,fe=x===0||x===4;x!==Ce&&fe&&(mt=Fo(x,G));const X=x===8&&yr(M,V);return{x:r,y:u,angle:g,room:x,time:M,look:I,w:R,h:F,frame:_,lift:O,since:V,mail:X,hands:qa(x)&&Na(),camera:[r,u,Math.sin(g),Math.cos(g),j],zoom:[A/R,A/F],lead:V>=0&&fe&&On(x,mt,V),filled:X&&xr(M,V),planes:x===1&&Ir(M),fish:x===7&&ye.at(M,xe,_)}}function oe(r,u,g=u.room){const{time:x,frame:M,lift:I,since:R,camera:F,zoom:j,lead:A,mail:_,filled:O,planes:V,fish:fe}=u,X=h(g,r,M);if(t.uniform2f(X.scale,...j),t.uniform1f(X.lift,I),t.uniform4f(X.eye,...F.slice(0,4)),t.uniform1f(X.stature,F[4]),t.uniform4f(X.dial,0,0,0,0),t.uniform1f(X.clockTime,x),u.hands&&t.uniform2f(X.wallClock,...u.hands),t.uniform1f(X.since,R),X.vista&&Te.bind(X,g,u),X.hoist&&t.uniform3f(X.hoist,...H.slice(0,3)),A&&t.uniform3fv(X.heads,A),_&&(t.uniform4fv(X.mail,_),t.uniform4fv(X.posted,O)),V&&t.uniform4fv(X.fleet,V),fe){const ie=xe&&x-xe.at<jr;t.uniform4fv(X.koi,fe),t.uniform4f(X.fed,...ie?[xe.x,xe.y,x-xe.at,1]:[0,0,0,0])}return X}function pe(r){const u=[];let g=tn(r,G,u);Ke=g.length/4-g.solid,u.length&&(g=fa(g,ee.plant(u)),t.bindBuffer(t.ARRAY_BUFFER,dt));const x=inParts(g.subarray(0,g.length-4*Ke),r),M=Ke?fa(x.mesh,g.subarray(-4*Ke)):x.mesh,{vertices:I,normals:R,index:F}=welded(M,Rn(M));t.bindBuffer(t.ARRAY_BUFFER,Be),t.bufferData(t.ARRAY_BUFFER,R,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,dt),t.bufferData(t.ARRAY_BUFFER,I,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,F,t.STATIC_DRAW),$t=g.length/4-Ke,ht=x.ends.map((j,A)=>{const _=A?x.ends[A-1]:0;return{start:_,count:j-_,chunks:Oa(r)?roomChunks(x.mesh.subarray(4*_,4*j)):null}}),k.has(r+"/0")||(Xt(t,N(r,0)[0],Xo),(r===0||r===4)&&Xt(t,N(r,0)[0],Yo(r)),ht.forEach((j,A)=>{(j.count||!A)&&Xt(t,...N(r,A))})),Ce=r}function $e(r){r>=0?(t.bindBuffer(t.ARRAY_BUFFER,dt),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Lt),r!==Ce&&pe(r),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,Be),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,d),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,z),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const kt=r=>{r>=0?t.drawElements(t.TRIANGLES,$t,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,s.length+K.solid,t.UNSIGNED_SHORT,0)};function Mt(r){const{x:u,y:g,angle:x,room:M,time:I,frame:R,lift:F,since:j,camera:A,zoom:_,lead:O,mail:V,planes:fe}=r,X=h(M,0,R),ie=O?X.drawing:X.outline;function wt({start:ke,count:Ge,chunks:Je}){Je?visibleRanges(Je,u,g,x,_[0],(vt,et)=>t.drawElements(t.TRIANGLES,et,t.UNSIGNED_INT,4*(ke+vt))):t.drawElements(t.TRIANGLES,Ge,t.UNSIGNED_INT,4*ke)}t.useProgram(ie.program),t.uniform4f(ie.eye,...A.slice(0,4)),t.uniform1f(ie.stature,A[4]),t.uniform2f(ie.scale,..._),t.uniform1f(ie.clockTime,I),r.hands&&t.uniform2f(ie.wallClock,...r.hands),t.uniform1f(ie.lift,F),t.uniform1f(ie.since,j),O&&t.uniform3fv(ie.heads,O),V&&t.uniform4fv(ie.mail,V),fe&&t.uniform4fv(ie.fleet,fe),t.colorMask(!1,!1,!1,!1),ht.forEach(wt),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),ht.forEach((ke,Ge)=>{ke.count&&(oe(Ge,r),wt(ke))}),t.depthFunc(t.LESS),t.depthMask(!0)}function _e(r,u){t.enable(t.BLEND),r(),t.depthMask(!1),u(),t.depthMask(!0),t.disable(t.BLEND)}const Oe=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function _t(r,u,g){const{x,y:M,angle:I,time:R,w:F,h:j,lift:A,camera:_,zoom:O}=r,V=g&&Ae.light,fe=dn(ee.at(R));me(F,j,[x,M,I,A,_[4]].join(","),()=>Mt(r),_,O,A,R,fe,u),ee(R,_,O,A,se,fe,V),Z(R,_,O,A),_e(Oe,()=>{He(R,_,O,A,j,V),ee.film(R,_,O,A,se),ot(R,_,O,A)})}const qt=r=>{It(r.room)&&Te.draw(r.room,r,an(r.room),ce.still)};function da(r){Mt(r),qt(r),ye.draw(r.time,r.camera,r.zoom,r.frame,se,xe,r.lift),oe(2,r),_e(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,Ke,t.UNSIGNED_INT,4*$t),ye.film(se)})}function Qe(r){Mt(r),qt(r),Ie.draw(r.room,r.time,r.camera,r.zoom,r.lift),Ue.draw(r),r.planes&&_e(()=>t.blendFunc(t.ONE,t.ONE),()=>it(r.time,r.camera,r.zoom,r.lift,r.h,r.planes))}function be(r){oe(3,r);const u=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,ue.length,t.UNSIGNED_SHORT,2*de.length),t.disable(t.CULL_FACE)};t.depthMask(!1),u(),t.depthMask(!0),Nt(r.x,r.y,r.angle,r.zoom[0],oe(-1,r).dial,!0),t.colorMask(!1,!1,!1,!1),u(),t.colorMask(!0,!0,!0,!0),_e(Oe,()=>gt(r.camera,r.zoom,r.lift,H))}function ut(r){ze.bind(),oe(3,r,10),t.depthMask(!1),ze.vault(),t.depthMask(!0),$e(-1);const{dial:u}=oe(-1,r);Nt(r.x,r.y,r.angle,r.zoom[0],u,!1),ze.bind(),ze.draw(),_e(Oe,()=>ze.signs(u)),t.uniform4f(u,0,0,0,0),$e(-1),_e(Oe,()=>gt(r.camera,r.zoom,r.lift,H))}function ve(r,u){Ee.draw(r,u),u&&P.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const pt={};function Et(r,u,g){const x=pt[r.room],M=x.sheen??0;x.draw(r,u,g),jo[r.room]&&Ue.draw(r),u&&P.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:M,floor:0,deep:g&&M>0,sea:!1,...x.halved?.(r)})}function rt(r,u,g,x){r===6?_t(u,g,x):r===7?da(u):r>=0?Qe(u):u.above?ut(u):be(u)}function ha(r,u,{w:g,h:x,auto:M,deep:I,time:R}){const F=P.begin(g,x,!M||Ae.effects);t.bindFramebuffer(t.FRAMEBUFFER,F),t.viewport(0,0,g,x),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),rt(r,u,F,M),F&&P.end({scale:u.zoom,lift:u.lift,eye:u.camera,time:R,pools:r===7,polish:Vr[r+1]*(r<0?Math.max(0,Math.min(1,u.camera[4]-.6)):1),floor:r===5?T.level:0,deep:I,sea:r===6&&I})}const ce=(r,u,g,x,M,I,R,F,j=0,A=Ye)=>{if(!v.clientWidth||!v.clientHeight)return;const _=x===10,O=_?-1:x,V=nt.value==="auto",[fe,X]=De(O,V,I||F,R),ie=Object.assign(Ze(r,u,g,O,M,j,fe,X,A),{above:_,still:ce.still}),{frame:wt,lift:ke,zoom:Ge}=ie,Je=O<0?-1:0,vt=!V||Ae.deep;if(ce.shot=ie,ce.view={x:r,y:u,angle:g,sx:Ge[0],sy:Ge[1],time:M,lift:ke,eye:A},O===9)return ve(ie,P.begin(fe,X,!V||Ae.effects));if(pt[O])return Et(ie,P.begin(fe,X,!V||Ae.effects),vt);$e(O),oe(Je,ie),$(O,()=>kt(O),wt,O===7&&!vt?0:M,ie.since),ha(O,ie,{w:fe,h:X,auto:V,deep:vt,time:M}),h(O,Je,wt)};function Nt(r,u,g,x,M,I){U(r,u,g,x,I),_e(Oe,()=>re.forEach((R,F)=>{t.uniform4f(M,xt[F].x,xt[F].y,xt[F].z,xt[F].size),t.bindTexture(t.TEXTURE_2D,R),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return ce.raise=({upperModel:r,lidCorners:u,plaques:g})=>{if(ze)return;const x=welded(nn(r)),[M,I]=[t.createBuffer(),t.createBuffer()],R=x.index.length-u;Xt(t,...N(10,3));const F=g.map(A=>{const _=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return A.draw(_.getContext("2d"),1024),{...A,texture:L(_)}}),j=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,I),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};j(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(x.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,x.index,t.STATIC_DRAW),ze={bind:j,draw:()=>t.drawElements(t.TRIANGLES,R,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,u,t.UNSIGNED_INT,4*R),signs(A){for(const{x:_,y:O,z:V,size:fe,texture:X}of F)t.uniform4f(A,_,O,V,fe),t.bindTexture(t.TEXTURE_2D,X),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},$e(Ce>=0?Ce:-1)},ce.printed=Ue,ce.furnish=(r,u)=>pt[r]??=u(t),ce.hoist=H,ce.sky=Te,ce.rest=()=>{P.release(),me.release(),Ee.release(),v.width=v.height=1},ce.choose=r=>{se=r},ce.light=()=>Ae.light,ce.poses=()=>Ce===7?ye.poses:ee.poses(),ce.begin=r=>{ft=r},ce.waves=Ee,ce.tubes=Ie,ce.feed=(r,u,g)=>{xe=Gr(r,u,g,xe)},ce}export function stone(){const v=new Uint8Array(262144);let T=1741;const G=()=>(T=T*16807%2147483647)/2147483647,D=[4,8,16,32,64].map(N=>({cells:N,at:Float32Array.from({length:N*N},G)}));function C(N,y,m){const{cells:k,at:b}=D[N],h=(y*k%k+k)%k,d=(m*k%k+k)%k,p=h|0,K=d|0;let W=h-p,E=d-K;W*=W*(3-2*W),E*=E*(3-2*E);const z=K*k,s=(K+1)%k*k,Y=(p+1)%k,ne=b[z+p]+(b[z+Y]-b[z+p])*W,ge=b[s+p]+(b[s+Y]-b[s+p])*W;return ne+(ge-ne)*E}for(let N=0;N<256;N++)for(let y=0;y<256;y++){const m=4*(N*256+y),k=y/256,b=N/256,h=k*2*Math.PI,d=b*2*Math.PI,p=Math.sin(4*h+3*d+1.4*Math.sin(3*d-h)+.57*Math.sin(9*h+7*d));v[m]=128+80*p+25*Math.cos(11*d+4*h),v[m+1]=128+76*Math.cos(12*h-9*d+3*p)+44*Math.sin(9*d),v[m+2]=255*(.55*G()+.45*C(4,k,b));const K=k+.17*(C(1,k,b)-.5)+.06*(C(3,k,b)-.5),W=b+.17*(C(1,k+.37,b+.61)-.5)+.06*(C(3,b,k)-.5),E=1-Math.abs(2*(.62*C(0,K,W)+.38*C(2,K,W))-1),z=1-Math.abs(2*C(2,W,K)-1),s=Math.max(0,C(1,k+.13,b+.71)*1.7-.45);v[m+3]=255*Math.min(1,E**22*s+.4*z**30*s)}return v}export const throughGlass=(t,v,T,G)=>yn(t.x,t.y,v,T,G,t.eye);function fa(t,v){const T=new Float32Array(t.length+v.length);return T.set(t),T.set(v,t.length),T}export function partOf(t,v){const T=Math.floor(t);return T===6||T===9||T===11&&(v===3||v===7)?2:v===8&&T===36||v===7&&(T>=22&&T<=24||T===29||T===30)?1:0}export function inParts(t,v){const T=[0,1,2].map(D=>{const C=new Float32Array(t.length);let N=0;for(let y=0;y<t.length;y+=12)partOf(t[y+3],v)===D&&(C.set(t.subarray(y,y+12),N),N+=12);return C.subarray(0,N)});let G=0;return{mesh:fa(fa(T[0],T[1]),T[2]),ends:T.map(D=>G+=D.length/4)}}export function welded(t,v){const T=t.length/4,G=new Uint32Array(t.buffer,t.byteOffset,t.length),D=v?new Uint32Array(v.buffer):new Uint32Array(T);let C=1024;for(;C<T*1.5;)C*=2;const N=new Int32Array(C).fill(-1),y=new Uint32Array(T),m=new Float32Array(t.length),k=new Uint32Array(m.buffer),b=new Uint32Array(T);let h=0;for(let d=0;d<t.length;d+=4){const p=G[d],K=G[d+1],W=G[d+2],E=G[d+3],z=D[d/4];let s=Math.imul(p,73856093)^Math.imul(K,19349663)^Math.imul(W,83492791)^Math.imul(E,2654435761)^Math.imul(z,1597334677);s=Math.imul(s^s>>>15,2246822519);let Y=(s^s>>>13)&C-1;for(;;){const ne=N[Y];if(ne<0){N[Y]=h,m.set(t.subarray(d,d+4),4*h),b[h]=z,y[d/4]=h++;break}if(k[4*ne]===p&&k[4*ne+1]===K&&k[4*ne+2]===W&&k[4*ne+3]===E&&b[ne]===z){y[d/4]=ne;break}Y=Y+1&C-1}}return{vertices:m.subarray(0,4*h),normals:new Int8Array(b.buffer,0,4*h),index:y}}export function roomChunks(t){const v=[];for(let T=0;T<t.length;T+=1536){const G=Math.min(t.length,T+1536);let D=1/0,C=-1/0,N=1/0,y=-1/0;for(let m=T;m<G;m+=4)D=Math.min(D,t[m]),C=Math.max(C,t[m]),N=Math.min(N,t[m+1]),y=Math.max(y,t[m+1]);v.push({start:T/4,end:G/4,x:(D+C)/2e3,y:(N+y)/2e3,radius:Math.hypot(C-D,y-N)/2e3+.35})}return v}export function visibleRanges(t,v,T,G,D,C){const N=Math.sin(G),y=Math.cos(G),m=Math.hypot(1,D);let k=0,b=0;for(const h of t){const d=h.x-v,p=h.y-T;d*N+p*y+h.radius*m<Math.abs(d*y-p*N)*D&&(k<h.start&&C(k,h.start-k),k=h.end),b=h.end}k<b&&C(k,b-k)}export function frameBudget(){let t=[],v,T,G,D=0,C=0,N=0,y=3840,m=0,k=0,b=null,h=null,d=null,p=!1,K=0;const W=[];function E(U,L,re,ae,$){t=[U,L,re,ae,$],T=Math.min(Math.max(L,re)*ae,3840,Math.max(L,re)*Math.sqrt(5e6/(L*re))),v=Math.min(Math.max(1920,N),T),G=Math.min(v,Math.max(L,re),1e3),m=k=C=D=K=0,f.light=!1,b&&(b={...b,limit:v,light:!1}),h=d=null,p=!1,f.resetSamples()}const z=()=>({limit:v,deep:f.deep,effects:f.effects,light:f.light}),s=U=>{v=U.limit,f.deep=U.deep,f.effects=U.effects,f.light=U.light};function Y(U,L){const re=L<=.05;if(re&&f.deep)f.deep=!1;else if(re&&f.effects)f.effects=!1;else{f.effects=f.deep=!1,U===6&&(v<=480||!re)&&(f.light=!0);const ae=Math.max(.5,Math.min(.74,Math.sqrt(.018/L)));v=Math.max(Math.min(v,re?G:352),Math.round(v*ae)),N=0}}function ne(U){return!d||U>=d.median*1.15?!1:(K=U,b=h=d=null,!0)}function ge(U){return!b||k||d||f.effects||U>.05||v>G?!1:(++m>=8&&!p&&le(U),!0)}function de(U){return(!h||U<h.median*.88)&&(h={...z(),median:U}),U>=.1||v>h.limit*.742?!1:(s(h),K=U,b=h=null,!0)}function ue(U,L){if(!(ne(L)||ge(L)))if(m=0,k)v=y=k,k=0;else if(d)y=Math.max(d.limit,b.limit*.8),s(d),b=h=d=null,p=!0;else{if(L<K*1.3)return;L<=.05&&v>1920?(v=y=1920,N=0):de(L)||(b??=z(),Y(U,L))}}function le(U){m=0,d={...z(),median:U},s(b)}function Pe(U){if(h=null,K=0,++m<8)return;if(m=0,k){N=v,k=0;return}if(d){b=d=null;return}if(b&&!p)return le(U);if(!f.deep&&v>=1920)return;const L=Math.min(v*1.25,T,y);L>v*1.02&&(k=v,v=Math.round(L))}const Q=()=>W.length===12||W.length===4&&Math.min(...W)>.05||W.length===2&&Math.min(...W)>=.15,f={light:!1,effects:!0,deep:!0,resetSamples(){W.length=0},sample(U,L,re,ae,$,me,P){if([U,L,re,ae,$].some((ee,ye)=>ee!==t[ye])&&E(U,L,re,ae,$),!$||!me)return this.resetSamples(),3840;if(P>0&&(W.push(P),C+=P,D=P>=.15?D+1:0),D>=3&&(this.effects||this.deep)&&(b??=z(),this.effects=this.deep=!1),Q()){W.sort((ye,ot)=>ye-ot);const ee=W[W.length>>1];ee<=.021?Pe(ee):(ee<=.05||ee>=.15||C>=.6)&&ue(U,ee),this.resetSamples()}return v}};return f}export function bufferSize(t,v,T){let G=Math.max(1,Math.round(t*T)),D=Math.max(1,Math.round(v*T));return G*D>8294400&&(G=Math.max(1,Math.floor(t*T)),D=Math.max(1,Math.floor(v*T))),[G,D]}const Vr=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],Ho={11:async(...t)=>(await import("./starroom.js?v=25e7660692")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=c4a2d9bd3c")).mirrorroom(...t),13:async(...t)=>(await import("./lowerroom.js?v=f26a55526d")).lowerroom(...t),[Uo]:async(...t)=>(await import("./forecourt.js?v=98fd6c1069")).forecourt(...t)};export async function createWalk(t,v,T,G,D,C,N){const y=document.createElement("canvas");y.setAttribute("role","img"),y.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),y.className="walk-view";const m=await renderer(y,v,D,C),k=new AbortController,b={signal:k.signal};let h,d,p,K,W,E,z=!1,s=-1,Y=0,ne=0,ge=0,de=0,ue=0,le=0,Pe=0,Q=null,f=null,U=Ye,L=null,re,ae=0,$=null,me=null;const P={};let ee=null;function ye(){const e=ee?.told;ee=null,e&&ot()}function ot(){oe=void 0,z&&s<0&&t.dataset.space==="-1"&&T(no(),!0)}const Z=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),He=t.querySelector(".pause-reef"),it=t.querySelector(".feed"),Ee=t.querySelector(".begin"),Ue=t.querySelector(".sail"),Ie=t.querySelector(".gaze"),gt=t.querySelector(".guest-book"),Te=t.querySelector(".rest");let H=Z.matches;const ze=()=>s>=0&&!H;function xe(){if(!z)return;He.textContent=H?"Play":"Pause",He.setAttribute("aria-label",He.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=P[s]?.buttons;it.hidden=e?!e.feed:s!==8&&(s!==7&&s!==9||H),Ee.hidden=e?!e.play:s!==9&&(!Se[s]||H),Ue.hidden=e?!e.sail:s!==3&&s!==5&&s!==8,z&&ze()&&Fe()}function ft(e){H=e,xe(),z&&e&&P[s]?.halt?.()}He.onclick=()=>ft(!H),Z.addEventListener("change",()=>{ft(Z.matches),z&&Z.matches&&$i()},b);const se=new Map;function dt(e,a){!z||se.get(e)?.down||(["up","down","a","d"].includes(a)&&ye(),se.set(e,{action:a,down:!0,remaining:.1}),Fe())}function Lt(e){const a=se.get(e);a&&(a.down=!1,a.remaining<=0&&se.delete(e))}let Be=null,Ce=0;const $t=e=>e===0?[...Se[0].said,[Gn(Fo(0,D))*Se[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:Se[e].said;function Ke(){!Se[s]||H||(Be={at:Y,said:$t(s)},Ce=0,m.begin(Y),ht(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),Fe())}function ht(){if(!Be)return;const e=Be.said[Ce];e&&Y-Be.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],Ce++),Y-Be.at>=Se[s].lasts&&(Be=null)}function mt(e){const a=P[s]?.buttons[e];return a?.[1](),!!a}Ee.onclick=()=>mt("play")||(s===9?g():Ke()),Ue.onclick=()=>mt("sail")||(s===8?F():s===5?M():x());const nt=ji(t,m.poses),Ae=_i(t);let Ve=-1;const De=t.querySelector(".species"),Le=[".collection","strong",".caption"].map(e=>t.querySelector(e));let Ze,oe;function pe(...e){Le.forEach((a,o)=>{a.textContent=e[o]}),oe={x:h,y:d}}let $e=-1,kt;const Mt=e=>{let a=0;for(;e>=Ht[a];)e-=Ht[a++];return a};function _e(e,a,o){const i=m.view,n=e*8,l=a[n]-i.x,c=a[n+1]-i.y,w=l*Math.sin(i.angle)+c*Math.cos(i.angle);if(w<.6)return null;const S=(l*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/w,B=(a[n+2]-i.eye)*i.sy/w+i.lift;return Math.abs(S)>1||Math.abs(B)>1||!throughGlass(i,a[n],a[n+1],a[n+2])?null:{z:w,x:o.left+(S+1)/2*o.width,y:o.top+(1-B)/2*o.height,r:Math.max(16,fn[Mt(e)]*a[n+3]*i.sx/w*o.width/2)}}function Oe(e){if(Ve=e,be=void 0,m.choose(e),e<0)return;const[a,o,,i]=Yt[$e=Mt(e)];pe("Species guide",a,o+" · "+i),H&&te()}function _t(e,a,o=a.width/2,i=a.height/2){const[,,n,l]=yt[e];let c;for(const[w,S,B]of n){const J=throughGlass(m.view,w,S,B)&&ve([w,S,B],l,a),we=J&&Math.hypot(J.x-o,J.y-i);J&&(!c||we<c.gap)&&(c={...J,gap:we,spot:[w,S,B]})}return c}function qt(e,{spot:a}){Oe(-1),$e=Yt.length+e,be={bones:e,at:()=>a},pe("Species guide",yt[e][0],yt[e][1]+" · "+yt[e][4]),H&&te()}function da(e){const a=m.poses(),o=y.getBoundingClientRect();let i=-1,n=1/0;for(let l=0;l<a.length/8;l++){const c=_e(l,a,o);c&&c.z<n&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<c.r&&(n=c.z,i=l)}for(let l=0;l<yt.length;l++){const c=_t(l,o,e.clientX-o.left,e.clientY-o.top);if(c&&c.gap<c.r&&c.z<n)return qt(l,c),!0}return i>=0&&Oe(i),i>=0}const Qe=document.createElement("i");Qe.className="pin",Qe.hidden=!0,t.append(Qe);let be,ut=new Set;function ve(e,a,o){const i=m.view,n=e[0]-i.x,l=e[1]-i.y,c=n*Math.sin(i.angle)+l*Math.cos(i.angle);if(c<.7||c>13)return null;const w=(n*Math.cos(i.angle)-l*Math.sin(i.angle))*i.sx/c,S=(e[2]-i.eye)*i.sy/c+i.lift;return Math.abs(w)>.96||Math.abs(S)>.92?null:{z:c,x:(w+1)/2*o.width,y:(1-S)/2*o.height,r:Math.max(18,a*i.sx/c*o.width/2)}}function pt(e){const a=[];un.forEach(([i,n,l,c,...w],S)=>{const B=ve([i,n,l],c,e);B&&a.push({...B,key:"r"+S,text:w,at:()=>[i,n,l]})});let o=0;return Qt.forEach(([i,n,l,c,w,S=0],B)=>{for(const J=o+l;o<J;o++){const we=o*8,We=()=>{const _a=m.poses();return[_a[we],_a[we+1],_a[we+2]+S]},yo=ve(We(),w,e);yo&&a.push({...yo,key:"v"+B,moving:o,text:[i,n,c],at:We})}}),a.sort((i,n)=>i.z-n.z)}function Et(e){be=e,m.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];pe("Garden guide",a,o?o+" · "+i:i),e&&ut.add(e.key),H&&te()}function rt(e,a,o,i){const n=m.view,l=1-2*a/o.height-n.lift;if(l>=0)return null;const c=(i-n.eye)*n.sy/l,w=(2*e/o.width-1)*c/n.sx;return{z:c,x:n.x+w*Math.cos(n.angle)+c*Math.sin(n.angle),y:n.y-w*Math.sin(n.angle)+c*Math.cos(n.angle)}}function ha(e,a,o){const i=rt(e,a,o,hn.level);if(!i)return null;const{x:n,y:l,z:c}=i;return c<14&&ko(n,l)<.95&&Math.abs(n)>(Math.abs(l-14.4)<1.8?2.25:1.05)?{x:n,y:l}:null}let ce=-9;function Nt({x:e,y:a}){H||Y-ce<1.2||(ce=Y,m.feed(e,a,Y),Et({key:"v0",text:[Qt[0][0],Qt[0][1],Qt[0][3]],at:()=>null}))}it.onclick=()=>{if(mt("feed"))return;if(s===8)return I();if(s===9)return O();const e={x:h+3.3*Math.sin(p),y:d+3.3*Math.cos(p)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=ko(e.x,e.y)<.8&&Math.abs(e.x)>2.4;Nt(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(d<8.4||d>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function r(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,n=pt(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),l=n.find(w=>w.moving!==void 0||w.gap<w.r*.5),c=ha(o,i,a);if(l)Et(l);else if(c&&!H)Nt(c);else if(n.length)Et(n[0]);else return!1;return!0}function u(e){const{name:a,said:o}=m.waves.turn(Y,e,H);return pe("Wave room",a,o),H?te():Ea(),o}const g=()=>A([Rt.x,Rt.y,Rt.top+.34],ar,e=>m.waves.wake(e),{name:"Wave room",button:".begin",hours:{names:or.map(({name:e})=>e),now:()=>m.waves.hour,turn:u}}),x=()=>A(Kt.screen,Kt.keys,e=>m.tubes.wake(3,e),{name:"Tide hall",button:".sail",lab:"waves"}),M=()=>A(Vt.screen,Vt.keys,e=>m.tubes.wake(5,e),{name:"The lattice",button:".sail",lab:"ants"});function I(){f?.between||R(()=>j(Io,.17,e=>m.tubes.wake(8,e),{name:"Sorting hall",button:".feed",shell:"mail",papers:F}))}function R(e){if(L)return e();const a=No(h,d);a?Jt(a,e):pa(Er,e)}function F(){if(f?.between)return;R(()=>t.dispatchEvent(new CustomEvent("papers",{detail:{show(a,o){m.printed.redraw(8,"review",Hi(Tr[a],o)),z&&s===8&&!K&&te()},away(){z&&s===8&&xe()}}})))}function j(e,a,o,i){const n=s,l=ve(e,a,y.getBoundingClientRect()),c=y.getBoundingClientRect();tt(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:l&&{x:c.left+l.x,y:c.top+l.y,r:2*l.r},wake(w){if(o(w),!(!z||s!==n)){if(tt(),w||(Q=L?.3:0),!H&&!Z.matches)return Fe();Q!==null&&Ne(Q),Q=null,te()}}}}))}function A(e,a,o,i){const n=()=>j(e,.17,o,i),l=L||f?.between?re:{x:h,y:d};let c=!0;for(let B=0;B<=20;B++)c&&=je(l.x+(a.x-l.x)*B/20,l.y+(a.y-l.y)*B/20);if(!c)return n();const w=Math.atan2(Math.sin(a.face-p),Math.cos(a.face-p)),S=()=>{Ne(.3),n()};Re({x:a.x,y:a.y,face:p+w,arrived:S}),Z.matches&&S()}function _(e,a,o){const i=rt(e,a,o,Zt.level);return!i||i.x<Zt.x[0]||i.x>Zt.x[1]||i.y<Zt.y[0]||i.y>Zt.y[1]||!dr(h,d,i.x,i.y)?!1:(m.waves.touch(i.x,i.y,.05,.22),ke("bell"+_o(i.x,i.y)),H&&te(),!0)}function O(){const[e,a]=sr(h,d,p);m.waves.touch(e,a,.05,.22);const o=_o(e,a);ke("bell"+o),pe("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function V(e,a,o){const i=m.view,n=(2*e/o.width-1)/i.sx,l=Math.cos(i.angle),c=Math.sin(i.angle);return[c+n*l,l-n*c,(1-2*a/o.height-i.lift)/i.sy]}const fe=(e,a,o,i)=>[[e.z,.4],[.6,.3]].some(([n,l])=>X([e.x,e.y,n],l,a,o,i));function X(e,a,o,i,n){const l=ve(e,a,n);return!!l&&Math.hypot(l.x-o,l.y-i)<l.r}function ie(e,a,o){const i=m.view,[n,l,c]=V(e,a,o),w=ve([Rt.x,Rt.y,Rt.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&Da(i.x,i.y,i.x+n*w.z,i.y+l*w.z)||lr(i.x,i.y,n,l,c,i.eye)}function wt(e,a,o){return ie(e,a,o)?(g(),!0):_(e,a,o)}const ke=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let Ge,Je;function vt(){if(s!==9){Ge=Je=void 0;return}const e=m.waves.time,a=hr(e),o=mr(e);if(a-Ge===1&&ke("lap"),o-Je===1){const i=ur(o);m.waves.touch(...pr[i],.03,.13),ke("drip"+i)}[Ge,Je]=[a,o]}const et=document.createElement("i");et.className="footing",et.hidden=!0;function Re(e){if(!f?.aboard){if(ye(),L||f?.between)return Pt(()=>Re(e));ne=ge=de=ue=0;for(const[a,o]of se)o.down||se.delete(a);if(Z.matches)return je(e.x,e.y)&&(h=e.x,d=e.y,p=e.face??p,e.face!==void 0&&(Q=null,Ne(0))),te();e.face!==void 0&&(Q=0),f={...e,from:Math.hypot(e.x-h,e.y-d),stuck:0},Fe()}}function Tt(e,a){f={...e,between:!0,from:Math.hypot(e.x-h,e.y-d),low:U,stuck:0,arrived:a},Z.matches?ma():Fe(),ua()}function ma(){if(!f?.between)return;const{x:e,y:a,eye:o,face:i,arrived:n}=f;[h,d,U,p]=[e,a,o,i??p],f=null,ua(),n?.(),te()}function Jt(e,a){ne=ge=de=ue=0,f?.between||(re={x:h,y:d}),L=e,Q=e.aim;const o=Math.atan2(Math.sin(e.face-p),Math.cos(e.face-p));if(Tt({...e,face:p+o},a),s===8)return pe("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");pe(P[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function Pt(e){if(!L){f&&(f.arrived=e);return}L=null,Tt({...re,eye:Ye},e),Le.forEach((a,o)=>{a.textContent=Ze[o]}),oe=void 0}const zt={10:{by:(e,a,o)=>me.benchBy(e,a,o),on:(e,a)=>me.onBench(e,a),way:(...e)=>me.upperWay(...e),tops:[.46]},6:{by:xn,on:bn,tops:[.84,.42]},9:{by:nr,ahead:cr,on:(e,a)=>fr(e,a)&&Da(h,d,e,a),way:rr,tops:[.45,0]},8:{by:No,on:kr,way:gr,tops:[.51]}};function ea(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const ja=()=>zt[s]?.by(h,d)??zt[s]?.ahead?.(h,d);function ua(){t.classList.toggle("seated",!!(L||f?.between));const e=!L&&(f?.between||!ja())?"":L?"Stand up":"Sit down";(Te.hidden?!e:Te.textContent===e)||(e||ea(Te),Te.hidden=!e,e&&(Te.textContent=e))}Te.onclick=()=>{if(L)return Pt();const e=!f?.between&&ja();e?.eye?Jt(e):e&&pa(e)};function Ut(e,a,o){if(L||!zt[s])return!1;const{by:i,on:n,tops:l}=zt[s],c=l.map(S=>rt(e,a,o,ae+S)).find(S=>S&&S.z<16&&n(S.x,S.y));if(!c)return!1;const w=i(h,d);return w&&Math.hypot(w.x-c.x,w.y-c.y)<1.2?(Jt(w),!0):pa(c)}function pa(e,a){const{by:o,way:i}=zt[s],n=[];for(let B=0;B<6.28;B+=.2)for(const J of[.7,.95,1.2]){const we={x:e.x+J*Math.sin(B),y:e.y+J*Math.cos(B)};je(we.x,we.y)&&n.push({...we,off:Math.hypot(we.x-h,we.y-d)})}if(!n.length)return!1;const l=n.reduce((B,J)=>J.off<B.off?J:B),c=()=>{const B=o(h,d,2);B&&Math.hypot(B.x-e.x,B.y-e.y)<2&&Jt(B,a)},w=f?.between?re:{x:h,y:d},S=!Z.matches&&i?.(w.x,w.y,l.x,l.y)||[[l.x,l.y]];return st(S,c),Z.matches&&c(),!0}function st(e,a,o={}){if(Z.matches)return Re({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=n=>{if(Z.matches)return st(e,void 0,o),a?.();const[l,c]=e.shift();Re({...e.length?{}:o,led:o.led,x:l,y:c,speed:n,passing:e.length>0,arrived:e.length?i:a})};i(0)}function Wa(e,a,o){if(s<0||s===10||s===13||s===Uo)return!1;const i=m.view,[n,l,c]=V(e,a,o);if(!Sr(s,i.x,i.y,n,l,c,i.eye))return!1;const w=bt.at(s);return s!==9||Da(i.x,i.y,i.x+n*(w-i.y)/l,w)&&!ie(e,a,o)}function Ko(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=m.view;if(Z.matches)return e();const o=a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),i=Pa(s),n=l=>Z.matches?e():Re({x:0,y:i.start,face:o,speed:l,arrived:e});if(!i)return Re({x:0,y:-5.8,face:o,arrived:e});d>i.mouth?Re({x:0,y:-5.8,face:o,passing:!0,arrived:n}):n()}function Vo(e,a,o){const i=(c,w)=>{const S=ve(c,w,o);return S&&Math.hypot(S.x-e,S.y-a)<S.r?S.z:1/0},n=xt.map(c=>({...c,far:i([c.x,c.y,c.z],c.size*.51)}));n.push({far:Math.min(...[.6,1.5,2.4].map(c=>i([q.x,q.y,c],.72))),lift:!0}),gt.hidden||n.push({...at,far:i([at.x,at.y,at.z],at.reach),arrived:()=>gt.click()});const l=n.reduce((c,w)=>w.far<c.far?w:c);return l.far<1/0?l:null}function Zo({turn:e,stand:a,arrived:o,lift:i}){if(i)return ta();const n=m.view.angle,l=n+Math.atan2(Math.sin(e-n),Math.cos(e-n));Re({x:a*Math.sin(e),y:a*Math.cos(e),face:l,arrived:o}),Z.matches&&o?.()}const Xa=1.5,wa=t.querySelector(".enter-room"),Ya={},Ha=(e,a)=>Ya[e]??=a().finally(()=>{delete Ya[e]});function va(e){let a;const o=new Promise((i,n)=>{a=setTimeout(()=>n(Error("The rooms by the lift did not come in time")),3e4)});return Promise.race([Qo(e),o]).finally(()=>clearTimeout(a))}const ya=new Set;function Ka(){z&&ya.has(s)&&(t.querySelector(".caption").textContent="The night sky did not load. Check the connection, then leave and come back to try again.")}async function Qo(e){Oo(e)!==void 0&&await Promise.race([m.sky.prepare(Oo(e)).then(()=>{ya.delete(e),z&&s===e&&H&&te()},a=>{k.signal.aborted||(console.warn("The night sky did not load",a),ya.add(e),Ka())}),new Promise(a=>setTimeout(a,6e3))]),e>=10&&e<13&&!me&&await Ha("gallery",async()=>{const a=await import("./upper.js?v=431084244b");k.signal.aborted||(m.raise(a),me=a)}),Ho[e]&&!P[e]&&await Ha(e,async()=>{const a=await Ho[e](m,{time:()=>Y,still:()=>H,here:()=>z&&s===e,sing:ke,paint:()=>{H?te():Fe()},lookUp(o){H?Ne(o):Q=o},horizon:Wo,space:ei,go:Jo,ride:()=>ta(),walking:()=>!!f,leave:()=>t.dispatchEvent(new CustomEvent("leave")),walk:(o,i,n)=>st(o,i,{face:qe(n),led:!0}),rename(o,i){({play:Ee,feed:it,sail:Ue,identify:De})[o].textContent=i},say(o,i,n){pe(P[e].title,o,i),n&&(Le[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+n})),nt.shown()||ea(t.querySelector(".compass")))}});k.signal.aborted||(P[e]=a,zt[e]=a.seats)})}function Jo({x:e,y:a,face:o},i){L||f?.between||$||(oe&&(oe={x:e,y:a}),st(i(h,d,e,a),void 0,{face:qe(o),led:!0}))}function ei(){Ot(),nt.reset();const{left:e,top:a,width:o,height:i}=y.getBoundingClientRect(),n=Math.min(720,o-(o>i?184:32)),l=(o-n)/2;let c=12,w=i-12;for(const we of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const We=we.getBoundingClientRect();!We.width||We.right-e<l||We.left-e>l+n||(We.top+We.bottom<2*a+i?c=Math.max(c,We.bottom-a):w=Math.min(w,We.top-a))}const S=Math.max(8,Math.min(30,(w-c)*.1-8)),B=c+S,J=Math.max(120,w-S-B);return{y:B,w:n,h:J,width:o,height:i}}const qe=e=>p+Math.atan2(Math.sin(e-p),Math.cos(e-p));function Bt(e){ea(wa),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),$a()}const Va=e=>queueMicrotask(()=>ke(e)),xa=[.045,-.13];function ba(e){[h,d]=e?er(h,d):lt(h,d+q.r),e&&(d-=q.r),p+=e?-q.turn:q.turn}function ta(e){if(s===13||e)return ti(s===13);if($||f?.aboard)return;const a=s<0,o=ee={told:!me},i=a?q.stand:8.45,[n,l]=lt(0,i),c=a?q.turn:q.turn+Math.PI;o.told?pe("The lift","On its way","It will be here in a moment."):a&&oe&&ot(),va(10).then(()=>{if(!z||$||ee!==o)return;if(ye(),Z.matches)return L?Pt(()=>Dt(a)):Dt(a);const w=()=>{re={x:n,y:l},Tt({x:q.x,y:q.y,eye:Ye,face:qe(c),aboard:!0},()=>Qa(a))};a?Re({x:n,y:l,face:qe(c),arrived:w}):st(me.upperWay(h,d,n,l),w,{face:qe(c)})}).catch(()=>{!z||ee!==o||(ee=null,pe("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function ti(e){if($||f?.aboard)return;const a=ee={told:!e&&!P[13]},o=2.05,[i,n]=e?[0,o]:lt(0,q.stand),l=e?Math.PI:q.turn;a.told?pe("The lift","On its way","It will be here in a moment."):oe&&ot(),va(e?-1:13).then(()=>{if(!z||$||ee!==a)return;if(ye(),Z.matches)return L?Pt(()=>Ct(e)):Ct(e);const[c,w]=e?xa:[q.x,q.y],S=()=>{re={x:i,y:n},Tt({x:c,y:w,eye:Ye,face:qe(l),aboard:!0},()=>Za(e))};e?st(P[13].way(h,d,i,n),S,{face:qe(l)}):Re({x:i,y:n,face:qe(l),arrived:S})}).catch(()=>{!z||ee!==a||(ee=null,pe("The lift","It is not running","The lower level did not load. Check the connection, then try again."))})}function Za(e){$={up:e,below:!0,t:0,rate:1,rung:!1},!e&&s!==13&&(ba(!0),Bt(13)),e||([h,d]=xa,ae=q.deep),Ja(e,e?"To the hall. Tap to go faster.":"To the lower level. Tap to go faster.")}function Ct(e,a){$=null,m.hoist.splice(0,4,...$o(e,99).hoist),ae=0,e?s===13&&(ba(!1),Bt(-1)):(t.dispatchEvent(new CustomEvent("landed",{detail:13})),s!==13?(ba(!0),Bt(13)):Le.forEach((o,i)=>{o.textContent=Ze[i]})),oe=void 0,!a&&([h,d]=e?lt(0,q.stand-.3):[0,P[13].stop],p=e?q.turn+Math.PI:0,te())}function Qa(e){$={up:e,t:0,rate:1,rung:!1},e&&Bt(10),Ja(e,e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster.")}function Ja(e,a){ea(wa),wa.hidden=!0,Va("lift"),pe("The lift",e?"Going up":"Going down",a),Fe()}function ai(e){$.t+=e*$.rate;const{hoist:a,ground:o,inward:i,done:n}=($.below?$o:Ca)($.up,$.t);if(m.hoist.splice(0,a.length,...a),ae=o,!$.turned&&!$.below){const l=qe(q.turn+(i?Math.PI:0));p+=(l-p)*(1-Math.exp(-e*$.rate/.75))}!$.rung&&$.t>1.1+8.5&&($.rung=!0,Va("arrive")),n&&oi()}function oi(){const{up:e}=$;if($.below){Ct(e,!0),[h,d]=e?[q.x,q.y]:[...xa];const[i,n]=e?lt(0,q.stand-.3):[0,P[13].stop];return Tt({x:i,y:n,eye:Ye,face:p,slow:.6},()=>{})}const[a,o]=lt(0,e?8.2:q.stand-.3);Dt(e,!0),[h,d]=[q.x,q.y],Tt({x:a,y:o,eye:Ye,face:e?qe(q.turn+Xa):p,slow:.6},()=>{})}const eo=()=>$.below?Ct($.up):Dt($.up);function Dt(e,a){$=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),m.hoist.splice(0,3,...Ca(e,99).hoist),ae=e?q.up:0,e!==(s===10)?Bt(e?10:-1):Le.forEach((o,i)=>{o.textContent=Ze[i]}),oe=void 0,!a&&([h,d]=lt(0,e?8.2:q.stand-.3),p=e?q.turn+Xa:q.turn+Math.PI,te())}const ii=(e,a,o)=>me.portals.find(({turn:i,r:n})=>[.7,1.5,2.2].map(c=>ve([n*Math.sin(i),n*Math.cos(i),ae+c],.85,o)).some(c=>c&&Math.hypot(c.x-e,c.y-a)<c.r));function ni({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(Z.matches)return i();st(me.upperWay(h,d,a*Math.sin(e),a*Math.cos(e)),i,{face:qe(e)})}const ri=(e,a,o)=>[.6,1.5,2.3].some(i=>{const n=ve([q.x,q.y,ae+i],.72,o);return n&&Math.hypot(n.x-e,n.y-a)<n.r});function si(e,a,o){const i=ii(e,a,o);if(i)ni(i);else if(ri(e,a,o))ta();else if(!Ut(e,a,o))return li(e,a,o);return!0}function li(e,a,o){const i=rt(e,a,o,ae);if(!i||i.z>24)return!0;const n=Math.hypot(i.x,i.y),l=Math.max(7.6,Math.min(9.6,n));return n<6||n>11.5||!je(i.x*l/n,i.y*l/n)||st(me.upperWay(h,d,i.x*l/n,i.y*l/n),void 0,{marked:!0}),!0}const ci=(e,a,o)=>P[s].tap(e,a,[m.view.x,m.view.y,m.view.eye],V(e,a,o),i=>fi(i,o));function fi(e,a){const o=m.view,i=e[0]-o.x,n=e[1]-o.y,l=i*Math.sin(o.angle)+n*Math.cos(o.angle);if(l<.2)return null;const c=(i*Math.cos(o.angle)-n*Math.sin(o.angle))*o.sx/l,w=(e[2]-o.eye)*o.sy/l+o.lift;return Math.abs(c)>1||Math.abs(w)>1?null:{x:(c+1)/2*a.width,y:(1-w)/2*a.height}}function di(e,a,o){const i=rt(e,a,o,0);if(!(!i||i.z>16))for(let n=1;n>.1;n-=.03){const l={x:h+(i.x-h)*n,y:d+(i.y-d)*n,marked:!0};if(je(l.x,l.y))return Re(l)}}const hi={3:(e,a,o,i)=>{const n=fe(Kt,a,o,i);return n&&x(),n},5:(e,a,o,i)=>{const n=fe(Vt,a,o,i);return n&&M(),n},6:(e,a,o,i)=>da(e)||Ut(a,o,i),7:e=>r(e),8:(e,a,o,i)=>{if(X(Io,.2,a,o,i))return I(),!0;const n=rt(a,o,i,.8),l=n&&n.z<16&&Mr(n.x,n.y);return l&&F(),l||Ut(a,o,i)},9:(e,a,o,i)=>wt(a,o,i)||Ut(a,o,i),10:(e,a,o,i)=>si(a,o,i)},to={8:Ki,...Vi,...Go,...en(N)};for(const[e,a]of Object.entries(Qi))to[e]=[Ji[e],a];const ao=()=>to[s]??P[s]?.labels??[];function mi(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if($){$.rate=4;return}if(Wa(o,i,a))return Ko();const n=m.view,l=V(o,i,a),c=ao().findIndex(({print:S})=>S&&Xi(S,[n.x,n.y,n.eye],l));if(c>=0){t.dispatchEvent(new CustomEvent("inspect-print",{detail:c}));return}if(P[s]?ci(o,i,a)||Ut(o,i,a):hi[s]?.(e,o,i,a))return;if(Se[s]&&!H){const{at:S,reach:B}=Se[s],J=ve(S,B,a);if(J&&Math.hypot(J.x-o,J.y-i)<J.r)return Ke()}const w=s<0&&Vo(o,i,a);w?Zo(w):yi(o,i,a)||di(o,i,a)}function ui(){const e=pt(y.getBoundingClientRect());e.length&&e.every(a=>ut.has(a.key))&&(ut=new Set(be?[be.key]:[])),Et(e.find(a=>!ut.has(a.key))??e[0])}De.onclick=()=>{if(mt("identify"))return;if(s===7)return ui();const e=m.poses(),a=y.getBoundingClientRect();for(let o=1;o<=Yt.length+yt.length;o++){const i=($e+o)%(Yt.length+yt.length),n=i-Yt.length,l=n>=0&&_t(n,a);if(l)return qt(n,l);if(n>=0)continue;const c=Ht.slice(0,i).reduce((B,J)=>B+J,0);let w=-1,S=1/0;for(let B=c;B<c+Ht[i];B++){const J=_e(B,e,a),we=J&&Math.hypot(J.x-a.left-a.width/2,J.y-a.top-a.height/2);J&&we<S&&(S=we,w=B)}if(w>=0)return Oe(w)}Oe(-1),$e=-1,pe("Species guide","No animals in view","Turn toward the glass, then press Identify again."),H&&te()};function pi(){if(!oe||f?.led||Math.hypot(h-oe.x,d-oe.y)<3)return;const e=m.poses(),a=y.getBoundingClientRect(),o=()=>{for(let i=0;i<Qt[0][2]*8;i+=8)if(ve([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(s===6?be?_t(be.bones,a):Ve>=0&&_e(Ve,e,a):be&&(be.key==="v0"?o():ve(be.at(),.3,a)))){if(s<0)return ot();Le.forEach((i,n)=>{i.textContent=Ze[n]}),oe=be=void 0,Ve=-1,m.choose(-1)}}function Ot(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",z&&e.target.tagName!=="SELECT"&&Object.hasOwn(Fa,e.code)),clearTimeout(kt),z&&Oa(s)&&(kt=setTimeout(function a(){E||[...se.values()].some(o=>o.down)?kt=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,Ot,{passive:!0,...b});let oo=0,io,ga,ka,Ma;function Ea(){clearTimeout(io);const e=performance.now(),a=120-(e-oo);if(a>0){io=setTimeout(()=>{z&&Ea()},a);return}oo=e;let o=0;if(s===6){const n=m.poses();for(const l of[0,2])for(let c=go[l]*8;c<(go[l]+Ht[l])*8;c+=8)o=Math.max(o,1-(Math.hypot(n[c]-h,n[c+1]-d,n[c+2]-U)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[h,d,p,s,o,s===7?Bn(h,d):"stone",m.waves.hour]}));const i=(n,l,c)=>(n-l>0&&n-l<3&&t.dispatchEvent(new CustomEvent("cue",{detail:c})),n);s===7?(ga=i(Math.floor(Y/Cn),ga,"spout"),ka=i(Co(Y),ka,"frog"+Pr(Co(Y)))):ga=ka=void 0,s===1?Ma=Lr(Y).map(([n,l],c)=>i(l,Ma?.[c],n)):Ma=void 0}function wi(){const e=be?.at(),a=e&&ve(e,.3,y.getBoundingClientRect());Qe.hidden=!a,a&&(Qe.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=f?.marked&&ve([f.x,f.y,ae],.3,y.getBoundingClientRect());et.hidden=!o,o&&(et.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function no(){let e=-1;const a=Math.hypot(at.x-h,at.y-d);return!gt.hidden&&a<1.5&&((at.x-h)*Math.sin(p)+(at.y-d)*Math.cos(p))/a>.85&&(e="book"),xt.forEach(({x:o,y:i,r:n,stand:l},c)=>{const w=Math.hypot(o-h,i-d);w<n-l+.7&&((o-h)*Math.sin(p)+(i-d)*Math.cos(p))/w>.92&&(e=c)}),za(q.x,q.y,2.5,.9)&&(e="lift"),e}let Gt=-1,jt=-1,At,Ta;const ro=()=>({...m.shot,lift:m.shot.lift+le-m.shot.look,camera:[h,d,Math.sin(p),Math.cos(p),m.shot.camera[4]]});function vi(){if(!It(s)||!m.shot||m.shot.room!==s){lo(),m.sky.look(-1,0);return}const e=Math.max(0,Math.min(1,(-le-.12)/.45));if(e<.5&&!(At&&Q!==null)){lo(),m.sky.look(-1,e);return}const a=At&&Math.hypot(le-At[0],p-At[1])<.12?jt:m.sky.nearest(s,ro(),0,.12);m.sky.look(a,e),a!==Gt&&(Gt=a,clearTimeout(Ta),Ta=setTimeout(()=>{!z||Gt!==a||!It(s)||(so(a),H&&te())},450))}function so(e){const a=m.sky.figures?.[e];!a||e===jt||(jt=e,pe("The night sky",a.name,a.means+(a.star?". Its brightest star is "+a.star+".":".")+" Seen from "+Cr[s].from+"."))}function lo(){clearTimeout(Ta),At=void 0,Gt=-1,!(jt<0)&&(jt=-1,!(Le[0].textContent!=="The night sky"||!Ze)&&(Le.forEach((e,a)=>{e.textContent=Ze[a]}),oe=void 0))}function yi(e,a,o){if(!It(s)||!m.shot)return!1;const[,,i]=V(e,a,o);if(i<.06)return!1;const n=m.sky.nearest(s,ro(),2*e/o.width-1,1-2*a/o.height,.24);if(n<0)return!1;const l=Math.min(le,-.45);return H?Ne(l):Q=l,At=[l,p],Gt=n,so(n),H?te():Fe(),!0}const co=()=>s===10||s===13;function xi(){const e=s===10;[h,d,p]=e?[q.x,q.y,q.turn]:[0,0,0],e?Z.matches?Dt(!0):Qa(!0):Z.matches?Ct(!1):Za(!1)}let fo;const bi=setInterval(()=>{z&&!K&&!document.hidden&&qa(s)&&fo!==Na()&&te()},1e3);k.signal.addEventListener("abort",()=>clearInterval(bi),{once:!0});function gi(e){const a=se.size||E||ho();P[13]?.pose(m.hoist[0]+q.deep,m.hoist[3]),s===13&&ae>tr?m(...lt(h,d+q.r),p+q.turn,-1,Y,a,e,ze(),le,ae-q.deep+U):m(h,d,p,s,Y,a,e,ze(),le,ae+U)}function ki(){$||f?.between&&s===10||t.dataset.space!==String(s)||(s===10?T(Mi()):s===13?T(P[13].before(h,d,p)):s<0&&T(no()))}function te(e=0,a=La){if(z&&(cancelAnimationFrame(ia),P[s]?.ground&&(ae=P[s].ground(h,d)),P[s]?.moved?.(h,d),!!z)){fo=qa(s)&&Na(),m.still=H||Z.matches,vi();try{gi(e)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}nt.draw(s,h,d,p,Oa(s)?Math.floor(Y*8):0),pi(),wi(),Ae(oe?$e:-1,Ve<0?0:m.poses()[Ve*8+5]),vt(),Ea(),ua(),ki()}}function za(e,a,o,i){const n=Math.hypot(e-h,a-d);return n<o&&((e-h)*Math.sin(p)+(a-d)*Math.cos(p))/n>i}function Mi(){if(za(q.x,q.y,4.6,.9))return"lift";const e=me.portals.find(({turn:a,r:o})=>za(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function je(e,a){return s===7?rn(e,a):s===6?vn(e,a):s===8?br(e,a):s===9?ir(e,a):s===10?me.upperPath(e,a):P[s]?P[s].path(e,a):s<0?zr(e,a):sn(s,e,a)}let aa=0;function Ei(e){const a=t.querySelector(".quality");aa=a.value==="uhd"&&e>1e3?aa+1:0,!(aa<2)&&(aa=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function Ti(e){const a=new Map;for(const[o,i]of se){const n=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(n,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&se.delete(o)}return a}function zi(e,a){if(Z.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=n=>Math.abs(n)<.004?0:n;return ne=i(ne+(a.forward/e-ne)*o),ge=i(ge+(a.right/e-ge)*o),de=i(de+(a.turn/e-de)*o),Pe=i(Pe+(a.nod/e-Pe)*o),!E&&ue&&(p+=ue*e,ue*=Math.exp(-e/.2),Math.abs(ue)<.015&&(ue=0)),{forward:ne*e,right:ge*e,turn:de*e,nod:Pe*e}}function Ai(e,{turn:a,nod:o}){p+=a*1.85,Ne(le+o*1.3),Q!==null&&(Ne(Z.matches?Q:le+(Q-le)*(1-Math.exp(-e/.24))),Math.abs(Q-le)<.004&&(Ne(Q),Q=null))}const Aa=()=>P[s]?.pace??1;function Ri(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),n=2.7*Aa()/i*Math.min(1,e/(Math.hypot(a,o)||1)),l=n*(a*Math.sin(p)+o*Math.cos(p)),c=n*(a*Math.cos(p)-o*Math.sin(p));for(let w=0;w<i;w++)je(h+l,d)&&(h+=l),je(h,d+c)&&(d+=c)}function Fi(e){f?.between&&e.turn&&(f.face=void 0);const a=!f||f.between&&Math.hypot(f.x-h,f.y-d)<.02;L&&a&&(e.forward||e.right)&&Pt()}function Si(e){const a=(i,n)=>(e.get(i)||0)-(e.get(n)||0);e.size&&!f?.between&&(f=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(Q=null),Fi(o),(f?.between||L||$)&&(o.forward=o.right=0),$&&(e.size||E)&&($.turned=!!(o.turn||E)),o}function Ra(e){if(K=0,!z||Sa||!t.open||document.hidden)return;if(!se.size&&!E&&e-W<12){K=requestAnimationFrame(Ra);return}const a=Math.max(0,(e-W)/1e3),o=Math.min(.15,a);Ei(e-W),W=e;const i=Ti(o),n=zi(o,Si(i));Ai(o,n),f&&Li(f.arriving&&f.speed!==void 0?Math.min(.5,a):o),$&&ai(o),Ri(o,n);const l=ze();l&&(Y+=o),ht(),te(o),z&&(i.size||l||ho())&&(K=requestAnimationFrame(Ra))}const ho=()=>!!(f||$||ne||ge||de||ue||Pe||Q!==null);function Ne(e){le=Math.max(-.95,Math.min(.95,e));const a=Math.abs(le)>.25;a!==(Ie.dataset.away==="true")&&(Ie.dataset.away=a,Ie.textContent=a?"Look ahead":"Look up")}Ie.onclick=()=>{Q=Ie.dataset.away==="true"?0:-.8,Fe()};function Ii(e,a){if(a<=1e-6)return 0;const o=[h,d],i=Math.max(1,Math.ceil(e/.1)),n=(f.x-h)/a*e/i,l=(f.y-d)/a*e/i;for(let c=0;c<i;c++){const w=h+n,S=d+l;(f.between||je(w,d))&&(h=w),(f.between||je(h,S))&&(d=S)}return Math.hypot(h-o[0],d-o[1])}function Li(e){const a=Math.hypot(f.x-h,f.y-d);f.face!==void 0&&(p+=(f.face-p)*(1-Math.exp(-e/(f.slow??.28)))),f.between&&(U=f.eye+(f.low-f.eye)*(f.from?Math.min(1,a/f.from):0)),f.speed=Math.min((f.speed??0)+e*(f.between?3:7),f.between?1.3:2.7*Aa()*(f.brisk??1),f.passing?2.7*Aa():.25+a*2.6);const o=Math.min(a,f.speed*e);f.stuck=Ii(o,a)<o*.3?f.stuck+e:0,!(f.face!==void 0&&!f.passing&&Math.abs(f.face-p)>=.004)&&(a<(f.passing?.3:.02)||!f.between&&f.stuck>.25)&&mo()}function mo(){if(f.between)return ma();const{arrived:e,speed:a}=f;f=null,e?.(a)}function $i(){f&&!f.between&&(je(f.x,f.y)&&([h,d]=[f.x,f.y]),p=f.face??p),f&&mo(),$&&eo(),te()}function Fe(){K||(W=performance.now(),K=requestAnimationFrame(Ra))}function tt(){$&&eo(),f?.arriving&&([h,d]=[f.x,f.y]),f?.aboard&&Object.assign(f,re),f?.between&&(f.arrived=void 0,ma()),se.clear(),Wt(),E=f=Q=null,ne=ge=de=ue=Pe=0,cancelAnimationFrame(K),K=0,Ot()}const Fa={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function uo(e){if(Object.hasOwn(Fa,e.code)){if(e.type==="keyup")return Lt(e.code);e.target.tagName==="SELECT"||!z||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),dt(e.code,Fa[e.code]))}}t.addEventListener("keydown",uo,b),t.addEventListener("keyup",uo,b),window.addEventListener("blur",tt,b);let Sa=!1;function Ia(){xe(),z&&!K&&te()}document.addEventListener("visibilitychange",()=>{tt(),document.hidden||Ia()},b),window.addEventListener("focus",Ia,b);const oa=[...t.querySelectorAll("[data-walk]")];function Wt(){const e=new Set([...se.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of oa)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of oa)e.onpointerdown=a=>{a.button!==0||!z||(e.setPointerCapture(a.pointerId),dt(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(se.get(a.pointerId).touch=!0,Wt()))},e.onpointermove=a=>{const o=se.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),n=oa.includes(i)?i.dataset.walk:null;n!==o.action&&((n==="up"||n==="down")&&ye(),o.action=n,o.remaining=0,Wt())},e.onpointerup=a=>{Lt(a.pointerId),Wt()},e.onpointercancel=e.onlostpointercapture=a=>{se.get(a.pointerId)?.down&&se.delete(a.pointerId),Wt()},e.onclick=a=>{a.detail||!z||(dt(e,e.dataset.walk),Lt(e))};const po=e=>e.pointerType==="touch"?10:6;y.onpointerdown=e=>{E||e.button!==0||(y.setPointerCapture(e.pointerId),ue=0,Q=null,E={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},y.onpointerup=e=>{const a=Math.abs(e.clientX-E?.from[0]);if(E?.id===e.pointerId){if(!E.turned&&!E.tilted&&a<po(e))return f?.arriving&&(f=null),mi(e);le&&Math.abs(le)<.1&&(Q=0),!Z.matches&&E.turned&&e.timeStamp-E.stamp<60&&(ue=Math.max(-2.6,Math.min(2.6,E.rate)))}},y.onpointermove=e=>{if(!E&&e.pointerType==="mouse"){const i=y.getBoundingClientRect();y.style.cursor=Wa(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(E?.id!==e.pointerId)return;Math.abs(e.clientX-E.from[0])>=po(e)&&(E.turned=!0),!E.tilted&&Math.abs(e.clientY-E.from[1])>=24&&(E.tilted=!0,E.y=e.clientY),E.tilted&&(Ne(le-(e.clientY-E.y)*2/y.clientHeight),E.y=e.clientY);const a=(E.x-e.clientX)*3/y.clientWidth,o=Math.max(1,e.timeStamp-E.stamp)/1e3;p+=a,E.turned&&f&&(f.face=void 0),(E.turned||E.tilted)&&f?.arriving&&(f=null),E.rate+=(a/o-E.rate)*Math.min(1,o/.05),E.stamp=e.timeStamp,E.x=e.clientX,Fe()},y.onlostpointercapture=e=>{E?.id===e.pointerId&&(E=null,Fe())},y.addEventListener("webglcontextlost",()=>La("lost"),b),t.querySelector(".quality").addEventListener("change",()=>te(),b),y.addEventListener("reprinted",()=>{z&&!K&&te()},b);let ia;const wo=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,ia=requestAnimationFrame(()=>La(o))};te(0,a),z&&e&&P[s]?.reshaped()&&te(0,a)});wo.observe(y);function vo(){z=!1,cancelAnimationFrame(ia),tt(),k.abort(),m.sky.close(),wo.disconnect(),nt.remove(),Ae.remove(),Qe.remove(),et.remove(),y.remove();for(const e of[He,it,Ee,Ue,Ie,Te,De,...oa])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;m.close()}function La(e){G(e),vo()}y.hidden=!0,t.prepend(y,et);function $a(){He.hidden=s<0;const e=P[s]?.buttons;De.hidden=e?!e.identify:s!==6&&s!==7,De.textContent=e?.identify?.[0]??"Identify",e?De.removeAttribute("aria-label"):De.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),be=oe=void 0,Ze=Le.map(a=>a.textContent),ut.clear(),$e=Ve=-1,m.choose(-1),m.begin(null),Be=null,Se[s]&&(Ee.textContent=Se[s].label),s===9&&(Ee.textContent="Use the computer"),e?.play&&(Ee.textContent=e.play[0]),it.textContent=e?.feed?.[0]??(s===8?"Use the computer":s===9?"Touch the water":"Feed the koi"),Ue.textContent=e?.sail?.[0]??(s===8?"Review desk":"Use the computer"),y.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),xe()}return{dispose:vo,prepare:va,takeLift:ta,labels:ao,diagram:()=>P[s]?.diagram?.(),goInside:()=>P[s]?.goInside?.(),backUpstairs(){const{turn:e,stand:a}=me.portals.find(o=>o.room===s);tt(),L=null,U=Ye,[h,d,p]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],m.hoist.splice(0,3,...Ca(!0,99).hoist),ae=q.up,Ne(0),nt.reset(),s=10,$a(),te(),z&&!Z.matches&&y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),Ot()},hold(e){Sa!==e&&(Sa=e,e?(ye(),tt()):Ia())},enter(e,a,o){$=ee=null,tt(),L=null,U=Ye,nt.reset(),s=o,ae=0,m.hoist.splice(0,4,0,1,0,0),$a();const{turn:i,stand:n}=xt[e];p=i,h=a?n*Math.sin(p):0,d=a?n*Math.cos(p):0;const l=P[s]?.stop??(s===6?wn:-4.4);s>=0&&(h=p=0,d=Z.matches?l:Pa(s)?.start??P[s]?.start??-5.8),Ne(0),Ie.hidden=!1,z=!0,xe(),y.hidden=!1,P[s]?.enter(H),Ka(),co()&&xi(),te(),z&&!Z.matches&&(y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&!co()&&Re({x:0,y:l,arriving:!!Pa(s),brisk:Math.max(1,(l-d)/4.5)})),Ot()},exit(){Ae(-1,0),He.hidden=De.hidden=it.hidden=Ee.hidden=Ue.hidden=Ie.hidden=Qe.hidden=et.hidden=!0,clearTimeout(kt),t.classList.remove("observing","by-foot"),z=!1,$=ee=null,cancelAnimationFrame(ia),tt(),L=null,U=Ye,Te.hidden=!0,t.classList.remove("seated"),y.hidden=!0,m.rest()}}}
