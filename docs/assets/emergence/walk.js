import{portraitCard as Nn}from"./field-guide.js?v=2f44c2ed67";import{returnable as qn,begin as jt,compile as xo,sunlight as Un,waterLight as Pn,swell as Bn,movement as Cn,frames as Wt,shadowPass as Dn,reefPass as On,finishPass as Gn,netUnit as jn}from"./render-passes.js?v=eae448f317";import{compass as Wn}from"./compass.js?v=14a68ab61f";import{printPass as Yn,hitsPrint as Xn}from"./prints.js?v=62e372859d";import{mailPrints as Hn,lying as Kn,mailLabels as Vn}from"./mailpieces.js?v=7aca000761";import{livingLabels as Zn,upstairsLabels as go}from"./origins.js?v=04e54a1628";import{panelPrints as Qn,panelLabels as Jn,introductions as ei,studyLabels as ti}from"./panels.js?v=62a95e43d2";import{hasClock as Ua,clockHands as Pa}from"./clock.js?v=7834006b44";import{interior as ai,skyBox as oi,hallAdditions as ni,meshed as ii,gardenPath as ri,roomPath as si}from"./rooms.js?v=2ce097eb0e";import{shoal as li,reefSources as ci,species as Yt,counts as Xt,reach as fi,casters as di,firsts as ko}from"./reef.js?v=aa00ae78f3";import{pond as hi,pondField as Mo,overWater as mi,residents as ui}from"./garden.js?v=c15ee0ae30";import{bathysphere as Eo,dome as pi,lamps as ia,signs as Ye,signSize as To,screenHigh as zo,curtainHigh as Ao,arrival as wi,aquariumPath as vi,clearSight as yi,seatBy as bi,onSeat as xi,standing as Xe}from"./aquarium.js?v=fe8d12c730";import{hung as yt}from"./bones.js?v=cc6ecf3f1c";import{jellySources as gi}from"./jellies.js?v=28ed173012";import{skins as ki,skinSize as Ro}from"./skins.js?v=53ffe94bb7";import{glassPass as Mi,glassSources as Ei}from"./glass.js?v=c425612676";import{chandelierPass as Ti,chandelierSources as zi,chandelierLight as Ai}from"./chandelier.js?v=3805be779b";import{creased as Ri,surfaces as Fi}from"./surfaces.js?v=6ae514c871";import{made as Si,paletteSource as Ii,librarySource as Li}from"./materials.js?v=66b1ed66d4";import{tiles as _i,tilesSource as $i}from"./tiles.js?v=00a2ca3bc7";import{inThePassage as ra}from"./masonry.js?v=a56d230ace";import{built as Ni,passageOf as Ba}from"./threshold.js?v=e5d3cc3d29";import{sea as qi,caustics as Ui,net as Ca}from"./water.js?v=4cb2ebad2a";import{motesPass as Pi,motesSources as Bi}from"./motes.js?v=406f229ca2";import{paving as Ci,spoutBeat as Di}from"./places.js?v=087b4da24d";import{acts as _e,begun as Fo,glowing as Oi,lasts as sa,heads as Gi,runsOf as So,parting as ji}from"./exhibits.js?v=80c2cfb429";import{wavePass as Wi}from"./waveroom.js?v=9ffe093c31";import{helm as Ht}from"./helm.js?v=8dc41fafef";import{anthill as Kt}from"./anthill.js?v=d8d141c764";import{monitor as Io,onMonitor as Lo}from"./mailscreen.js?v=dbe9b9e665";import{tubePass as Yi,tubeSources as Xi,tubeLight as Da}from"./tube.js?v=f56f4a1119";import{lift as q,gateway as _o,liftPass as Hi,liftSources as Ki,hoisted as Vi,cabLight as Zi,galleryLight as Qi,liftWell as Ji,byLift as ct,fromLift as er,journey as Oa,descent as $o,parting as tr}from"./lift.js?v=978cdbc290";import{pool as Vt,desk as St,keyboard as ar,hours as or,wavePath as nr,waveSeat as ir,waveWay as rr,waterAhead as sr,ontoDesk as lr,seatAhead as cr,onWaveSeat as fr,overlooks as dr,sees as Ga,lapsBy as hr,dripsBy as mr,dripAt as ur,drips as pr,bellAt as No}from"./poolroom.js?v=f17289e5bc";import{carried as wr,pigeonholes as vr,letters as yr,posted as br,post as qo,mailroomPath as xr,mailroomWay as gr,chairBy as Uo,onChair as kr,onDesk as Mr,seat as Er,gate as Po,wall as It}from"./mailroom.js?v=955b6afaeb";import{cases as Tr}from"./cases.js?v=845240b6ef";import{bays as bt,isGallery as ja,hallPath as zr,entrance as Bo}from"./bays.js?v=f7f795e9af";import{lectern as tt,lecternLamp as Ar}from"./lectern.js?v=a0c78a6a78";import{lanterns as Rr}from"./hallwork.js?v=072d1fafdb";import{vault as Fr}from"./ceiling.js?v=76fd143489";import{door as la,pivots as Sr,throughDoor as Ir}from"./landmarks.js?v=8c315e6e1a";import{fleet as Lr,heard as _r,tags as Lt,masts as ca,mastHigh as $r,runways as de,taxiway as ze,gates as Co,terminal as ft,level as Wa,movers as Nr}from"./airport.js?v=41571452c5";import{lightsPass as qr,lightsSources as Ur}from"./lights.js?v=526de7e658";import{croaks as Do,caller as Pr}from"./fauna.js?v=a935cefb30";import{windows as fa,moonOver as Oo,nightOver as Go,firmament as Br,skyPass as Cr,openAir as _t,places as Dr}from"./firmament.js?v=8b6ac0de03";import{gardenLife as Or,gardenSources as Gr,visitors as Zt,feeding as jr,feedingLasts as Wr,pondLight as Yr,poolLight as Xr}from"./pond.js?v=81d1660cf9";const jo=Object.fromEntries(Object.entries(go).map(([t,[w]])=>[t,{prints:[w.print],tint:[1,.98,.96]}])),Wo=.07,Hr=`#version 300 es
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
${Cn}
#if hall==8
${wr}
#endif
#if hall<0
${Vi}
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
    else if (material==1) material = ${Si("ivory")}+16*((int(floor(atan(world.x,world.y)*${(3/Math.PI).toFixed(6)}+6.))*3)%10);
#endif
    // What an exhibit has moved is lit by its faces: its smooth normals describe it at rest.
    if (distance(world,point.xyz*.001)<1e-4) soft = smoothed.xyz;
#if hall==1
    // An airliner is stiff: its normals turn with it.
    if (phase==${Lt[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${Lt[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${Lt[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,Kr=`#version 300 es
#define PLAIN (part<=0)
// Where the museum's own stone is laid (materials.js): the hall, and the rooms with its doorway (threshold.js).
#define STONE (PLAIN && (hall<0${[...Ni].map(t=>" || hall=="+t).join("")}))
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${ia.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*Nr}];
#endif
${Un}
${Pn}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${Bn}
${Fo}
${Oi}
${Yr}
#if hall==7 && PLAIN
#endif
#if part==3
${Fr}
#endif
#if hall==8
${vr}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${It.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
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
${qi}
${Ai}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ia.map(t=>"vec3("+t.map(w=>w.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ia.map(t=>"vec3("+t.map(w=>w.toFixed(2)).join()+")").join()});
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
${Fi}
#if STONE
${Li}
#if hall==5
${$i}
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
  ${Ji}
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
    vec2 p=vec2(dot(world.xy,across)+dot(ray.xy,across)*${fa.behind.toFixed(2)},world.z+ray.z*${fa.behind.toFixed(2)}-(${fa.low.toFixed(2)}))/${fa.size.toFixed(2)}+vec2(.5,0.);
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
    const vec3 moon=${Oo(3)};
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
    float moon=pow(max(0.,dot(reflect(ray,wave),${Oo(7)})),140.)*lit(vec3(0,0,1));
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
  ${Ii}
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
    vec2 arc=vec2(world.y,world.z-${(q.up+_o.spring).toFixed(3)});
    if (arc.y>0. && length(arc)<${(_o.half+.26).toFixed(3)} && abs(world.x)>8.) { drum=atan(arc.y,arc.x)*${(9/Math.PI).toFixed(6)}; tall=length(arc)*${(Math.PI/9).toFixed(6)}; on=1.; }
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
    float wash=1.05*smoothstep(${(It.low-1.2).toFixed(2)},${(It.low+It.rows*It.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${It.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${Lt[0]})<.002 || abs(phase-${Lt[1]})<.002 || abs(phase-${Lt[2]})<.002, tarmac=world.z<${(Wa+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(ze.x-ze.half-.25).toFixed(2)})*step(q.y,${ft.y.toFixed(2)}), way=(1.-smoothstep(${ze.half.toFixed(2)}+.25,${ze.half.toFixed(2)}+.25+aw,abs(ax-(${ze.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(de.east.half+.3).toFixed(2)},${(de.east.half+.3).toFixed(2)}+aw,abs(ax-(${de.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${ze.x.toFixed(2)},ax);
    vec2 slab=paving(q,vec2(1.9,1.9));
    float worn=cloud(vec3(q*.55,1.)), wetness=smoothstep(.42,.66,cloud(vec3(q*vec2(.8,.35),7.)));
    vec3 grass=vec3(.018,.044,.034)*(.6+.9*noise(q*vec2(9.,5.))), asphalt=vec3(.050,.056,.074)*(.75+.55*worn), concrete=vec3(.120,.124,.140)*(.82+.26*slab.y)*(1.-.45*slab.x)*(.85+.3*worn);
    base=mix(grass,asphalt,max(way,max(strip,yard)));
    base=mix(base,concrete,apron);
    // Rubber, where the wheels come down.
    if (q.x>0.) base*=1.-.45*strip*smoothstep(${(de.east.to-14).toFixed(1)},${(de.east.to-7).toFixed(1)},q.y)*(1.-smoothstep(${(de.east.to-5).toFixed(1)},${(de.east.to-1).toFixed(1)},q.y))*(1.-smoothstep(.35,.75,abs(abs(ax-(${de.east.x.toFixed(2)}))-.45)));
    // Paint: white on the runways, yellow for the way to a gate.
    float r=abs(ax-(${de.east.x.toFixed(2)})), white=0., yellow=0., top=q.x>0. ? ${de.east.to.toFixed(2)} : ${de.west.to.toFixed(2)};
    float within=step(${de.east.from.toFixed(2)},q.y)*step(q.y,top);
    white=within*(1.-smoothstep(.045,.045+aw,abs(r-2.12)));
    white=max(white,within*(1.-smoothstep(.055,.055+aw,r))*(1.-smoothstep(.30,.30+e.y,abs(fract(q.y/2.4)-.5)*1.)));
    float keys=(1.-smoothstep(.27,.27+aw/.52,abs(fract(r/.52)-.5)))*step(r,1.95)*step(.16,r);
    white=max(white,keys*max(step(top-2.1,q.y)*step(q.y,top-.35),step(${de.east.from.toFixed(2)}+.35,q.y)*step(q.y,${de.east.from.toFixed(2)}+2.1)));
    white=max(white,within*(1.-smoothstep(.30,.30+aw,abs(r-1.0)))*(1.-smoothstep(.75,.75+e.y,abs(q.y-top+6.))));
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${ze.x.toFixed(2)}))))*step(${ze.from.toFixed(2)},q.y)*step(q.y,${ze.to.toFixed(2)});
    ${Co.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${ze.x.toFixed(2)}));`).join(" ")}
    ${Co.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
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
    const float front=hall==6 ? ${la.at(6).toFixed(2)} : ${la.at(0).toFixed(2)};
    vec3 to=vec3(0.,front-.6,1.5)-world, warm=vec3(1.,.62,.30);
    float far=dot(to,to), spread=abs(world.x)/max(.4,world.y-front+2.);
#if STONE
    // The museum's own doorway is dim, so that the eye goes out to the world.
    bool within=hall==6 ? ${ra(6,"world")} : ${ra(0,"world")};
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
  vec3 lamps_=lamplight(world,n)*(${ra(8,"world")} ? .25 : 1.);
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
    vec3 to=vec3(${Sr[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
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
      if (since>=0.) head=1.6*acting(${sa(5)})*wake(phase,since/${(_e[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((Ao[0]+Ao[1])/2-.02).toFixed(3)});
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
      const vec3 middle[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([t])=>"vec3("+t.map(w=>w.toFixed(3)).join()+")").join()});
      const vec3 right[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([,t])=>"vec3("+t.map(w=>w.toFixed(3)).join()+")").join()});
      const vec3 upward[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([,,t])=>"vec3("+t.map(w=>w.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${Ye.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${To[0].toFixed(4)},-dot(from,upward[which])/${To[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${Eo[0].toFixed(3)},${Eo[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${pi.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${ia.map(t=>"vec3("+t.map(w=>w.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((zo[0]+zo[1])/2).toFixed(2)})))+.10*noise(q*9.);
    rgb=mix(vec3(.98,.80,.56)*even*.80,vec3(.070,.045,.034),wood);
  }
  // Pale bone faces the sea's light. Seen across the tank it would shine like a lamp, so it dims and greys with the water.
  if (material==18) rgb=mix(rgb,vec3(.50,.54,.52)*dot(rgb,vec3(.3,.5,.2)),.85*smoothstep(.5,6.,wet(vec3(eye.xy,stature),world)));
#if STONE
  // The sea's light hardly reaches into the passage at the door, which the lit doors warm as they do every other.
  if (${ra(6,"world")} && material!=5) {
    vec3 to=vec3(0.,${(la.at(6)-.6).toFixed(2)},1.5)-world;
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
    if (material==13 || material==18) {
      // Petals pass light on, most where the moon is behind them.
      float behind=pow(max(0.,-dot(view,light)),2.);
      vec3 lit1=base*vec3(1.04,.86,.90);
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
    // Each bay's lanterns hang at a height of their own. Their light warms what is beside them, and least of all the lanterns themselves.
    const float hung[6]=float[6](${Rr.heights.map(t=>t.toFixed(2)).join()});
    float drop=world.z-hung[int(mod(round(az/1.0471976),6.))];
    bool own=d<.065 && abs(drop)<.76;
    if (own) rgb+=base*vec3(1.,.62,.30)*.42*(1.-.5*abs(drop)/.76);
    else rgb+=vec3(1.,.56,.22)*(.18/(.16+d+drop*drop)+.075/(.55+d))*(material==5 ? 0. : 1.);
    // The reading lamp over the guest book lights what lies below its shade.
    vec3 to=vec3(${Ar.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${Zi}
    ${Qi}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
    if (material==5 && (own || cos(arch)*length(world.xy)>7.)) {
      // The opal glass of the lanterns and the arches' lamps: pale where it is seen square on and round the flame, amber at its edges and its ends.
      float clear=smoothstep(.15,1.,abs(dot(n,view)))*(own ? 1.-.55*smoothstep(.02,.36,abs(drop+.06)) : 1.);
      rgb=mix(vec3(.96,.56,.22),vec3(1.,.90,.68),clear); glow=.30+.45*clear;
    }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${ca.length}]=vec2[${ca.length}](${ca.map(t=>"vec2("+t.map(w=>w.toFixed(2)).join()+")").join()});
    for (int i=0;i<${ca.length};i++) {
      vec3 to=vec3(masts[i],${$r.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(ft.y-ft.deep).toFixed(2)}-world.y))*step(abs(world.x),${ft.half.toFixed(1)})*step(world.y,${ft.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${de.east.x.toFixed(2)}))-(${de.east.half.toFixed(2)})), b=(fract((world.y-(${de.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(de.east.to+1).toFixed(1)} : ${(de.west.to+1).toFixed(1)})*step(${(de.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${ze.x.toFixed(2)}))-(${ze.half.toFixed(2)})); b=(fract((world.y-(${(ze.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(ze.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${Wa.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${Wa.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(ft.y-ft.deep-.1).toFixed(2)} && world.y<${ft.y.toFixed(1)} && !side1;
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
  ${Da(Ht.tube)}
#elif hall==5
  ${Da(Kt.tube)}
#elif hall==8
  ${Da(Io.tube)}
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
}`,Yo=`#version 300 es
precision lowp float;
void main() {}`,Xo=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${Fo}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,w,T,j){const D=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!D)throw Error("WebGL 2 unavailable");const U=qn(D),L=["murals.webp?v=b019b70a86","signs.webp?v=865bf177d2"],y=L.map(()=>new Image),d=()=>{for(const g of y)g.removeAttribute("src")};try{j.throwIfAborted(),j.addEventListener("abort",d,{once:!0}),L.forEach((x,m)=>{y[m].src=new URL(x,import.meta.url)});const g=await Vr(D,t,w,T,j,y);return j.throwIfAborted(),g.close=U,g}catch(g){throw d(),U(),g}finally{j.removeEventListener("abort",d)}}async function Vr(t,w,T,j,D,U){const L=(i,p)=>[Hr,Kr].map(k=>k.replace(`
`,`
#define hall (`+i+`)
#define part (`+p+`)
#define OPEN `+Number(_t(i))+`
`).replace("//firmament",()=>p===2&&_t(i)?Br(i):""));for(const i of[L(-1,-1),L(-1,3),ci,gi,Gr,Ei,zi,Bi,Ur,Xi,Ki])jt(t,...i);const y=await fetch(new URL("rotunda.bin?v=d9447e0089",import.meta.url),{signal:D}).then(i=>{if(!i.ok)throw Error("Missing room geometry");return i.arrayBuffer()}).catch(i=>{throw Object.assign(Error("The rooms did not download",{cause:i}),{again:!0})}),d=4+8*new DataView(y).getUint32(0,!0);if(d>=y.byteLength||(y.byteLength-d)%6)throw Error("Invalid mesh");const g=new Map,x={program:null};function m(i,p,k){let b=g.get(i+"/"+p);if(!b){const[M,I]=L(i,p),R=xo(t,M,I);b={program:R};for(const F of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist","turned","vista","galaxy","vantage","pixel","drifting"])b[F]=t.getUniformLocation(R,F);t.useProgram(R);for(const[F,O]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(R,F),O);if(t.uniform4f(t.getUniformLocation(R,"sunFrame"),...k),p===0){const F=O=>{const A={program:xo(t,M,O)};for(const _ of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])A[_]=t.getUniformLocation(A.program,_);return A};b.outline=F(Yo),(i===0||i===4)&&(b.drawing=F(Xo(i))),t.useProgram(R)}g.set(i+"/"+p,b)}return x.program=b.program,t.useProgram(b.program),b}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const h=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,h);const u=new Int16Array(y,4,(d-4)/2),W=ni(),X=welded(W);for(let i=0;i<u.length;i+=4)u[i+2]===-105&&Math.hypot(u[i],u[i+1])<1e3&&(u[i+2]=-5);const E=new Int16Array(u.length+X.vertices.length);E.set(u),E.set(X.vertices,u.length),t.bufferData(t.ARRAY_BUFFER,E,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const z=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,z);const s=new Uint16Array(y,d),H=new Uint16Array(s.length+X.index.length),ie=i=>[0,1,2].every(p=>u[4*s[i+p]+2]>8600)&&Ee(i)>.5,Ee=i=>{const[p,k,b]=[0,1,2].map(F=>[...u.subarray(4*s[i+F],4*s[i+F]+3)]),[M,I]=[k,b].map(F=>F.map((O,A)=>O-p[A])),R=[M[1]*I[2]-M[2]*I[1],M[2]*I[0]-M[0]*I[2],M[0]*I[1]-M[1]*I[0]];return Math.abs(R[2])/(Math.hypot(...R)||1)},[fe,we,ce]=[[],[],[]],Be=i=>[0,1,2].some(p=>u[4*s[i+p]+2]>8560);for(let i=0;i<s.length;i+=3)(ie(i)?we:Be(i)?ce:fe).push(...s.subarray(i,i+3));const Z=fe.length;fe.push(...ce),s.set(fe),s.set(we,fe.length),H.set(s),H.set(X.index.map(i=>i+u.length/4),s.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,H,t.STATIC_DRAW);const f=[];for(let i=0,p;i<fe.length;i=p){let k=1/0,b=-1/0,M=1/0,I=-1/0;p=Math.min(i+384,i<Z?Z:fe.length);for(let R=i;R<p;R++){const F=4*H[R],O=E[F]*.001,A=E[F+1]*.001;k=Math.min(k,O),b=Math.max(b,O),M=Math.min(M,A),I=Math.max(I,A)}f.push({start:i,end:p,x:(k+b)/2,y:(M+I)/2,r:Math.hypot(b-k,I-M)/2})}function B(i,p,k,b,M){const I=Math.sin(k),R=Math.cos(k),F=Math.hypot(1,b),O=M?fe.length:Z;let A=0;t.enable(t.CULL_FACE);for(const _ of f){if(_.start>=O)break;const G=_.x-i,Q=_.y-p;G*I+Q*R+_.r*F>=Math.abs(G*R-Q*I)*b||(_.start>A&&t.drawElements(t.TRIANGLES,_.start-A,t.UNSIGNED_SHORT,2*A),A=_.end)}A<O&&t.drawElements(t.TRIANGLES,O-A,t.UNSIGNED_SHORT,2*A),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,X.index.length,t.UNSIGNED_SHORT,2*s.length)}function $(i){const p=t.createTexture();return t.bindTexture(t.TEXTURE_2D,p),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,i),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),p}const re=T.map($);await new Promise((i,p)=>{const k=()=>p(D.reason);if(D.aborted)return k();D.addEventListener("abort",k,{once:!0}),Promise.all(U.map(b=>b.decode())).then(i,p).finally(()=>D.removeEventListener("abort",k))}),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,U[0]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,U[1]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const ae=stone();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,ae),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,Ro,Ro,0,t.RGBA,t.UNSIGNED_BYTE,ki()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+jn),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,Ca.size,Ca.size,Ca.frames,0,t.RED,t.UNSIGNED_BYTE,Ui()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const N=Dn(t,x),me=On(t,x),P=Gn(t,x),ee=li(t,x),ge=Or(t,x),at=Mi(t,x),V=Ti(t,x),He=Pi(t,x),ot=qr(t,x),Ae=Wi(t),Ce=Yn(t,x,{8:Hn,...Qn,...jo},()=>w.dispatchEvent(new Event("reprinted"))),$e=Yi(t,x,{3:Ht.tube,5:Kt.tube,8:Io.tube}),xt=Hi(t,x),Re=Cr(t),K=[0,1,0,0];let Fe=null,ke,dt=null,se=-1;const ht=t.createBuffer(),mt=t.createBuffer(),De=t.createBuffer(),gt=t.createBuffer();let Ke=null,Oe=-1,kt=0,Se=0,Ne,Mt;const Ve=document.querySelector(".rotunda .quality"),ve=frameBudget(),qe=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function Ze(i,p,k,b){const M=w.clientWidth,I=w.clientHeight,R=Math.min(2,devicePixelRatio),F=ve.sample(i,M,I,R,p,k,b),O=p?R:3840/Math.max(M,I),A=Math.min(O,F/Math.max(M,I),Math.sqrt(8294400/(M*I)),qe/Math.max(M,I)),[_,G]=bufferSize(M,I,A);return(_!==w.width||G!==w.height)&&(w.width=_,w.height=G,ve.resetSamples()),[_,G]}function ue(i,p,k){return i<0?[Math.min(p*1.65,k*1.22),Wt.gallery]:[Math.min(p*(i===6?1.64:1.24),k*1.16),i===6?Wt.tank:i===7?Wt.garden:Wt.gallery]}function ye(i,p,k,b,M,I,R,F,O){const[A,_]=ue(b,R,F),G=Math.max(-.9,Math.min(1.05,Wo+(b===7?.27*mi(i,p):vt[b]?.raised?.(p)??0)+I)),Q=dt!==null&&M-dt<_e[b]?.lasts?M-dt:-1,oe=b===0||b===4;b!==Oe&&oe&&(Mt=So(b,j));const Y=b===8&&yr(M,Q);return{x:i,y:p,angle:k,room:b,time:M,look:I,w:R,h:F,frame:_,lift:G,since:Q,mail:Y,hands:Ua(b)&&Pa(),camera:[i,p,Math.sin(k),Math.cos(k),O],zoom:[A/R,A/F],lead:Q>=0&&oe&&Gi(b,Mt,Q),filled:Y&&br(M,Q),planes:b===1&&Lr(M),fish:b===7&&ge.at(M,ke,_)}}function Te(i,p,k=p.room){const{time:b,frame:M,lift:I,since:R,camera:F,zoom:O,lead:A,mail:_,filled:G,planes:Q,fish:oe}=p,Y=m(k,i,M);if(t.uniform2f(Y.scale,...O),t.uniform1f(Y.lift,I),t.uniform4f(Y.eye,...F.slice(0,4)),t.uniform1f(Y.stature,F[4]),t.uniform4f(Y.dial,0,0,0,0),t.uniform1f(Y.clockTime,b),p.hands&&t.uniform2f(Y.wallClock,...p.hands),t.uniform1f(Y.since,R),Y.vista&&Re.bind(Y,k,p),Y.hoist&&t.uniform3f(Y.hoist,...K.slice(0,3)),A&&t.uniform3fv(Y.heads,A),_&&(t.uniform4fv(Y.mail,_),t.uniform4fv(Y.posted,G)),Q&&t.uniform4fv(Y.fleet,Q),oe){const ne=ke&&b-ke.at<Wr;t.uniform4fv(Y.koi,oe),t.uniform4f(Y.fed,...ne?[ke.x,ke.y,b-ke.at,1]:[0,0,0,0])}return Y}function Et(i){const p=[];let k=ai(i,j,p);Se=k.length/4-k.solid,p.length&&(k=da(k,ee.plant(p)),t.bindBuffer(t.ARRAY_BUFFER,ht));const b=inParts(k.subarray(0,k.length-4*Se),i),M=Se?da(b.mesh,k.subarray(-4*Se)):b.mesh,{vertices:I,normals:R,index:F}=welded(M,Ri(M));t.bindBuffer(t.ARRAY_BUFFER,De),t.bufferData(t.ARRAY_BUFFER,R,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,ht),t.bufferData(t.ARRAY_BUFFER,I,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,F,t.STATIC_DRAW),Ke=null,i===7&&(Ke=shadeMakers(M.subarray(0,k.length-4*Se),F,Wt.garden),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,gt),t.bufferData(t.ELEMENT_ARRAY_BUFFER,Ke,t.STATIC_DRAW),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,mt)),kt=k.length/4-Se,Ne=b.ends.map((O,A)=>{const _=A?b.ends[A-1]:0;return{start:_,count:O-_,chunks:ja(i)?roomChunks(b.mesh.subarray(4*_,4*O)):null}}),g.has(i+"/0")||(jt(t,L(i,0)[0],Yo),(i===0||i===4)&&jt(t,L(i,0)[0],Xo(i)),Ne.forEach((O,A)=>{(O.count||!A)&&jt(t,...L(i,A))})),Oe=i}function ut(i){i>=0?(t.bindBuffer(t.ARRAY_BUFFER,ht),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,mt),i!==Oe&&Et(i),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,De),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,h),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,z),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}function Tt(i){if(!Ke||i!==Oe)return zt(i);t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,gt),t.drawElements(t.TRIANGLES,Ke.length,t.UNSIGNED_INT,0),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,mt)}const zt=i=>{i>=0?t.drawElements(t.TRIANGLES,kt,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,s.length+W.solid,t.UNSIGNED_SHORT,0)};function pt(i){const{x:p,y:k,angle:b,room:M,time:I,frame:R,lift:F,since:O,camera:A,zoom:_,lead:G,mail:Q,planes:oe}=i,Y=m(M,0,R),ne=G?Y.drawing:Y.outline;function rt({start:Me,count:he,chunks:Ie}){Ie?visibleRanges(Ie,p,k,b,_[0],(Je,st)=>t.drawElements(t.TRIANGLES,st,t.UNSIGNED_INT,4*(Me+Je))):t.drawElements(t.TRIANGLES,he,t.UNSIGNED_INT,4*Me)}t.useProgram(ne.program),t.uniform4f(ne.eye,...A.slice(0,4)),t.uniform1f(ne.stature,A[4]),t.uniform2f(ne.scale,..._),t.uniform1f(ne.clockTime,I),i.hands&&t.uniform2f(ne.wallClock,...i.hands),t.uniform1f(ne.lift,F),t.uniform1f(ne.since,O),G&&t.uniform3fv(ne.heads,G),Q&&t.uniform4fv(ne.mail,Q),oe&&t.uniform4fv(ne.fleet,oe),t.colorMask(!1,!1,!1,!1),Ke?Tt(M):Ne.forEach(rt),t.colorMask(!0,!0,!0,!0),t.depthMask(!!Ke),t.depthFunc(t.LEQUAL),Ne.forEach((Me,he)=>{Me.count&&(Te(he,i),rt(Me))}),t.depthFunc(t.LESS),t.depthMask(!0)}function Ge(i,p){t.enable(t.BLEND),i(),t.depthMask(!1),p(),t.depthMask(!0),t.disable(t.BLEND)}const wt=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function Qe(i,p,k){const{x:b,y:M,angle:I,time:R,w:F,h:O,lift:A,camera:_,zoom:G}=i,Q=k&&ve.light,oe=di(ee.at(R));me(F,O,[b,M,I,A,_[4]].join(","),()=>pt(i),_,G,A,R,oe,p),ee(R,_,G,A,se,oe,Q),V(R,_,G,A),Ge(wt,()=>{He(R,_,G,A,O,Q),ee.film(R,_,G,A,se),at(R,_,G,A)})}let pe;const nt=i=>{_t(i.room)&&Re.draw(i.room,i,oi(i.room),le.still)};function xe(i){pe?.draw(i),pt(i),nt(i),ge.draw(i.time,i.camera,i.zoom,i.frame,se,ke,i.lift),Te(2,i),Ge(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,Se,t.UNSIGNED_INT,4*kt),ge.film(se)})}function Qt(i){pt(i),nt(i),$e.draw(i.room,i.time,i.camera,i.zoom,i.lift),Ce.draw(i),i.planes&&Ge(()=>t.blendFunc(t.ONE,t.ONE),()=>ot(i.time,i.camera,i.zoom,i.lift,i.h,i.planes))}function At(i){Te(3,i);const p=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,we.length,t.UNSIGNED_SHORT,2*fe.length),t.disable(t.CULL_FACE)};t.depthMask(!1),p(),t.depthMask(!0),$t(i.x,i.y,i.angle,i.zoom[0],Te(-1,i).dial,!0),t.colorMask(!1,!1,!1,!1),p(),t.colorMask(!0,!0,!0,!0),Ge(wt,()=>xt(i.camera,i.zoom,i.lift,K))}function it(i){Fe.bind(),Te(3,i,10),t.depthMask(!1),Fe.vault(),t.depthMask(!0),ut(-1);const{dial:p}=Te(-1,i);$t(i.x,i.y,i.angle,i.zoom[0],p,!1),Fe.bind(),Fe.draw(),Ge(wt,()=>Fe.signs(p)),t.uniform4f(p,0,0,0,0),ut(-1),Ge(wt,()=>xt(i.camera,i.zoom,i.lift,K))}function ha(i,p){Ae.draw(i,p),p&&P.end({scale:i.zoom,lift:i.lift,eye:i.camera,time:i.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const vt={};function Jt(i,p,k){const b=vt[i.room],M=b.sheen??0;b.draw(i,p,k),jo[i.room]&&Ce.draw(i),p&&P.end({scale:i.zoom,lift:i.lift,eye:i.camera,time:i.time,pools:!1,polish:M,floor:0,deep:k&&M>0,sea:!1,...b.halved?.(i)})}function ma(i,p,k,b){i===6?Qe(p,k,b):i===7?xe(p):i>=0?Qt(p):p.above?it(p):At(p)}function ua(i,p,{w:k,h:b,auto:M,deep:I,time:R}){const F=P.begin(k,b,!M||ve.effects);t.bindFramebuffer(t.FRAMEBUFFER,F),t.viewport(0,0,k,b),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),ma(i,p,F,M),F&&P.end({scale:p.zoom,lift:p.lift,eye:p.camera,time:R,pools:i===7,polish:Zr[i+1]*(i<0?Math.max(0,Math.min(1,p.camera[4]-.6)):1),floor:i===5?_i.level:0,deep:I,sea:i===6&&I})}const le=(i,p,k,b,M,I,R,F,O=0,A=Xe)=>{if(!w.clientWidth||!w.clientHeight)return;const _=b===10,G=_?-1:b,Q=Ve.value==="auto",[oe,Y]=Ze(G,Q,I||F,R),ne=Object.assign(ye(i,p,k,G,M,O,oe,Y,A),{above:_,still:le.still}),{frame:rt,lift:Me,zoom:he}=ne,Ie=G<0?-1:0,Je=!Q||ve.deep;if(le.shot=ne,le.view={x:i,y:p,angle:k,sx:he[0],sy:he[1],time:M,lift:Me,eye:A},G===9)return ha(ne,P.begin(oe,Y,!Q||ve.effects));if(vt[G])return Jt(ne,P.begin(oe,Y,!Q||ve.effects),Je);ut(G),Te(Ie,ne),N(G,st=>{Tt(G),G===7&&pe?.cast(rt,st)},rt,G===7&&!Je?0:M,ne.since),ua(G,ne,{w:oe,h:Y,auto:Q,deep:Je,time:M}),m(G,Ie,rt)};function $t(i,p,k,b,M,I){B(i,p,k,b,I),Ge(wt,()=>re.forEach((R,F)=>{t.uniform4f(M,bt[F].x,bt[F].y,bt[F].z,bt[F].size),t.bindTexture(t.TEXTURE_2D,R),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return le.raise=({upperModel:i,lidCorners:p,plaques:k})=>{if(Fe)return;const b=welded(ii(i)),[M,I]=[t.createBuffer(),t.createBuffer()],R=b.index.length-p;jt(t,...L(10,3));const F=k.map(A=>{const _=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return A.draw(_.getContext("2d"),1024),{...A,texture:$(_)}}),O=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,I),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};O(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(b.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,b.index,t.STATIC_DRAW),Fe={bind:O,draw:()=>t.drawElements(t.TRIANGLES,R,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,p,t.UNSIGNED_INT,4*R),signs(A){for(const{x:_,y:G,z:Q,size:oe,texture:Y}of F)t.uniform4f(A,_,G,Q,oe),t.bindTexture(t.TEXTURE_2D,Y),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},ut(Oe>=0?Oe:-1)},le.printed=Ce,le.furnish=(i,p)=>vt[i]??=p(t),le.hoist=K,le.sky=Re,le.orchard=async()=>{if(pe)return;const i=await(await import("./orchard.js?v=2a989a5517")).orchard();pe??=i(t)},le.rest=()=>{P.release(),me.release(),Ae.release(),w.width=w.height=1},le.choose=i=>{se=i},le.light=()=>ve.light,le.poses=()=>Oe===7?ge.poses:ee.poses(),le.begin=i=>{dt=i},le.waves=Ae,le.tubes=$e,le.feed=(i,p,k)=>{ke=jr(i,p,k,ke)},le}export function stone(){const w=new Uint8Array(262144);let T=1741;const j=()=>(T=T*16807%2147483647)/2147483647,D=[4,8,16,32,64].map(L=>({cells:L,at:Float32Array.from({length:L*L},j)}));function U(L,y,d){const{cells:g,at:x}=D[L],m=(y*g%g+g)%g,h=(d*g%g+g)%g,u=m|0,W=h|0;let X=m-u,E=h-W;X*=X*(3-2*X),E*=E*(3-2*E);const z=W*g,s=(W+1)%g*g,H=(u+1)%g,ie=x[z+u]+(x[z+H]-x[z+u])*X,Ee=x[s+u]+(x[s+H]-x[s+u])*X;return ie+(Ee-ie)*E}for(let L=0;L<256;L++)for(let y=0;y<256;y++){const d=4*(L*256+y),g=y/256,x=L/256,m=g*2*Math.PI,h=x*2*Math.PI,u=Math.sin(4*m+3*h+1.4*Math.sin(3*h-m)+.57*Math.sin(9*m+7*h));w[d]=128+80*u+25*Math.cos(11*h+4*m),w[d+1]=128+76*Math.cos(12*m-9*h+3*u)+44*Math.sin(9*h),w[d+2]=255*(.55*j()+.45*U(4,g,x));const W=g+.17*(U(1,g,x)-.5)+.06*(U(3,g,x)-.5),X=x+.17*(U(1,g+.37,x+.61)-.5)+.06*(U(3,x,g)-.5),E=1-Math.abs(2*(.62*U(0,W,X)+.38*U(2,W,X))-1),z=1-Math.abs(2*U(2,X,W)-1),s=Math.max(0,U(1,g+.13,x+.71)*1.7-.45);w[d+3]=255*Math.min(1,E**22*s+.4*z**30*s)}return w}export const throughGlass=(t,w,T,j)=>yi(t.x,t.y,w,T,j,t.eye);function da(t,w){const T=new Float32Array(t.length+w.length);return T.set(t),T.set(w,t.length),T}export function partOf(t,w){const T=Math.floor(t);return T===6||T===9||T===11&&(w===3||w===7)?2:w===8&&T===36||w===7&&(T>=22&&T<=24||T===29||T===30)?1:0}export function inParts(t,w){const T=[0,1,2].map(D=>{const U=new Float32Array(t.length);let L=0;for(let y=0;y<t.length;y+=12)partOf(t[y+3],w)===D&&(U.set(t.subarray(y,y+12),L),L+=12);return U.subarray(0,L)});let j=0;return{mesh:da(da(T[0],T[1]),T[2]),ends:T.map(D=>j+=D.length/4)}}export function shadeMakers(t,w,[T,j,,D]){const U=[],L=2*D/1536*1e3;for(let y=0;y<t.length;y+=12){if(Math.max(t[y+2],t[y+6],t[y+10])<20)continue;const[d,g,x]=[y,y+4,y+8].map(W=>[t[W]-T*t[W+2],t[W+1]-j*t[W+2]]),m=Math.max(Math.hypot(d[0]-g[0],d[1]-g[1]),Math.hypot(g[0]-x[0],g[1]-x[1]),Math.hypot(x[0]-d[0],x[1]-d[1])),h=Math.abs((g[0]-d[0])*(x[1]-d[1])-(x[0]-d[0])*(g[1]-d[1]))/m;if(m<L||!(h>=L/4))continue;const u=y/4;U.push(w[u],w[u+1],w[u+2])}return new Uint32Array(U)}export function welded(t,w){const T=t.length/4,j=new Uint32Array(t.buffer,t.byteOffset,t.length),D=w?new Uint32Array(w.buffer):new Uint32Array(T);let U=1024;for(;U<T*1.5;)U*=2;const L=new Int32Array(U).fill(-1),y=new Uint32Array(T),d=new Float32Array(t.length),g=new Uint32Array(d.buffer),x=new Uint32Array(T);let m=0;for(let h=0;h<t.length;h+=4){const u=j[h],W=j[h+1],X=j[h+2],E=j[h+3],z=D[h/4];let s=Math.imul(u,73856093)^Math.imul(W,19349663)^Math.imul(X,83492791)^Math.imul(E,2654435761)^Math.imul(z,1597334677);s=Math.imul(s^s>>>15,2246822519);let H=(s^s>>>13)&U-1;for(;;){const ie=L[H];if(ie<0){L[H]=m,d.set(t.subarray(h,h+4),4*m),x[m]=z,y[h/4]=m++;break}if(g[4*ie]===u&&g[4*ie+1]===W&&g[4*ie+2]===X&&g[4*ie+3]===E&&x[ie]===z){y[h/4]=ie;break}H=H+1&U-1}}return{vertices:d.subarray(0,4*m),normals:new Int8Array(x.buffer,0,4*m),index:y}}export function roomChunks(t){const w=[];for(let T=0;T<t.length;T+=1536){const j=Math.min(t.length,T+1536);let D=1/0,U=-1/0,L=1/0,y=-1/0;for(let d=T;d<j;d+=4)D=Math.min(D,t[d]),U=Math.max(U,t[d]),L=Math.min(L,t[d+1]),y=Math.max(y,t[d+1]);w.push({start:T/4,end:j/4,x:(D+U)/2e3,y:(L+y)/2e3,radius:Math.hypot(U-D,y-L)/2e3+.35})}return w}export function visibleRanges(t,w,T,j,D,U){const L=Math.sin(j),y=Math.cos(j),d=Math.hypot(1,D);let g=0,x=0;for(const m of t){const h=m.x-w,u=m.y-T;h*L+u*y+m.radius*d<Math.abs(h*y-u*L)*D&&(g<m.start&&U(g,m.start-g),g=m.end),x=m.end}g<x&&U(g,x-g)}export function frameBudget(){let t=[],w,T,j,D=0,U=0,L=0,y=3840,d=0,g=0,x=null,m=null,h=null,u=!1,W=0;const X=[];function E(B,$,re,ae,N){t=[B,$,re,ae,N],T=Math.min(Math.max($,re)*ae,3840,Math.max($,re)*Math.sqrt(5e6/($*re))),w=Math.min(Math.max(1920,L),T),j=Math.min(w,Math.max($,re),1e3),d=g=U=D=W=0,f.light=!1,x&&(x={...x,limit:w,light:!1}),m=h=null,u=!1,f.resetSamples()}const z=()=>({limit:w,deep:f.deep,effects:f.effects,light:f.light}),s=B=>{w=B.limit,f.deep=B.deep,f.effects=B.effects,f.light=B.light};function H(B,$){const re=$<=.05;if(re&&f.deep)f.deep=!1;else if(re&&f.effects)f.effects=!1;else{f.effects=f.deep=!1,B===6&&(w<=480||!re)&&(f.light=!0);const ae=Math.max(.5,Math.min(.74,Math.sqrt(.018/$)));w=Math.max(Math.min(w,re?j:352),Math.round(w*ae)),L=0}}function ie(B){return!h||B>=h.median*1.15?!1:(W=B,x=m=h=null,!0)}function Ee(B){return!x||g||h||f.effects||B>.05||w>j?!1:(++d>=8&&!u&&ce(B),!0)}function fe(B){return(!m||B<m.median*.88)&&(m={...z(),median:B}),B>=.1||w>m.limit*.742?!1:(s(m),W=B,x=m=null,!0)}function we(B,$){if(!(ie($)||Ee($)))if(d=0,g)w=y=g,g=0;else if(h)y=Math.max(h.limit,x.limit*.8),s(h),x=m=h=null,u=!0;else{if($<W*1.3)return;$<=.05&&w>1920?(w=y=1920,L=0):fe($)||(x??=z(),H(B,$))}}function ce(B){d=0,h={...z(),median:B},s(x)}function Be(B){if(m=null,W=0,++d<8)return;if(d=0,g){L=w,g=0;return}if(h){x=h=null;return}if(x&&!u)return ce(B);if(!f.deep&&w>=1920)return;const $=Math.min(w*1.25,T,y);$>w*1.02&&(g=w,w=Math.round($))}const Z=()=>X.length===12||X.length===4&&Math.min(...X)>.05||X.length===2&&Math.min(...X)>=.15,f={light:!1,effects:!0,deep:!0,resetSamples(){X.length=0},sample(B,$,re,ae,N,me,P){if([B,$,re,ae,N].some((ee,ge)=>ee!==t[ge])&&E(B,$,re,ae,N),!N||!me)return this.resetSamples(),3840;if(P>0&&(X.push(P),U+=P,D=P>=.15?D+1:0),D>=3&&(this.effects||this.deep)&&(x??=z(),this.effects=this.deep=!1),Z()){X.sort((ge,at)=>ge-at);const ee=X[X.length>>1];ee<=.021?Be(ee):(ee<=.05||ee>=.15||U>=.6)&&we(B,ee),this.resetSamples()}return w}};return f}export function bufferSize(t,w,T){let j=Math.max(1,Math.round(t*T)),D=Math.max(1,Math.round(w*T));return j*D>8294400&&(j=Math.max(1,Math.floor(t*T)),D=Math.max(1,Math.floor(w*T))),[j,D]}const Zr=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],Ho={11:async(...t)=>(await import("./starroom.js?v=d6f07955ac")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=fee3c0756b")).mirrorroom(...t),13:async(...t)=>(await import("./lowerroom.js?v=9509d26a90")).lowerroom(...t),[Bo]:async(...t)=>(await import("./forecourt.js?v=263b6ab333")).forecourt(...t)};export async function createWalk(t,w,T,j,D,U,L){const y=document.createElement("canvas");y.setAttribute("role","img"),y.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),y.className="walk-view";const d=await renderer(y,w,D,U),g=new AbortController,x={signal:g.signal};let m,h,u,W,X,E,z=!1,s=-1,H=0,ie=0,Ee=0,fe=0,we=0,ce=0,Be=0,Z=null,f=null,B=Xe,$=null,re,ae=0,N=null,me=null;const P={};let ee=null;function ge(){const e=ee?.told;ee=null,e&&at()}function at(){ue=void 0,z&&s<0&&t.dataset.space==="-1"&&T(ro(),!0)}const V=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),He=t.querySelector(".pause-reef"),ot=t.querySelector(".feed"),Ae=t.querySelector(".begin"),Ce=t.querySelector(".sail"),$e=t.querySelector(".gaze"),xt=t.querySelector(".guest-book"),Re=t.querySelector(".rest");let K=V.matches;const Fe=()=>s>=0&&!K;function ke(){if(!z)return;He.textContent=K?"Play":"Pause",He.setAttribute("aria-label",He.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=P[s]?.buttons;ot.hidden=e?!e.feed:s!==8&&(s!==7&&s!==9||K),Ae.hidden=e?!e.play:s!==9&&(!_e[s]||K),Ce.hidden=e?!e.sail:s!==3&&s!==5&&s!==8,z&&Fe()&&Le()}function dt(e){K=e,ke(),z&&e&&P[s]?.halt?.()}He.onclick=()=>dt(!K),V.addEventListener("change",()=>{dt(V.matches),z&&V.matches&&$n()},x);const se=new Map;function ht(e,a){!z||se.get(e)?.down||(["up","down","a","d"].includes(a)&&ge(),se.set(e,{action:a,down:!0,remaining:.1}),Le())}function mt(e){const a=se.get(e);a&&(a.down=!1,a.remaining<=0&&se.delete(e))}let De=null,gt=0;const Ke=e=>e===0?[..._e[0].said,[ji(So(0,D))*_e[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:_e[e].said;function Oe(){!_e[s]||K||(De={at:H,said:Ke(s)},gt=0,d.begin(H),kt(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),Le())}function kt(){if(!De)return;const e=De.said[gt];e&&H-De.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],gt++),H-De.at>=_e[s].lasts&&(De=null)}function Se(e){const a=P[s]?.buttons[e];return a?.[1](),!!a}Ae.onclick=()=>Se("play")||(s===9?le():Oe()),Ce.onclick=()=>Se("sail")||(s===8?b():s===5?i():$t());const Ne=Wn(t,d.poses),Mt=Nn(t);let Ve=-1;const ve=t.querySelector(".species"),qe=[".collection","strong",".caption"].map(e=>t.querySelector(e));let Ze,ue;function ye(...e){qe.forEach((a,o)=>{a.textContent=e[o]}),ue={x:m,y:h}}let Te=-1,Et;const ut=e=>{let a=0;for(;e>=Xt[a];)e-=Xt[a++];return a};function Tt(e,a,o){const n=d.view,r=e*8,l=a[r]-n.x,c=a[r+1]-n.y,v=l*Math.sin(n.angle)+c*Math.cos(n.angle);if(v<.6)return null;const S=(l*Math.cos(n.angle)-c*Math.sin(n.angle))*n.sx/v,C=(a[r+2]-n.eye)*n.sy/v+n.lift;return Math.abs(S)>1||Math.abs(C)>1||!throughGlass(n,a[r],a[r+1],a[r+2])?null:{z:v,x:o.left+(S+1)/2*o.width,y:o.top+(1-C)/2*o.height,r:Math.max(16,fi[ut(e)]*a[r+3]*n.sx/v*o.width/2)}}function zt(e){if(Ve=e,pe=void 0,d.choose(e),e<0)return;const[a,o,,n]=Yt[Te=ut(e)];ye("Species guide",a,o+" · "+n),K&&te()}function pt(e,a,o=a.width/2,n=a.height/2){const[,,r,l]=yt[e];let c;for(const[v,S,C]of r){const J=throughGlass(d.view,v,S,C)&&xe([v,S,C],l,a),be=J&&Math.hypot(J.x-o,J.y-n);J&&(!c||be<c.gap)&&(c={...J,gap:be,spot:[v,S,C]})}return c}function Ge(e,{spot:a}){zt(-1),Te=Yt.length+e,pe={bones:e,at:()=>a},ye("Species guide",yt[e][0],yt[e][1]+" · "+yt[e][4]),K&&te()}function wt(e){const a=d.poses(),o=y.getBoundingClientRect();let n=-1,r=1/0;for(let l=0;l<a.length/8;l++){const c=Tt(l,a,o);c&&c.z<r&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<c.r&&(r=c.z,n=l)}for(let l=0;l<yt.length;l++){const c=pt(l,o,e.clientX-o.left,e.clientY-o.top);if(c&&c.gap<c.r&&c.z<r)return Ge(l,c),!0}return n>=0&&zt(n),n>=0}const Qe=document.createElement("i");Qe.className="pin",Qe.hidden=!0,t.append(Qe);let pe,nt=new Set;function xe(e,a,o){const n=d.view,r=e[0]-n.x,l=e[1]-n.y,c=r*Math.sin(n.angle)+l*Math.cos(n.angle);if(c<.7||c>13)return null;const v=(r*Math.cos(n.angle)-l*Math.sin(n.angle))*n.sx/c,S=(e[2]-n.eye)*n.sy/c+n.lift;return Math.abs(v)>.96||Math.abs(S)>.92?null:{z:c,x:(v+1)/2*o.width,y:(1-S)/2*o.height,r:Math.max(18,a*n.sx/c*o.width/2)}}function Qt(e){const a=[];ui.forEach(([n,r,l,c,...v],S)=>{const C=xe([n,r,l],c,e);C&&a.push({...C,key:"r"+S,text:v,at:()=>[n,r,l]})});let o=0;return Zt.forEach(([n,r,l,c,v,S=0],C)=>{for(const J=o+l;o<J;o++){const be=o*8,We=()=>{const qa=d.poses();return[qa[be],qa[be+1],qa[be+2]+S]},bo=xe(We(),v,e);bo&&a.push({...bo,key:"v"+C,moving:o,text:[n,r,c],at:We})}}),a.sort((n,r)=>n.z-r.z)}function At(e){pe=e,d.choose(e?.moving??-1);const[a,o,n]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];ye("Garden guide",a,o?o+" · "+n:n),e&&nt.add(e.key),K&&te()}function it(e,a,o,n){const r=d.view,l=1-2*a/o.height-r.lift;if(l>=0)return null;const c=(n-r.eye)*r.sy/l,v=(2*e/o.width-1)*c/r.sx;return{z:c,x:r.x+v*Math.cos(r.angle)+c*Math.sin(r.angle),y:r.y-v*Math.sin(r.angle)+c*Math.cos(r.angle)}}function ha(e,a,o){const n=it(e,a,o,hi.level);if(!n)return null;const{x:r,y:l,z:c}=n;return c<14&&Mo(r,l)<.95&&Math.abs(r)>(Math.abs(l-14.4)<1.8?2.25:1.05)?{x:r,y:l}:null}let vt=-9;function Jt({x:e,y:a}){K||H-vt<1.2||(vt=H,d.feed(e,a,H),At({key:"v0",text:[Zt[0][0],Zt[0][1],Zt[0][3]],at:()=>null}))}ot.onclick=()=>{if(Se("feed"))return;if(s===8)return p();if(s===9)return F();const e={x:m+3.3*Math.sin(u),y:h+3.3*Math.cos(u)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=Mo(e.x,e.y)<.8&&Math.abs(e.x)>2.4;Jt(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(h<8.4||h>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function ma(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,n=e.clientY-a.top,r=Qt(a).filter(v=>v.key!=="v0"&&(v.gap=Math.hypot(v.x-o,v.y-n))<v.r),l=r.find(v=>v.moving!==void 0||v.gap<v.r*.5),c=ha(o,n,a);if(l)At(l);else if(c&&!K)Jt(c);else if(r.length)At(r[0]);else return!1;return!0}function ua(e){const{name:a,said:o}=d.waves.turn(H,e,K);return ye("Wave room",a,o),K?te():za(),o}const le=()=>I([St.x,St.y,St.top+.34],ar,e=>d.waves.wake(e),{name:"Wave room",button:".begin",hours:{names:or.map(({name:e})=>e),now:()=>d.waves.hour,turn:ua}}),$t=()=>I(Ht.screen,Ht.keys,e=>d.tubes.wake(3,e),{name:"Tide hall",button:".sail",lab:"waves"}),i=()=>I(Kt.screen,Kt.keys,e=>d.tubes.wake(5,e),{name:"The lattice",button:".sail",lab:"ants"});function p(){f?.between||k(()=>M(Lo,.17,e=>d.tubes.wake(8,e),{name:"Sorting hall",button:".feed",shell:"mail",papers:b}))}function k(e){if($)return e();const a=Uo(m,h);a?st(a,e):wa(Er,e)}function b(){if(f?.between)return;k(()=>t.dispatchEvent(new CustomEvent("papers",{detail:{show(a,o){d.printed.redraw(8,"review",Kn(Tr[a],o)),z&&s===8&&!W&&te()},away(){z&&s===8&&ke()}}})))}function M(e,a,o,n){const r=s,l=xe(e,a,y.getBoundingClientRect()),c=y.getBoundingClientRect();et(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:n,spot:l&&{x:c.left+l.x,y:c.top+l.y,r:2*l.r},wake(v){if(o(v),!(!z||s!==r)){if(et(),v||(Z=$?.3:0),!K&&!V.matches)return Le();Z!==null&&Pe(Z),Z=null,te()}}}}))}function I(e,a,o,n){const r=()=>M(e,.17,o,n),l=$||f?.between?re:{x:m,y:h};let c=!0;for(let C=0;C<=20;C++)c&&=je(l.x+(a.x-l.x)*C/20,l.y+(a.y-l.y)*C/20);if(!c)return r();const v=Math.atan2(Math.sin(a.face-u),Math.cos(a.face-u)),S=()=>{Pe(.3),r()};he({x:a.x,y:a.y,face:u+v,arrived:S}),V.matches&&S()}function R(e,a,o){const n=it(e,a,o,Vt.level);return!n||n.x<Vt.x[0]||n.x>Vt.x[1]||n.y<Vt.y[0]||n.y>Vt.y[1]||!dr(m,h,n.x,n.y)?!1:(d.waves.touch(n.x,n.y,.05,.22),oe("bell"+No(n.x,n.y)),K&&te(),!0)}function F(){const[e,a]=sr(m,h,u);d.waves.touch(e,a,.05,.22);const o=No(e,a);oe("bell"+o),ye("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function O(e,a,o){const n=d.view,r=(2*e/o.width-1)/n.sx,l=Math.cos(n.angle),c=Math.sin(n.angle);return[c+r*l,l-r*c,(1-2*a/o.height-n.lift)/n.sy]}const A=(e,a,o,n)=>[[e.z,.4],[.6,.3]].some(([r,l])=>_([e.x,e.y,r],l,a,o,n));function _(e,a,o,n,r){const l=xe(e,a,r);return!!l&&Math.hypot(l.x-o,l.y-n)<l.r}function G(e,a,o){const n=d.view,[r,l,c]=O(e,a,o),v=xe([St.x,St.y,St.top+.3],.36,o);return!!v&&Math.hypot(v.x-e,v.y-a)<v.r&&Ga(n.x,n.y,n.x+r*v.z,n.y+l*v.z)||lr(n.x,n.y,r,l,c,n.eye)}function Q(e,a,o){return G(e,a,o)?(le(),!0):R(e,a,o)}const oe=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let Y,ne;function rt(){if(s!==9){Y=ne=void 0;return}const e=d.waves.time,a=hr(e),o=mr(e);if(a-Y===1&&oe("lap"),o-ne===1){const n=ur(o);d.waves.touch(...pr[n],.03,.13),oe("drip"+n)}[Y,ne]=[a,o]}const Me=document.createElement("i");Me.className="footing",Me.hidden=!0;function he(e){if(!f?.aboard){if(ge(),$||f?.between)return Nt(()=>he(e));ie=Ee=fe=we=0;for(const[a,o]of se)o.down||se.delete(a);if(V.matches)return je(e.x,e.y)&&(m=e.x,h=e.y,u=e.face??u,e.face!==void 0&&(Z=null,Pe(0))),te();e.face!==void 0&&(Z=0),f={...e,from:Math.hypot(e.x-m,e.y-h),stuck:0},Le()}}function Ie(e,a){f={...e,between:!0,from:Math.hypot(e.x-m,e.y-h),low:B,stuck:0,arrived:a},V.matches?Je():Le(),pa()}function Je(){if(!f?.between)return;const{x:e,y:a,eye:o,face:n,arrived:r}=f;[m,h,B,u]=[e,a,o,n??u],f=null,pa(),r?.(),te()}function st(e,a){ie=Ee=fe=we=0,f?.between||(re={x:m,y:h}),$=e,Z=e.aim;const o=Math.atan2(Math.sin(e.face-u),Math.cos(e.face-u));if(Ie({...e,face:u+o},a),s===8)return ye("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");ye(P[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function Nt(e){if(!$){f&&(f.arrived=e);return}$=null,Ie({...re,eye:Xe},e),qe.forEach((a,o)=>{a.textContent=Ze[o]}),ue=void 0}const Rt={10:{by:(e,a,o)=>me.benchBy(e,a,o),on:(e,a)=>me.onBench(e,a),way:(...e)=>me.upperWay(...e),tops:[.46]},6:{by:bi,on:xi,tops:[.84,.42]},9:{by:ir,ahead:cr,on:(e,a)=>fr(e,a)&&Ga(m,h,e,a),way:rr,tops:[.45,0]},8:{by:Uo,on:kr,way:gr,tops:[.51]}};function ea(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const Ya=()=>Rt[s]?.by(m,h)??Rt[s]?.ahead?.(m,h);function pa(){t.classList.toggle("seated",!!($||f?.between));const e=!$&&(f?.between||!Ya())?"":$?"Stand up":"Sit down";(Re.hidden?!e:Re.textContent===e)||(e||ea(Re),Re.hidden=!e,e&&(Re.textContent=e))}Re.onclick=()=>{if($)return Nt();const e=!f?.between&&Ya();e?.eye?st(e):e&&wa(e)};function qt(e,a,o){if($||!Rt[s])return!1;const{by:n,on:r,tops:l}=Rt[s],c=l.map(S=>it(e,a,o,ae+S)).find(S=>S&&S.z<16&&r(S.x,S.y));if(!c)return!1;const v=n(m,h);return v&&Math.hypot(v.x-c.x,v.y-c.y)<1.2?(st(v),!0):wa(c)}function wa(e,a){const{by:o,way:n}=Rt[s],r=[];for(let C=0;C<6.28;C+=.2)for(const J of[.7,.95,1.2]){const be={x:e.x+J*Math.sin(C),y:e.y+J*Math.cos(C)};je(be.x,be.y)&&r.push({...be,off:Math.hypot(be.x-m,be.y-h)})}if(!r.length)return!1;const l=r.reduce((C,J)=>J.off<C.off?J:C),c=()=>{const C=o(m,h,2);C&&Math.hypot(C.x-e.x,C.y-e.y)<2&&st(C,a)},v=f?.between?re:{x:m,y:h},S=!V.matches&&n?.(v.x,v.y,l.x,l.y)||[[l.x,l.y]];return lt(S,c),V.matches&&c(),!0}function lt(e,a,o={}){if(V.matches)return he({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const n=r=>{if(V.matches)return lt(e,void 0,o),a?.();const[l,c]=e.shift();he({...e.length?{}:o,led:o.led,x:l,y:c,speed:r,passing:e.length>0,arrived:e.length?n:a})};n(0)}function Xa(e,a,o){if(s<0||s===10||s===13||s===Bo)return!1;const n=d.view,[r,l,c]=O(e,a,o);if(!Ir(s,n.x,n.y,r,l,c,n.eye))return!1;const v=la.at(s);return s!==9||Ga(n.x,n.y,n.x+r*(v-n.y)/l,v)&&!G(e,a,o)}function Ko(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=d.view;if(V.matches)return e();const o=a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),n=Ba(s),r=l=>V.matches?e():he({x:0,y:n.start,face:o,speed:l,arrived:e});if(!n)return he({x:0,y:-5.8,face:o,arrived:e});h>n.mouth?he({x:0,y:-5.8,face:o,passing:!0,arrived:r}):r()}function Vo(e,a,o){const n=(c,v)=>{const S=xe(c,v,o);return S&&Math.hypot(S.x-e,S.y-a)<S.r?S.z:1/0},r=bt.map(c=>({...c,far:n([c.x,c.y,c.z],c.size*.51)}));r.push({far:Math.min(...[.6,1.5,2.4].map(c=>n([q.x,q.y,c],.72))),lift:!0}),xt.hidden||r.push({...tt,far:n([tt.x,tt.y,tt.z],tt.reach),arrived:()=>xt.click()});const l=r.reduce((c,v)=>v.far<c.far?v:c);return l.far<1/0?l:null}function Zo({turn:e,stand:a,arrived:o,lift:n}){if(n)return ta();const r=d.view.angle,l=r+Math.atan2(Math.sin(e-r),Math.cos(e-r));he({x:a*Math.sin(e),y:a*Math.cos(e),face:l,arrived:o}),V.matches&&o?.()}const Ha=1.5,va=t.querySelector(".enter-room"),Ka={},ya=(e,a)=>Ka[e]??=a().finally(()=>{delete Ka[e]});function ba(e){let a;const o=new Promise((n,r)=>{a=setTimeout(()=>r(Error("The rooms by the lift did not come in time")),3e4)});return Promise.race([Qo(e),o]).finally(()=>clearTimeout(a))}const xa=new Set;function Va(){z&&xa.has(s)&&(t.querySelector(".caption").textContent="The night sky did not load. Check the connection, then leave and come back to try again.")}async function Qo(e){Go(e)!==void 0&&await Promise.race([d.sky.prepare(Go(e)).then(()=>{xa.delete(e),z&&s===e&&K&&te()},a=>{g.signal.aborted||(console.warn("The night sky did not load",a),xa.add(e),Va())}),new Promise(a=>setTimeout(a,6e3))]),e>=10&&e<13&&!me&&await ya("gallery",async()=>{const a=await import("./upper.js?v=45048cf867");g.signal.aborted||(d.raise(a),me=a)}),e===7&&await ya("orchard",()=>d.orchard()).catch(a=>{g.signal.aborted||console.warn("The garden's blossom did not load",a)}),Ho[e]&&!P[e]&&await ya(e,async()=>{const a=await Ho[e](d,{time:()=>H,still:()=>K,here:()=>z&&s===e,sing:oe,paint:()=>{K?te():Le()},lookUp(o){K?Pe(o):Z=o},horizon:Wo,space:en,go:Jo,ride:()=>ta(),walking:()=>!!f,leave:()=>t.dispatchEvent(new CustomEvent("leave")),walk:(o,n,r)=>lt(o,n,{face:Ue(r),led:!0}),rename(o,n){({play:Ae,feed:ot,sail:Ce,identify:ve})[o].textContent=n},say(o,n,r){ye(P[e].title,o,n),r&&(qe[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+r})),Ne.shown()||ea(t.querySelector(".compass")))}});g.signal.aborted||(P[e]=a,Rt[e]=a.seats)})}function Jo({x:e,y:a,face:o},n){$||f?.between||N||(ue&&(ue={x:e,y:a}),lt(n(m,h,e,a),void 0,{face:Ue(o),led:!0}))}function en(){Ct(),Ne.reset();const{left:e,top:a,width:o,height:n}=y.getBoundingClientRect(),r=Math.min(720,o-(o>n?184:32)),l=(o-r)/2;let c=12,v=n-12;for(const be of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const We=be.getBoundingClientRect();!We.width||We.right-e<l||We.left-e>l+r||(We.top+We.bottom<2*a+n?c=Math.max(c,We.bottom-a):v=Math.min(v,We.top-a))}const S=Math.max(8,Math.min(30,(v-c)*.1-8)),C=c+S,J=Math.max(120,v-S-C);return{y:C,w:r,h:J,width:o,height:n}}const Ue=e=>u+Math.atan2(Math.sin(e-u),Math.cos(e-u));function Ut(e){ea(va),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),Na()}const Za=e=>queueMicrotask(()=>oe(e)),ga=[.045,-.13];function ka(e){[m,h]=e?er(m,h):ct(m,h+q.r),e&&(h-=q.r),u+=e?-q.turn:q.turn}function ta(e){if(s===13||e)return tn(s===13);if(N||f?.aboard)return;const a=s<0,o=ee={told:!me},n=a?q.stand:8.45,[r,l]=ct(0,n),c=a?q.turn:q.turn+Math.PI;o.told?ye("The lift","On its way","It will be here in a moment."):a&&ue&&at(),ba(10).then(()=>{if(!z||N||ee!==o)return;if(ge(),V.matches)return $?Nt(()=>Bt(a)):Bt(a);const v=()=>{re={x:r,y:l},Ie({x:q.x,y:q.y,eye:Xe,face:Ue(c),aboard:!0},()=>Ja(a))};a?he({x:r,y:l,face:Ue(c),arrived:v}):lt(me.upperWay(m,h,r,l),v,{face:Ue(c)})}).catch(()=>{!z||ee!==o||(ee=null,ye("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function tn(e){if(N||f?.aboard)return;const a=ee={told:!e&&!P[13]},o=2.05,[n,r]=e?[0,o]:ct(0,q.stand),l=e?Math.PI:q.turn;a.told?ye("The lift","On its way","It will be here in a moment."):ue&&at(),ba(e?-1:13).then(()=>{if(!z||N||ee!==a)return;if(ge(),V.matches)return $?Nt(()=>Pt(e)):Pt(e);const[c,v]=e?ga:[q.x,q.y],S=()=>{re={x:n,y:r},Ie({x:c,y:v,eye:Xe,face:Ue(l),aboard:!0},()=>Qa(e))};e?lt(P[13].way(m,h,n,r),S,{face:Ue(l)}):he({x:n,y:r,face:Ue(l),arrived:S})}).catch(()=>{!z||ee!==a||(ee=null,ye("The lift","It is not running","The lower level did not load. Check the connection, then try again."))})}function Qa(e){N={up:e,below:!0,t:0,rate:1,rung:!1},!e&&s!==13&&(ka(!0),Ut(13)),e||([m,h]=ga,ae=q.deep),eo(e,e?"To the hall. Tap to go faster.":"To the lower level. Tap to go faster.")}function Pt(e,a){N=null,d.hoist.splice(0,4,...$o(e,99).hoist),ae=0,e?s===13&&(ka(!1),Ut(-1)):(t.dispatchEvent(new CustomEvent("landed",{detail:13})),s!==13?(ka(!0),Ut(13)):qe.forEach((o,n)=>{o.textContent=Ze[n]})),ue=void 0,!a&&([m,h]=e?ct(0,q.stand-.3):[0,P[13].stop],u=e?q.turn+Math.PI:0,te())}function Ja(e){N={up:e,t:0,rate:1,rung:!1},e&&Ut(10),eo(e,e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster.")}function eo(e,a){ea(va),va.hidden=!0,Za("lift"),ye("The lift",e?"Going up":"Going down",a),Le()}function an(e){N.t+=e*N.rate;const{hoist:a,ground:o,inward:n,done:r}=(N.below?$o:Oa)(N.up,N.t);if(d.hoist.splice(0,a.length,...a),ae=o,!N.turned&&!N.below){const l=Ue(q.turn+(n?Math.PI:0));u+=(l-u)*(1-Math.exp(-e*N.rate/.75))}!N.rung&&N.t>1.1+8.5&&(N.rung=!0,Za("arrive")),r&&on()}function on(){const{up:e}=N;if(N.below){Pt(e,!0),[m,h]=e?[q.x,q.y]:[...ga];const[n,r]=e?ct(0,q.stand-.3):[0,P[13].stop];return Ie({x:n,y:r,eye:Xe,face:u,slow:.6},()=>{})}const[a,o]=ct(0,e?8.2:q.stand-.3);Bt(e,!0),[m,h]=[q.x,q.y],Ie({x:a,y:o,eye:Xe,face:e?Ue(q.turn+Ha):u,slow:.6},()=>{})}const to=()=>N.below?Pt(N.up):Bt(N.up);function Bt(e,a){N=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),d.hoist.splice(0,3,...Oa(e,99).hoist),ae=e?q.up:0,e!==(s===10)?Ut(e?10:-1):qe.forEach((o,n)=>{o.textContent=Ze[n]}),ue=void 0,!a&&([m,h]=ct(0,e?8.2:q.stand-.3),u=e?q.turn+Ha:q.turn+Math.PI,te())}const nn=(e,a,o)=>me.portals.find(({turn:n,r})=>[.7,1.5,2.2].map(c=>xe([r*Math.sin(n),r*Math.cos(n),ae+c],.85,o)).some(c=>c&&Math.hypot(c.x-e,c.y-a)<c.r));function rn({turn:e,stand:a,room:o}){const n=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(V.matches)return n();lt(me.upperWay(m,h,a*Math.sin(e),a*Math.cos(e)),n,{face:Ue(e)})}const sn=(e,a,o)=>[.6,1.5,2.3].some(n=>{const r=xe([q.x,q.y,ae+n],.72,o);return r&&Math.hypot(r.x-e,r.y-a)<r.r});function ln(e,a,o){const n=nn(e,a,o);if(n)rn(n);else if(sn(e,a,o))ta();else if(!qt(e,a,o))return cn(e,a,o);return!0}function cn(e,a,o){const n=it(e,a,o,ae);if(!n||n.z>24)return!0;const r=Math.hypot(n.x,n.y),l=Math.max(7.6,Math.min(9.6,r));return r<6||r>11.5||!je(n.x*l/r,n.y*l/r)||lt(me.upperWay(m,h,n.x*l/r,n.y*l/r),void 0,{marked:!0}),!0}const fn=(e,a,o)=>P[s].tap(e,a,[d.view.x,d.view.y,d.view.eye],O(e,a,o),n=>dn(n,o));function dn(e,a){const o=d.view,n=e[0]-o.x,r=e[1]-o.y,l=n*Math.sin(o.angle)+r*Math.cos(o.angle);if(l<.2)return null;const c=(n*Math.cos(o.angle)-r*Math.sin(o.angle))*o.sx/l,v=(e[2]-o.eye)*o.sy/l+o.lift;return Math.abs(c)>1||Math.abs(v)>1?null:{x:(c+1)/2*a.width,y:(1-v)/2*a.height}}function hn(e,a,o){const n=it(e,a,o,0);if(!(!n||n.z>16))for(let r=1;r>.1;r-=.03){const l={x:m+(n.x-m)*r,y:h+(n.y-h)*r,marked:!0};if(je(l.x,l.y))return he(l)}}const mn={3:(e,a,o,n)=>{const r=A(Ht,a,o,n);return r&&$t(),r},5:(e,a,o,n)=>{const r=A(Kt,a,o,n);return r&&i(),r},6:(e,a,o,n)=>wt(e)||qt(a,o,n),7:e=>ma(e),8:(e,a,o,n)=>{if(_(Lo,.2,a,o,n))return p(),!0;const r=it(a,o,n,.8),l=r&&r.z<16&&Mr(r.x,r.y);return l&&b(),l||qt(a,o,n)},9:(e,a,o,n)=>Q(a,o,n)||qt(a,o,n),10:(e,a,o,n)=>ln(a,o,n)},ao={8:Vn,...Zn,...go,...ti(L)};for(const[e,a]of Object.entries(Jn))ao[e]=[ei[e],a];const oo=()=>ao[s]??P[s]?.labels??[];function un(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,n=e.clientY-a.top;if(N){N.rate=4;return}if(Xa(o,n,a))return Ko();const r=d.view,l=O(o,n,a),c=oo().findIndex(({print:S})=>S&&Xn(S,[r.x,r.y,r.eye],l));if(c>=0){t.dispatchEvent(new CustomEvent("inspect-print",{detail:c}));return}if(P[s]?fn(o,n,a)||qt(o,n,a):mn[s]?.(e,o,n,a))return;if(_e[s]&&!K){const{at:S,reach:C}=_e[s],J=xe(S,C,a);if(J&&Math.hypot(J.x-o,J.y-n)<J.r)return Oe()}const v=s<0&&Vo(o,n,a);v?Zo(v):bn(o,n,a)||hn(o,n,a)}function pn(){const e=Qt(y.getBoundingClientRect());e.length&&e.every(a=>nt.has(a.key))&&(nt=new Set(pe?[pe.key]:[])),At(e.find(a=>!nt.has(a.key))??e[0])}ve.onclick=()=>{if(Se("identify"))return;if(s===7)return pn();const e=d.poses(),a=y.getBoundingClientRect();for(let o=1;o<=Yt.length+yt.length;o++){const n=(Te+o)%(Yt.length+yt.length),r=n-Yt.length,l=r>=0&&pt(r,a);if(l)return Ge(r,l);if(r>=0)continue;const c=Xt.slice(0,n).reduce((C,J)=>C+J,0);let v=-1,S=1/0;for(let C=c;C<c+Xt[n];C++){const J=Tt(C,e,a),be=J&&Math.hypot(J.x-a.left-a.width/2,J.y-a.top-a.height/2);J&&be<S&&(S=be,v=C)}if(v>=0)return zt(v)}zt(-1),Te=-1,ye("Species guide","No animals in view","Turn toward the glass, then press Identify again."),K&&te()};function wn(){if(!ue||f?.led||Math.hypot(m-ue.x,h-ue.y)<3)return;const e=d.poses(),a=y.getBoundingClientRect(),o=()=>{for(let n=0;n<Zt[0][2]*8;n+=8)if(xe([e[n],e[n+1],e[n+2]],.3,a))return!0};if(!(s===6?pe?pt(pe.bones,a):Ve>=0&&Tt(Ve,e,a):pe&&(pe.key==="v0"?o():xe(pe.at(),.3,a)))){if(s<0)return at();qe.forEach((n,r)=>{n.textContent=Ze[r]}),ue=pe=void 0,Ve=-1,d.choose(-1)}}function Ct(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",z&&e.target.tagName!=="SELECT"&&Object.hasOwn(Ia,e.code)),clearTimeout(Et),z&&ja(s)&&(Et=setTimeout(function a(){E||[...se.values()].some(o=>o.down)?Et=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,Ct,{passive:!0,...x});let no=0,io,Ma,Ea,Ta;function za(){clearTimeout(io);const e=performance.now(),a=120-(e-no);if(a>0){io=setTimeout(()=>{z&&za()},a);return}no=e;let o=0;if(s===6){const r=d.poses();for(const l of[0,2])for(let c=ko[l]*8;c<(ko[l]+Xt[l])*8;c+=8)o=Math.max(o,1-(Math.hypot(r[c]-m,r[c+1]-h,r[c+2]-B)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[m,h,u,s,o,s===7?Ci(m,h):"stone",d.waves.hour]}));const n=(r,l,c)=>(r-l>0&&r-l<3&&t.dispatchEvent(new CustomEvent("cue",{detail:c})),r);s===7?(Ma=n(Math.floor(H/Di),Ma,"spout"),Ea=n(Do(H),Ea,"frog"+Pr(Do(H)))):Ma=Ea=void 0,s===1?Ta=_r(H).map(([r,l],c)=>n(l,Ta?.[c],r)):Ta=void 0}function vn(){const e=pe?.at(),a=e&&xe(e,.3,y.getBoundingClientRect());Qe.hidden=!a,a&&(Qe.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=f?.marked&&xe([f.x,f.y,ae],.3,y.getBoundingClientRect());Me.hidden=!o,o&&(Me.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function ro(){let e=-1;const a=Math.hypot(tt.x-m,tt.y-h);return!xt.hidden&&a<1.5&&((tt.x-m)*Math.sin(u)+(tt.y-h)*Math.cos(u))/a>.85&&(e="book"),bt.forEach(({x:o,y:n,r,stand:l},c)=>{const v=Math.hypot(o-m,n-h);v<r-l+.7&&((o-m)*Math.sin(u)+(n-h)*Math.cos(u))/v>.92&&(e=c)}),Ra(q.x,q.y,2.5,.9)&&(e="lift"),e}let Dt=-1,Ot=-1,Ft,Aa;const so=()=>({...d.shot,lift:d.shot.lift+ce-d.shot.look,camera:[m,h,Math.sin(u),Math.cos(u),d.shot.camera[4]]});function yn(){if(!_t(s)||!d.shot||d.shot.room!==s){co(),d.sky.look(-1,0);return}const e=Math.max(0,Math.min(1,(-ce-.12)/.45));if(e<.5&&!(Ft&&Z!==null)){co(),d.sky.look(-1,e);return}const a=Ft&&Math.hypot(ce-Ft[0],u-Ft[1])<.12?Ot:d.sky.nearest(s,so(),0,.12);d.sky.look(a,e),a!==Dt&&(Dt=a,clearTimeout(Aa),Aa=setTimeout(()=>{!z||Dt!==a||!_t(s)||(lo(a),K&&te())},450))}function lo(e){const a=d.sky.figures?.[e];!a||e===Ot||(Ot=e,ye("The night sky",a.name,a.means+(a.star?". Its brightest star is "+a.star+".":".")+" Seen from "+Dr[s].from+"."))}function co(){clearTimeout(Aa),Ft=void 0,Dt=-1,!(Ot<0)&&(Ot=-1,!(qe[0].textContent!=="The night sky"||!Ze)&&(qe.forEach((e,a)=>{e.textContent=Ze[a]}),ue=void 0))}function bn(e,a,o){if(!_t(s)||!d.shot)return!1;const[,,n]=O(e,a,o);if(n<.06)return!1;const r=d.sky.nearest(s,so(),2*e/o.width-1,1-2*a/o.height,.24);if(r<0)return!1;const l=Math.min(ce,-.45);return K?Pe(l):Z=l,Ft=[l,u],Dt=r,lo(r),K?te():Le(),!0}const fo=()=>s===10||s===13;function xn(){const e=s===10;[m,h,u]=e?[q.x,q.y,q.turn]:[0,0,0],e?V.matches?Bt(!0):Ja(!0):V.matches?Pt(!1):Qa(!1)}let ho;const gn=setInterval(()=>{z&&!W&&!document.hidden&&Ua(s)&&ho!==Pa()&&te()},1e3);g.signal.addEventListener("abort",()=>clearInterval(gn),{once:!0});function kn(e){const a=se.size||E||mo();P[13]?.pose(d.hoist[0]+q.deep,d.hoist[3]),s===13&&ae>tr?d(...ct(m,h+q.r),u+q.turn,-1,H,a,e,Fe(),ce,ae-q.deep+B):d(m,h,u,s,H,a,e,Fe(),ce,ae+B)}function Mn(){N||f?.between&&s===10||t.dataset.space!==String(s)||(s===10?T(En()):s===13?T(P[13].before(m,h,u)):s<0&&T(ro()))}function te(e=0,a=$a){if(z&&(cancelAnimationFrame(na),P[s]?.ground&&(ae=P[s].ground(m,h)),P[s]?.moved?.(m,h),!!z)){ho=Ua(s)&&Pa(),d.still=K||V.matches,yn();try{kn(e)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}Ne.draw(s,m,h,u,ja(s)?Math.floor(H*8):0),wn(),vn(),Mt(ue?Te:-1,Ve<0?0:d.poses()[Ve*8+5]),rt(),za(),pa(),Mn()}}function Ra(e,a,o,n){const r=Math.hypot(e-m,a-h);return r<o&&((e-m)*Math.sin(u)+(a-h)*Math.cos(u))/r>n}function En(){if(Ra(q.x,q.y,4.6,.9))return"lift";const e=me.portals.find(({turn:a,r:o})=>Ra(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function je(e,a){return s===7?ri(e,a):s===6?vi(e,a):s===8?xr(e,a):s===9?nr(e,a):s===10?me.upperPath(e,a):P[s]?P[s].path(e,a):s<0?zr(e,a):si(s,e,a)}let aa=0;function Tn(e){const a=t.querySelector(".quality");aa=a.value==="uhd"&&e>1e3?aa+1:0,!(aa<2)&&(aa=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function zn(e){const a=new Map;for(const[o,n]of se){const r=n.down?e:Math.min(e,n.remaining);a.set(n.action,Math.max(r,a.get(n.action)||0)),n.remaining-=e,!n.down&&n.remaining<=0&&se.delete(o)}return a}function An(e,a){if(V.matches||e<=0)return a;const o=1-Math.exp(-e/.075),n=r=>Math.abs(r)<.004?0:r;return ie=n(ie+(a.forward/e-ie)*o),Ee=n(Ee+(a.right/e-Ee)*o),fe=n(fe+(a.turn/e-fe)*o),Be=n(Be+(a.nod/e-Be)*o),!E&&we&&(u+=we*e,we*=Math.exp(-e/.2),Math.abs(we)<.015&&(we=0)),{forward:ie*e,right:Ee*e,turn:fe*e,nod:Be*e}}function Rn(e,{turn:a,nod:o}){u+=a*1.85,Pe(ce+o*1.3),Z!==null&&(Pe(V.matches?Z:ce+(Z-ce)*(1-Math.exp(-e/.24))),Math.abs(Z-ce)<.004&&(Pe(Z),Z=null))}const Fa=()=>P[s]?.pace??1;function Fn(e,{forward:a,right:o}){const n=Math.max(1,Math.ceil(e/.04)),r=2.7*Fa()/n*Math.min(1,e/(Math.hypot(a,o)||1)),l=r*(a*Math.sin(u)+o*Math.cos(u)),c=r*(a*Math.cos(u)-o*Math.sin(u));for(let v=0;v<n;v++)je(m+l,h)&&(m+=l),je(m,h+c)&&(h+=c)}function Sn(e){f?.between&&e.turn&&(f.face=void 0);const a=!f||f.between&&Math.hypot(f.x-m,f.y-h)<.02;$&&a&&(e.forward||e.right)&&Nt()}function In(e){const a=(n,r)=>(e.get(n)||0)-(e.get(r)||0);e.size&&!f?.between&&(f=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(Z=null),Sn(o),(f?.between||$||N)&&(o.forward=o.right=0),N&&(e.size||E)&&(N.turned=!!(o.turn||E)),o}function Sa(e){if(W=0,!z||La||!t.open||document.hidden)return;if(!se.size&&!E&&e-X<12){W=requestAnimationFrame(Sa);return}const a=Math.max(0,(e-X)/1e3),o=Math.min(.15,a);Tn(e-X),X=e;const n=zn(o),r=An(o,In(n));Rn(o,r),f&&_n(f.arriving&&f.speed!==void 0?Math.min(.5,a):o),N&&an(o),Fn(o,r);const l=Fe();l&&(H+=o),kt(),te(o),z&&(n.size||l||mo())&&(W=requestAnimationFrame(Sa))}const mo=()=>!!(f||N||ie||Ee||fe||we||Be||Z!==null);function Pe(e){ce=Math.max(-.95,Math.min(.95,e));const a=Math.abs(ce)>.25;a!==($e.dataset.away==="true")&&($e.dataset.away=a,$e.textContent=a?"Look ahead":"Look up")}$e.onclick=()=>{Z=$e.dataset.away==="true"?0:-.8,Le()};function Ln(e,a){if(a<=1e-6)return 0;const o=[m,h],n=Math.max(1,Math.ceil(e/.1)),r=(f.x-m)/a*e/n,l=(f.y-h)/a*e/n;for(let c=0;c<n;c++){const v=m+r,S=h+l;(f.between||je(v,h))&&(m=v),(f.between||je(m,S))&&(h=S)}return Math.hypot(m-o[0],h-o[1])}function _n(e){const a=Math.hypot(f.x-m,f.y-h);f.face!==void 0&&(u+=(f.face-u)*(1-Math.exp(-e/(f.slow??.28)))),f.between&&(B=f.eye+(f.low-f.eye)*(f.from?Math.min(1,a/f.from):0)),f.speed=Math.min((f.speed??0)+e*(f.between?3:7),f.between?1.3:2.7*Fa()*(f.brisk??1),f.passing?2.7*Fa():.25+a*2.6);const o=Math.min(a,f.speed*e);f.stuck=Ln(o,a)<o*.3?f.stuck+e:0,!(f.face!==void 0&&!f.passing&&Math.abs(f.face-u)>=.004)&&(a<(f.passing?.3:.02)||!f.between&&f.stuck>.25)&&uo()}function uo(){if(f.between)return Je();const{arrived:e,speed:a}=f;f=null,e?.(a)}function $n(){f&&!f.between&&(je(f.x,f.y)&&([m,h]=[f.x,f.y]),u=f.face??u),f&&uo(),N&&to(),te()}function Le(){W||(X=performance.now(),W=requestAnimationFrame(Sa))}function et(){N&&to(),f?.arriving&&([m,h]=[f.x,f.y]),f?.aboard&&Object.assign(f,re),f?.between&&(f.arrived=void 0,Je()),se.clear(),Gt(),E=f=Z=null,ie=Ee=fe=we=Be=0,cancelAnimationFrame(W),W=0,Ct()}const Ia={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function po(e){if(Object.hasOwn(Ia,e.code)){if(e.type==="keyup")return mt(e.code);e.target.tagName==="SELECT"||!z||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),ht(e.code,Ia[e.code]))}}t.addEventListener("keydown",po,x),t.addEventListener("keyup",po,x),window.addEventListener("blur",et,x);let La=!1;function _a(){ke(),z&&!W&&te()}document.addEventListener("visibilitychange",()=>{et(),document.hidden||_a()},x),window.addEventListener("focus",_a,x);const oa=[...t.querySelectorAll("[data-walk]")];function Gt(){const e=new Set([...se.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of oa)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of oa)e.onpointerdown=a=>{a.button!==0||!z||(e.setPointerCapture(a.pointerId),ht(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(se.get(a.pointerId).touch=!0,Gt()))},e.onpointermove=a=>{const o=se.get(a.pointerId);if(!o?.touch||!o.down)return;const n=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),r=oa.includes(n)?n.dataset.walk:null;r!==o.action&&((r==="up"||r==="down")&&ge(),o.action=r,o.remaining=0,Gt())},e.onpointerup=a=>{mt(a.pointerId),Gt()},e.onpointercancel=e.onlostpointercapture=a=>{se.get(a.pointerId)?.down&&se.delete(a.pointerId),Gt()},e.onclick=a=>{a.detail||!z||(ht(e,e.dataset.walk),mt(e))};const wo=e=>e.pointerType==="touch"?10:6;y.onpointerdown=e=>{E||e.button!==0||(y.setPointerCapture(e.pointerId),we=0,Z=null,E={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},y.onpointerup=e=>{const a=Math.abs(e.clientX-E?.from[0]);if(E?.id===e.pointerId){if(!E.turned&&!E.tilted&&a<wo(e))return f?.arriving&&(f=null),un(e);ce&&Math.abs(ce)<.1&&(Z=0),!V.matches&&E.turned&&e.timeStamp-E.stamp<60&&(we=Math.max(-2.6,Math.min(2.6,E.rate)))}},y.onpointermove=e=>{if(!E&&e.pointerType==="mouse"){const n=y.getBoundingClientRect();y.style.cursor=Xa(e.clientX-n.left,e.clientY-n.top,n)?"pointer":""}if(E?.id!==e.pointerId)return;Math.abs(e.clientX-E.from[0])>=wo(e)&&(E.turned=!0),!E.tilted&&Math.abs(e.clientY-E.from[1])>=24&&(E.tilted=!0,E.y=e.clientY),E.tilted&&(Pe(ce-(e.clientY-E.y)*2/y.clientHeight),E.y=e.clientY);const a=(E.x-e.clientX)*3/y.clientWidth,o=Math.max(1,e.timeStamp-E.stamp)/1e3;u+=a,E.turned&&f&&(f.face=void 0),(E.turned||E.tilted)&&f?.arriving&&(f=null),E.rate+=(a/o-E.rate)*Math.min(1,o/.05),E.stamp=e.timeStamp,E.x=e.clientX,Le()},y.onlostpointercapture=e=>{E?.id===e.pointerId&&(E=null,Le())},y.addEventListener("webglcontextlost",()=>$a("lost"),x),t.querySelector(".quality").addEventListener("change",()=>te(),x),y.addEventListener("reprinted",()=>{z&&!W&&te()},x);let na;const vo=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,na=requestAnimationFrame(()=>$a(o))};te(0,a),z&&e&&P[s]?.reshaped()&&te(0,a)});vo.observe(y);function yo(){z=!1,cancelAnimationFrame(na),et(),g.abort(),d.sky.close(),vo.disconnect(),Ne.remove(),Mt.remove(),Qe.remove(),Me.remove(),y.remove();for(const e of[He,ot,Ae,Ce,$e,Re,ve,...oa])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;d.close()}function $a(e){j(e),yo()}y.hidden=!0,t.prepend(y,Me);function Na(){He.hidden=s<0;const e=P[s]?.buttons;ve.hidden=e?!e.identify:s!==6&&s!==7,ve.textContent=e?.identify?.[0]??"Identify",e?ve.removeAttribute("aria-label"):ve.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),pe=ue=void 0,Ze=qe.map(a=>a.textContent),nt.clear(),Te=Ve=-1,d.choose(-1),d.begin(null),De=null,_e[s]&&(Ae.textContent=_e[s].label),s===9&&(Ae.textContent="Use the computer"),e?.play&&(Ae.textContent=e.play[0]),ot.textContent=e?.feed?.[0]??(s===8?"Use the computer":s===9?"Touch the water":"Feed the koi"),Ce.textContent=e?.sail?.[0]??(s===8?"Review desk":"Use the computer"),y.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),ke()}return{dispose:yo,prepare:ba,takeLift:ta,labels:oo,diagram:()=>P[s]?.diagram?.(),goInside:()=>P[s]?.goInside?.(),backUpstairs(){const{turn:e,stand:a}=me.portals.find(o=>o.room===s);et(),$=null,B=Xe,[m,h,u]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],d.hoist.splice(0,3,...Oa(!0,99).hoist),ae=q.up,Pe(0),Ne.reset(),s=10,Na(),te(),z&&!V.matches&&y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),Ct()},hold(e){La!==e&&(La=e,e?(ge(),et()):_a())},enter(e,a,o){N=ee=null,et(),$=null,B=Xe,Ne.reset(),s=o,ae=0,d.hoist.splice(0,4,0,1,0,0),Na();const{turn:n,stand:r}=bt[e];u=n,m=a?r*Math.sin(u):0,h=a?r*Math.cos(u):0;const l=P[s]?.stop??(s===6?wi:-4.4);s>=0&&(m=u=0,h=V.matches?l:Ba(s)?.start??P[s]?.start??-5.8),Pe(0),$e.hidden=!1,z=!0,ke(),y.hidden=!1,P[s]?.enter(K),Va(),fo()&&xn(),te(),z&&!V.matches&&(y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&!fo()&&he({x:0,y:l,arriving:!!Ba(s),brisk:Math.max(1,(l-h)/4.5)})),Ct()},exit(){Mt(-1,0),He.hidden=ve.hidden=ot.hidden=Ae.hidden=Ce.hidden=$e.hidden=Qe.hidden=Me.hidden=!0,clearTimeout(Et),t.classList.remove("observing","by-foot"),z=!1,N=ee=null,cancelAnimationFrame(na),et(),$=null,B=Xe,Re.hidden=!0,t.classList.remove("seated"),y.hidden=!0,d.rest()}}}
