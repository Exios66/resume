import { portraitCard } from "./field-guide.js";
import { returnable, begin, compile, sunlight, waterLight, swell, movement, frames, shadowPass, reefPass, finishPass, netUnit } from "./render-passes.js";
import { compass } from "./compass.js";
import { printPass, hitsPrint } from "./prints.js";
import { mailPrints, lying, mailLabels } from "./mailpieces.js";
import { livingLabels, upstairsLabels } from "./origins.js";
import { panelPrints, panelLabels, introductions, studyLabels } from "./panels.js";
import { hasClock, clockHands } from "./clock.js";
import { interior, skyBox, hallAdditions, meshed, gardenPath, roomPath } from "./rooms.js";
import { shoal, reefSources, species, counts, reach, casters, firsts } from "./reef.js";
import { pond, pondField, overWater, residents } from "./garden.js";
import { bathysphere, dome, lamps, signs, signSize, screenHigh, curtainHigh, arrival, aquariumPath, clearSight, seatBy, onSeat, standing } from "./aquarium.js";
import { hung } from "./bones.js";
import { jellySources } from "./jellies.js";
import { skins, skinSize } from "./skins.js";
import { glassPass, glassSources } from "./glass.js";
import { chandelierPass, chandelierSources, chandelierLight } from "./chandelier.js";
import { creased, surfaces } from "./surfaces.js";
import { made, paletteSource, librarySource } from "./materials.js";
import { tiles as chequers, tilesSource } from "./tiles.js";
import { inThePassage } from "./masonry.js";
import { built, passageOf } from "./threshold.js";
import { sea, caustics, net } from "./water.js";
import { motesPass, motesSources } from "./motes.js";
import { paving, spoutBeat } from "./places.js";
import { acts, begun, glowing, lasts, heads, runsOf, parting } from "./exhibits.js";
import { wavePass } from "./waveroom.js";
import { helm } from "./helm.js";
import { anthill } from "./anthill.js";
import { monitor, onMonitor } from "./mailscreen.js";
import { tubePass, tubeSources, tubeLight } from "./tube.js";
import { lift, gateway, liftPass, liftSources, hoisted, cabLight, galleryLight, liftWell, byLift, fromLift, journey, descent, parting as below } from "./lift.js";
import { pool, desk, keyboard as keys, hours, wavePath, waveSeat, waveWay, waterAhead, ontoDesk, seatAhead, onWaveSeat, overlooks, sees, lapsBy, dripsBy, dripAt, drips, bellAt } from "./poolroom.js";
import { carried, pigeonholes, letters, posted, post, mailroomPath, mailroomWay, chairBy, onChair, onDesk, seat as reviewSeat, gate, wall } from "./mailroom.js";
import { cases } from "./cases.js";
import { bays, isGallery, hallPath, entrance } from "./bays.js";
import { lectern, lecternLamp } from "./lectern.js";
import { lanterns } from "./hallwork.js";
import { vault } from "./ceiling.js";
import { door, pivots, throughDoor } from "./landmarks.js";
import { fleet, heard as timetable, tags, masts, mastHigh, runways, taxiway, gates, terminal, level, movers } from "./airport.js";
import { lightsPass, lightsSources } from "./lights.js";
import { croaks, caller } from "./fauna.js";
import { windows, moonOver, nightOver, firmament, skyPass, openAir, places } from "./firmament.js";
import { gardenLife, gardenSources, visitors, feeding, feedingLasts, pondLight, poolLight } from "./pond.js";
// How far above the middle of the picture the horizon lies while the visitor looks straight ahead.
const upstairsPrints = Object.fromEntries(Object.entries(upstairsLabels).map(([id,[label]]) =>
  [id,{ prints:[label.print], tint:[1,.98,.96] }]));

const horizon = .07;

const vertex = `#version 300 es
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
${movement}
#if hall==8
${carried}
#endif
#if hall<0
${hoisted}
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
    else if (material==1) material = ${made("ivory")}+16*((int(floor(atan(world.x,world.y)*${(3/Math.PI).toFixed(6)}+6.))*3)%10);
#endif
    // What an exhibit has moved is lit by its faces: its smooth normals describe it at rest.
    if (distance(world,point.xyz*.001)<1e-4) soft = smoothed.xyz;
#if hall==1
    // An airliner is stiff: its normals turn with it.
    if (phase==${tags[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${tags[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${tags[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`;
// Each room is drawn in up to three parts (partOf below), and each part's program holds only its own code. The hall
// is one part, and its painted ceiling another.
const fragment = `#version 300 es
#define PLAIN (part<=0)
// Where the museum's own stone is laid (materials.js): the hall, and the rooms with its doorway (threshold.js).
#define STONE (PLAIN && (hall<0${[...built].map(room => " || hall=="+room).join("")}))
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${lamps.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*movers}];
#endif
${sunlight}
${waterLight}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${swell}
${begun}
${glowing}
${pondLight}
#if hall==7 && PLAIN
#endif
#if part==3
${vault}
#endif
#if hall==8
${pigeonholes}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${wall.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${gate.map(v => v.toFixed(2)).join(",")})-p;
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
${sea}
${chandelierLight}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${lamps.map(l => "vec3("+l.map(v => v.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${lamps.map(l => "vec3("+l.map(v => v.toFixed(2)).join()+")").join()});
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
${surfaces}
#if STONE
${librarySource}
#if hall==5
${tilesSource}
#endif
#endif
float cloud(vec3 p) {
  return .53*noise3(p)+.27*noise3(p*2.03+7.1)+.13*noise3(p*4.1+3.7)+.07*noise3(p*8.3+1.9);
}
// The night outside, in the rooms that are open to it (firmament.js).
//firmament
#if hall==7 && SKY
${poolLight}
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
  ${liftWell}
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
    vec2 p=vec2(dot(world.xy,across)+dot(ray.xy,across)*${windows.behind.toFixed(2)},world.z+ray.z*${windows.behind.toFixed(2)}-(${windows.low.toFixed(2)}))/${windows.size.toFixed(2)}+vec2(.5,0.);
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
    const vec3 moon=${moonOver(3)};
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
    float moon=pow(max(0.,dot(reflect(ray,wave),${moonOver(7)})),140.)*lit(vec3(0,0,1));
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
  ${paletteSource}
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
    vec2 arc=vec2(world.y,world.z-${(lift.up+gateway.spring).toFixed(3)});
    if (arc.y>0. && length(arc)<${(gateway.half+.26).toFixed(3)} && abs(world.x)>8.) { drum=atan(arc.y,arc.x)*${(9/Math.PI).toFixed(6)}; tall=length(arc)*${(Math.PI/9).toFixed(6)}; on=1.; }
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
    float wash=1.05*smoothstep(${(wall.low-1.2).toFixed(2)},${(wall.low+wall.rows*wall.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${wall.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${tags[0]})<.002 || abs(phase-${tags[1]})<.002 || abs(phase-${tags[2]})<.002, tarmac=world.z<${(level+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(taxiway.x-taxiway.half-.25).toFixed(2)})*step(q.y,${(terminal.y).toFixed(2)}), way=(1.-smoothstep(${taxiway.half.toFixed(2)}+.25,${taxiway.half.toFixed(2)}+.25+aw,abs(ax-(${taxiway.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(runways.east.half+.3).toFixed(2)},${(runways.east.half+.3).toFixed(2)}+aw,abs(ax-(${runways.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${taxiway.x.toFixed(2)},ax);
    vec2 slab=paving(q,vec2(1.9,1.9));
    float worn=cloud(vec3(q*.55,1.)), wetness=smoothstep(.42,.66,cloud(vec3(q*vec2(.8,.35),7.)));
    vec3 grass=vec3(.018,.044,.034)*(.6+.9*noise(q*vec2(9.,5.))), asphalt=vec3(.050,.056,.074)*(.75+.55*worn), concrete=vec3(.120,.124,.140)*(.82+.26*slab.y)*(1.-.45*slab.x)*(.85+.3*worn);
    base=mix(grass,asphalt,max(way,max(strip,yard)));
    base=mix(base,concrete,apron);
    // Rubber, where the wheels come down.
    if (q.x>0.) base*=1.-.45*strip*smoothstep(${(runways.east.to-14).toFixed(1)},${(runways.east.to-7).toFixed(1)},q.y)*(1.-smoothstep(${(runways.east.to-5).toFixed(1)},${(runways.east.to-1).toFixed(1)},q.y))*(1.-smoothstep(.35,.75,abs(abs(ax-(${runways.east.x.toFixed(2)}))-.45)));
    // Paint: white on the runways, yellow for the way to a gate.
    float r=abs(ax-(${runways.east.x.toFixed(2)})), white=0., yellow=0., top=q.x>0. ? ${runways.east.to.toFixed(2)} : ${runways.west.to.toFixed(2)};
    float within=step(${runways.east.from.toFixed(2)},q.y)*step(q.y,top);
    white=within*(1.-smoothstep(.045,.045+aw,abs(r-2.12)));
    white=max(white,within*(1.-smoothstep(.055,.055+aw,r))*(1.-smoothstep(.30,.30+e.y,abs(fract(q.y/2.4)-.5)*1.)));
    float keys=(1.-smoothstep(.27,.27+aw/.52,abs(fract(r/.52)-.5)))*step(r,1.95)*step(.16,r);
    white=max(white,keys*max(step(top-2.1,q.y)*step(q.y,top-.35),step(${runways.east.from.toFixed(2)}+.35,q.y)*step(q.y,${runways.east.from.toFixed(2)}+2.1)));
    white=max(white,within*(1.-smoothstep(.30,.30+aw,abs(r-1.0)))*(1.-smoothstep(.75,.75+e.y,abs(q.y-top+6.))));
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${taxiway.x.toFixed(2)}))))*step(${taxiway.from.toFixed(2)},q.y)*step(q.y,${taxiway.to.toFixed(2)});
    ${gates.slice(0,4).map(g => `if (q.x*${Math.sign(g.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${g.y.toFixed(2)}))))*step(ax,${taxiway.x.toFixed(2)}));`).join(" ")}
    ${gates.slice(4).map(g => `yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${g.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(g.y+2.6).toFixed(2)}));`).join(" ")}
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
    const float front=hall==6 ? ${door.at(6).toFixed(2)} : ${door.at(0).toFixed(2)};
    vec3 to=vec3(0.,front-.6,1.5)-world, warm=vec3(1.,.62,.30);
    float far=dot(to,to), spread=abs(world.x)/max(.4,world.y-front+2.);
#if STONE
    // The museum's own doorway is dim, so that the eye goes out to the world.
    bool within=hall==6 ? ${inThePassage(6,"world")} : ${inThePassage(0,"world")};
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
  vec3 lamps_=lamplight(world,n)*(${inThePassage(8,"world")} ? .25 : 1.);
  // Brass keeps its reflections and only warms to the lamps; everything else is lit by them.
  rgb=material==0 ? rgb*.80+vec3(.80,.56,.30)*min(lamps_,vec3(1.1))*.20 : mix(rgb,base*lamps_*ease,.62);
  if (material==34 || material==35) {
    // A letter is lit from both sides, so it reads whichever way it lies; its seal has the colour of its kind.
    int k=int(phase*${post.length}.);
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
    vec3 to=vec3(${pivots[0].map(v => v.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${lasts(2)});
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
    if (material==8 && abs(world.x)<.5 && abs(world.y-${gate[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${post.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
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
      float on=acting(hall==0 ? ${lasts(0)} : ${lasts(4)}), at=drawing();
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
      if (since>=0.) head=1.6*acting(${lasts(5)})*wake(phase,since/${(acts[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((curtainHigh[0]+curtainHigh[1])/2-.02).toFixed(3)});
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
      const vec3 middle[${signs.length}]=vec3[${signs.length}](${signs.map(([c]) => "vec3("+c.map(v => v.toFixed(3)).join()+")").join()});
      const vec3 right[${signs.length}]=vec3[${signs.length}](${signs.map(([,u]) => "vec3("+u.map(v => v.toFixed(3)).join()+")").join()});
      const vec3 upward[${signs.length}]=vec3[${signs.length}](${signs.map(([,,v]) => "vec3("+v.map(v => v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${signs.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${signSize[0].toFixed(4)},-dot(from,upward[which])/${signSize[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${bathysphere[0].toFixed(3)},${bathysphere[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${dome.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${lamps.map(l => "vec3("+l.map(v => v.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((screenHigh[0]+screenHigh[1])/2).toFixed(2)})))+.10*noise(q*9.);
    rgb=mix(vec3(.98,.80,.56)*even*.80,vec3(.070,.045,.034),wood);
  }
  // Pale bone faces the sea's light. Seen across the tank it would shine like a lamp, so it dims and greys with the water.
  if (material==18) rgb=mix(rgb,vec3(.50,.54,.52)*dot(rgb,vec3(.3,.5,.2)),.85*smoothstep(.5,6.,wet(vec3(eye.xy,stature),world)));
#if STONE
  // The sea's light hardly reaches into the passage at the door, which the lit doors warm as they do every other.
  if (${inThePassage(6,"world")} && material!=5) {
    vec3 to=vec3(0.,${(door.at(6)-.6).toFixed(2)},1.5)-world;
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
    const float hung[6]=float[6](${lanterns.heights.map(v => v.toFixed(2)).join()});
    float drop=world.z-hung[int(mod(round(az/1.0471976),6.))];
    bool own=d<.065 && abs(drop)<.76;
    if (own) rgb+=base*vec3(1.,.62,.30)*.42*(1.-.5*abs(drop)/.76);
    else rgb+=vec3(1.,.56,.22)*(.18/(.16+d+drop*drop)+.075/(.55+d))*(material==5 ? 0. : 1.);
    // The reading lamp over the guest book lights what lies below its shade.
    vec3 to=vec3(${lecternLamp.map(v => v.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${cabLight}
    ${galleryLight}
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
    const vec2 masts[${masts.length}]=vec2[${masts.length}](${masts.map(m => "vec2("+m.map(v => v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${masts.length};i++) {
      vec3 to=vec3(masts[i],${mastHigh.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(terminal.y-terminal.deep).toFixed(2)}-world.y))*step(abs(world.x),${terminal.half.toFixed(1)})*step(world.y,${terminal.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${runways.east.x.toFixed(2)}))-(${runways.east.half.toFixed(2)})), b=(fract((world.y-(${runways.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(runways.east.to+1).toFixed(1)} : ${(runways.west.to+1).toFixed(1)})*step(${(runways.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${taxiway.x.toFixed(2)}))-(${taxiway.half.toFixed(2)})); b=(fract((world.y-(${(taxiway.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(taxiway.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${level.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${level.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(terminal.y-terminal.deep-.1).toFixed(2)} && world.y<${terminal.y.toFixed(1)} && !side1;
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
  ${tubeLight(helm.tube)}
#elif hall==5
  ${tubeLight(anthill.tube)}
#elif hall==8
  ${tubeLight(monitor.tube)}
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
}`;
// The depth pass draws nothing but depth. While a trace is being drawn it also leaves out the part yet to come,
// in a program of its own: a pass that can drop a pixel costs more, and a room at rest has no need of it.
const outlined = "#version 300 es\nprecision lowp float;\nvoid main() {}";
const drawingOut = room => `#version 300 es
#define hall (${room})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${begun}
void main() { if (undrawn(world,phase,material)) discard; }`;
// The hall's bake (scripts/build/make-hall.cjs) draws through this same renderer.
export async function renderer(canvas, tiles, portrait, signal) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  const giveBack = returnable(gl);
  // The wall paintings and aquarium signs need no geometry. Start them alongside the mesh,
  // but wait to decode until the renderer needs the pixels.
  const names = ["murals.webp","signs.webp"];
  const murals = names.map(() => new Image());
  const release = () => { for (const mural of murals) mural.removeAttribute("src"); };
  // A start that fails or is abandoned at any step (a missing mesh, a museum closed mid-download)
  // gives back what it made, so repeated attempts cannot pile up on the graphics card.
  try {
    signal.throwIfAborted();
    signal.addEventListener("abort", release, { once:true });
    names.forEach((name,i) => { murals[i].src = new URL(name,import.meta.url); });
    const draw = await build(gl, canvas, tiles, portrait, signal, murals);
    signal.throwIfAborted();
    draw.close = giveBack;
    return draw;
  } catch (error) {
    release();
    giveBack();
    throw error;
  } finally {
    signal.removeEventListener("abort", release);
  }
}
async function build(gl, canvas, tiles, portrait, signal, murals) {
  // Programs are compiled at a room's door with its number and part as constants, so a room never
  // carries the skies, water and materials of the other eight.
  const written = (room, part) => [vertex,fragment].map(source => source.replace("\n","\n#define hall ("+room+")\n#define part ("+part+")\n#define OPEN "+Number(openAir(room))+"\n")
    .replace("//firmament",() => part===2 && openAir(room) ? firmament(room) : ""));
  // The hall's and the animals' are begun here, so the driver has the downloads' time to work on them.
  for (const pair of [written(-1,-1),written(-1,3),reefSources,jellySources,gardenSources,glassSources,chandelierSources,motesSources,lightsSources,tubeSources,liftSources]) begin(gl,...pair);
  const bytes = await fetch(new URL("rotunda.bin", import.meta.url), { signal }).then(response => {
    if (!response.ok) throw Error("Missing room geometry");
    return response.arrayBuffer();
    // again: worth another try, unlike a device that cannot draw it.
  }).catch(error => { throw Object.assign(Error("The rooms did not download",{ cause:error }),{ again:true }); });
  const offset = 4 + 8*new DataView(bytes).getUint32(0,true);
  if (offset >= bytes.byteLength || (bytes.byteLength-offset)%6) throw Error("Invalid mesh");
  const programs = new Map(), scene = { program: null };
  function stage(room, part, frame) {
    let set = programs.get(room+"/"+part);
    if (!set) {
      const [vert,frag] = written(room,part);
      const program = compile(gl,vert,frag);
      set = { program };
      for (const name of ["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist","turned","vista","galaxy","vantage","pixel","drifting"]) set[name] = gl.getUniformLocation(program,name);
      gl.useProgram(program);
      for (const [name,unit] of [["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]]) gl.uniform1i(gl.getUniformLocation(program,name),unit);
      gl.uniform4f(gl.getUniformLocation(program,"sunFrame"),...frame);
      if (part===0) {
        const depthOnly = source => {
          const outline = { program:compile(gl,vert,source) };
          for (const name of ["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"]) outline[name] = gl.getUniformLocation(outline.program,name);
          return outline;
        };
        set.outline = depthOnly(outlined);
        if (room===0 || room===4) set.drawing = depthOnly(drawingOut(room));
        gl.useProgram(program);
      }
      programs.set(room+"/"+part,set);
    }
    scene.program = set.program;
    gl.useProgram(set.program);
    return set;
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.045,.06,.13,1);
  const gallery = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
  // The hall's own mesh, and after it the letter chute, the lectern and the lift, which have no inside to hide.
  const hallMesh=new Int16Array(bytes,4,(offset-4)/2), added=hallAdditions(), extra=welded(added);
  // The medallion covers the joints of the four middle tiles. Their sides, nearly edge-on from above, would show through it
  // as hairlines where an edge is smoothed, so the corners beneath it lose their depth.
  for (let i=0;i<hallMesh.length;i+=4) if (hallMesh[i+2]===-105 && Math.hypot(hallMesh[i],hallMesh[i+1])<1000) hallMesh[i+2]=-5;
  const vertices=new Int16Array(hallMesh.length+extra.vertices.length);
  vertices.set(hallMesh); vertices.set(extra.vertices,hallMesh.length);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
  gl.enableVertexAttribArray(0);
  const galleryIndex = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,galleryIndex);
  const hallIndex=new Uint16Array(bytes,offset), indices=new Uint16Array(hallIndex.length+extra.index.length);
  // The ceiling's triangles go last, so a program that knows only the painted vault can draw them.
  const lid=i => [0,1,2].every(k => hallMesh[4*hallIndex[i+k]+2]>8600) && flat(i)>.5;
  const flat=i => {
    const [a,b,c]=[0,1,2].map(k => [...hallMesh.subarray(4*hallIndex[i+k],4*hallIndex[i+k]+3)]), [u,v]=[b,c].map(p => p.map((q,k) => q-a[k]));
    const face=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    return Math.abs(face[2])/(Math.hypot(...face) || 1);
  };
  // Just below them come the lamps in the cove. Upstairs the gallery's floor lies over those.
  const [below,over,cove]=[[],[],[]], high=i => [0,1,2].some(k => hallMesh[4*hallIndex[i+k]+2]>8560);
  for (let i=0;i<hallIndex.length;i+=3) (lid(i) ? over : high(i) ? cove : below).push(...hallIndex.subarray(i,i+3));
  const open=below.length;
  below.push(...cove);
  hallIndex.set(below); hallIndex.set(over,below.length);
  indices.set(hallIndex); indices.set(extra.index.map(i => i+hallMesh.length/4),hallIndex.length);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  // Blender exports adjacent prisms together. Bound each run once, then
  // coalesce visible runs without rebuilding the index buffer on turns.
  const runs=[];
  for (let start=0,end;start<below.length;start=end) {
    let left=Infinity, right=-Infinity, near=Infinity, far=-Infinity;
    end=Math.min(start+384,start<open ? open : below.length);
    for (let i=start;i<end;i++) {
      const j=4*indices[i], x=vertices[j]*.001, y=vertices[j+1]*.001;
      left=Math.min(left,x); right=Math.max(right,x);
      near=Math.min(near,y); far=Math.max(far,y);
    }
    runs.push({start,end,x:(left+right)/2,y:(near+far)/2,r:Math.hypot(right-left,far-near)/2});
  }
  function drawHall(x,y,angle,scaleX,whole) {
    const s=Math.sin(angle), c=Math.cos(angle), margin=Math.hypot(1,scaleX), last=whole ? below.length : open;
    let start=0;
    gl.enable(gl.CULL_FACE);
    for (const run of runs) {
      if (run.start>=last) break;
      const dx=run.x-x, dy=run.y-y;
      if (dx*s+dy*c+run.r*margin >= Math.abs(dx*c-dy*s)*scaleX) continue;
      if (run.start>start) gl.drawElements(gl.TRIANGLES,run.start-start,gl.UNSIGNED_SHORT,2*start);
      start=run.end;
    }
    if (start<last) gl.drawElements(gl.TRIANGLES,last-start,gl.UNSIGNED_SHORT,2*start);
    gl.disable(gl.CULL_FACE);
    gl.drawElements(gl.TRIANGLES,extra.index.length,gl.UNSIGNED_SHORT,2*hallIndex.length);
  }
  function medallion(tile) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    // Premultiplied, so filtering the round edge never pulls in black from outside it.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  }
  const medals = tiles.map(medallion);
  // Closing the museum while the murals load drops the request at once (renderer then releases
  // this half-built context), so a reopened museum never waits behind an abandoned start.
  await new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason);
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    Promise.all(murals.map(mural => mural.decode())).then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,murals[0]);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE15);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,murals[1]);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  // A mipmapped tile replaces repeated multi-octave noise at every fragment.
  const pattern = stone();
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pattern);
  gl.generateMipmap(gl.TEXTURE_2D);
  // The skins of the reef, grown once (skins.js) and shared by the corals and the animals.
  gl.activeTexture(gl.TEXTURE12);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,skinSize,skinSize,0,gl.RGBA,gl.UNSIGNED_BYTE,skins());
  gl.generateMipmap(gl.TEXTURE_2D);
  // The net of light under waves (water.js): a tile that repeats in space and in time.
  gl.activeTexture(gl.TEXTURE0+netUnit);
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,net.size,net.size,net.frames,0,gl.RED,gl.UNSIGNED_BYTE,caustics());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_3D);
  gl.activeTexture(gl.TEXTURE0);
  const shadows=shadowPass(gl,scene);
  const reef=reefPass(gl,scene);
  const finish=finishPass(gl,scene);
  const swim=shoal(gl,scene), life=gardenLife(gl,scene), glaze=glassPass(gl,scene), crystal=chandelierPass(gl,scene), drift=motesPass(gl,scene), glows=lightsPass(gl,scene), waves=wavePass(gl), printed=printPass(gl,scene,{ 8:mailPrints, ...panelPrints, ...upstairsPrints },() => canvas.dispatchEvent(new Event("reprinted"))), tube=tubePass(gl,scene,{ 3:helm.tube, 5:anthill.tube, 8:monitor.tube }), cage=liftPass(gl,scene), sky=skyPass(gl);
  // How the lift stands: its cab's height, and how far its doors are open, below and above. It waits downstairs, open.
  const hoist=[0,1,0,0];
  let upstairs=null;
  let meal, started=null;
  let picked=-1;
  const wing = gl.createBuffer(), wingIndex = gl.createBuffer(), wingNormals = gl.createBuffer(), shadingIndex = gl.createBuffer();
  let shading = null;
  let loaded = -1, count = 0, surface = 0, parts, traced;
  const quality = document.querySelector(".rotunda .quality");
  const budget = frameBudget();
  const maxSide = Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  // The drawing buffer for this frame: as sharp as the screen, the quality chosen and the budget allow.
  function sizeBuffer(room,auto,continuous,elapsed) {
    const cw=canvas.clientWidth, ch=canvas.clientHeight, densityLimit=Math.min(2,devicePixelRatio);
    const cap=budget.sample(room,cw,ch,densityLimit,auto,continuous,elapsed);
    const density=auto ? densityLimit : 3840/Math.max(cw,ch);
    const factor=Math.min(density,cap/Math.max(cw,ch),Math.sqrt(8294400/(cw*ch)),maxSide/Math.max(cw,ch));
    const [w,h]=bufferSize(cw,ch,factor);
    if (w!==canvas.width || h!==canvas.height) {
      canvas.width=w;
      canvas.height=h;
      budget.resetSamples();
    }
    return [w,h];
  }
  // The focal length in pixels, and how a space is framed.
  function lens(room,w,h) {
    if (room<0) return [Math.min(w*1.65,h*1.22),frames.gallery];
    return [Math.min(w*(room===6?1.64:1.24),h*1.16),room===6 ? frames.tank : room===7 ? frames.garden : frames.gallery];
  }
  // Everything one frame is drawn from: where the eye is, the lens, the clock, and what moves in this room.
  // look shifts the lens: below 0 the view rises, above it sinks. Upright lines stay upright either way.
  function compose(x,y,angle,room,time,look,w,h,height) {
    const [f,frame]=lens(room,w,h);
    const lift=Math.max(-.9,Math.min(1.05,horizon+(room===7 ? .27*overWater(x,y) : passes[room]?.raised?.(y) ?? 0)+look));
    // How long the exhibit has been going, or -1 at rest.
    const since=started!==null && time-started<acts[room]?.lasts ? time-started : -1, drawing=room===0 || room===4;
    if (room!==loaded && drawing) traced=runsOf(room,portrait);
    const mail=room===8 && letters(time,since);
    return { x,y,angle,room,time,look,w,h,frame,lift,since,mail,
      hands:hasClock(room) && clockHands(),
      camera:[x,y,Math.sin(angle),Math.cos(angle),height], zoom:[f/w,f/h],
      lead:since>=0 && drawing && heads(room,traced,since), filled:mail && posted(time,since),
      planes:room===1 && fleet(time), fish:room===7 && life.at(time,meal,frame) };
  }
  // Take up a part's program with everything this frame needs.
  function ready(part,shot,place=shot.room) {
    const { time,frame,lift,since,camera,zoom,lead,mail,filled,planes,fish }=shot, at=stage(place,part,frame);
    gl.uniform2f(at.scale,...zoom);
    gl.uniform1f(at.lift,lift);
    gl.uniform4f(at.eye,...camera.slice(0,4));
    gl.uniform1f(at.stature,camera[4]);
    gl.uniform4f(at.dial,0,0,0,0);
    gl.uniform1f(at.clockTime,time);
    if (shot.hands) gl.uniform2f(at.wallClock,...shot.hands);
    gl.uniform1f(at.since,since);
    if (at.vista) sky.bind(at,place,shot);
    if (at.hoist) gl.uniform3f(at.hoist,...hoist.slice(0,3));
    if (lead) gl.uniform3fv(at.heads,lead);
    if (mail) { gl.uniform4fv(at.mail,mail); gl.uniform4fv(at.posted,filled); }
    if (planes) gl.uniform4fv(at.fleet,planes);
    if (fish) {
      const eaten=meal && time-meal.at<feedingLasts;
      gl.uniform4fv(at.koi,fish);
      gl.uniform4f(at.fed,...(eaten ? [meal.x,meal.y,time-meal.at,1] : [0,0,0,0]));
    }
    return at;
  }
  // Meshes a wing, sorts and welds it, and starts its programs. The buffers of the wing are bound.
  function load(room) {
    const kelp=[];
    let mesh=interior(room,portrait,kelp);
    surface=mesh.length/4-mesh.solid;
    if (kelp.length) {
      mesh=joined(mesh,swim.plant(kelp));
      gl.bindBuffer(gl.ARRAY_BUFFER,wing);
    }
    // Corners that several faces share are shaded once.
    const sorted=inParts(mesh.subarray(0,mesh.length-4*surface),room);
    const whole=surface ? joined(sorted.mesh,mesh.subarray(-4*surface)) : sorted.mesh;
    const {vertices,normals,index}=welded(whole,creased(whole));
    gl.bindBuffer(gl.ARRAY_BUFFER,wingNormals);
    gl.bufferData(gl.ARRAY_BUFFER,normals,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,wing);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    shading=null;
    if (room===7) {
      shading=shadeMakers(whole.subarray(0,mesh.length-4*surface),index,frames.garden);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shadingIndex);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,shading,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wingIndex);
    }
    // The koi pond's surface comes last and is drawn apart, over the fish.
    count=mesh.length/4-surface;
    parts=sorted.ends.map((end,k) => {
      const start=k ? sorted.ends[k-1] : 0, run=(start,end) => ({ start, count:end-start, chunks:isGallery(room) ? roomChunks(sorted.mesh.subarray(4*start,4*end),room===7 ? 320 : 128) : null });
      // The garden's first pass leaves out its small things and the floor: rest. They write their own depth when they are painted.
      return room===7 ? { ...run(start,sorted.middles[k]), rest:run(sorted.middles[k],end) } : run(start,end);
    });
    if (!programs.has(room+"/0")) {
      begin(gl,written(room,0)[0],outlined);
      if (room===0 || room===4) begin(gl,written(room,0)[0],drawingOut(room));
      parts.forEach((part,k) => { if (part.count || part.rest?.count || !k) begin(gl,...written(room,k)); });
    }
    loaded=room;
  }
  function bindSpace(room) {
    if (room>=0) {
      gl.bindBuffer(gl.ARRAY_BUFFER,wing);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wingIndex);
      if (room!==loaded) load(room);
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,wingNormals);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1,4,gl.BYTE,true,0,0);
    } else {
      gl.disableVertexAttribArray(1);
      gl.vertexAttrib4f(1,0,0,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,galleryIndex);
      gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
    }
  }
  // What goes into the map of shadows. The garden leaves out what would not show in the map.
  function castSpace(room) {
    if (!shading || room!==loaded) return drawSpace(room);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shadingIndex);
    gl.drawElements(gl.TRIANGLES,shading.length,gl.UNSIGNED_INT,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wingIndex);
  }
  const drawSpace = room => {
    if (room>=0) gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    else gl.drawElements(gl.TRIANGLES,hallIndex.length+added.solid,gl.UNSIGNED_SHORT,0);
  };
  // Depth first, then colour only where a surface is the nearest: leaves and columns stand many deep.
  // Cull only the camera pass. Trees and reef outside the view still cast shadows.
  function visibleRoom(shot) {
    const { x,y,angle,room,time,frame,lift,since,camera,zoom,lead,mail,planes }=shot;
    const set=stage(room,0,frame), outline=lead ? set.drawing : set.outline;
    function submit({start,count,chunks}) {
      if (!chunks) gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,4*start);
      else visibleRanges(chunks,x,y,angle,zoom[0],(first,n)=>gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,4*(start+first)));
    }
    gl.useProgram(outline.program);
    gl.uniform4f(outline.eye,...camera.slice(0,4));
    gl.uniform1f(outline.stature,camera[4]);
    gl.uniform2f(outline.scale,...zoom);
    gl.uniform1f(outline.clockTime,time);
    if (shot.hands) gl.uniform2f(outline.wallClock,...shot.hands);
    gl.uniform1f(outline.lift,lift);
    gl.uniform1f(outline.since,since);
    if (lead) gl.uniform3fv(outline.heads,lead);
    if (mail) gl.uniform4fv(outline.mail,mail);
    if (planes) gl.uniform4fv(outline.fleet,planes);
    gl.colorMask(false,false,false,false);
    parts.forEach(submit);
    gl.colorMask(true,true,true,true);
    gl.depthMask(false);
    gl.depthFunc(gl.LEQUAL);
    parts.forEach((part,k) => {
      if (!part.count && !part.rest?.count) return;
      ready(k,shot);
      submit(part);
      if (!part.rest) return;
      gl.depthMask(true);
      submit(part.rest);
      gl.depthMask(false);
    });
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
  }
  // Draws something clear over what is already there: its colour blends, its depth is not kept.
  function veiled(blend, paint) {
    gl.enable(gl.BLEND);
    blend();
    gl.depthMask(false);
    paint();
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  // Colour is premultiplied; alpha keeps the glow of what stands behind.
  const premultiplied = () => gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
  function drawTank(shot, target, auto) {
    const { x,y,angle,time,w,h,lift,camera,zoom }=shot, light=auto && budget.light;
    const shade=casters(swim.at(time));
    reef(w,h,[x,y,angle,lift,camera[4]].join(","),() => visibleRoom(shot),camera,zoom,lift,time,shade,target);
    swim(time,camera,zoom,lift,picked,shade,light);
    crystal(time,camera,zoom,lift);
    veiled(premultiplied,() => {
      drift(time,camera,zoom,lift,h,light);
      swim.film(time,camera,zoom,lift,picked);
      glaze(time,camera,zoom,lift);
    });
  }
  // What grows on the garden's trees (orchard.js), once it has come.
  let blossom;
  // The stars and constellations, over the sky and behind everything else.
  const starlight=shot => { if (openAir(shot.room)) sky.draw(shot.room,shot,skyBox(shot.room),draw.still); };
  function drawGarden(shot) {
    // The crowns first: what they hide of the garden is then not worked out at all.
    blossom?.draw(shot);
    visibleRoom(shot);
    starlight(shot);
    life.draw(shot.time,shot.camera,shot.zoom,shot.frame,picked,meal,shot.lift);
    ready(2,shot);
    // Blend the colour; keep the glow of what lies below.
    veiled(() => gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE),() => {
      gl.drawElements(gl.TRIANGLES,surface,gl.UNSIGNED_INT,4*count);
      life.film(picked);
    });
  }
  function drawWing(shot) {
    visibleRoom(shot);
    starlight(shot);
    tube.draw(shot.room,shot.time,shot.camera,shot.zoom,shot.lift);
    printed.draw(shot);
    // Light adds to light, and to the glow the finishing pass spreads.
    if (shot.planes) veiled(() => gl.blendFunc(gl.ONE,gl.ONE),() => glows(shot.time,shot.camera,shot.zoom,shot.lift,shot.h,shot.planes));
  }
  function drawHallScene(shot) {
    ready(3,shot);
    // The vault is painted first and keeps no depth, so that the lift's crown can stand against it. Its lid goes into the
    // depth last, for the pass that finishes the picture.
    const vaulted=() => {
      gl.enable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES,over.length,gl.UNSIGNED_SHORT,2*below.length);
      gl.disable(gl.CULL_FACE);
    };
    gl.depthMask(false);
    vaulted();
    gl.depthMask(true);
    drawRotunda(shot.x,shot.y,shot.angle,shot.zoom[0],ready(-1,shot).dial,true);
    gl.colorMask(false,false,false,false);
    vaulted();
    gl.colorMask(true,true,true,true);
    veiled(premultiplied,() => cage(shot.camera,shot.zoom,shot.lift,hoist));
  }
  // Upstairs the same hall lies below, under the gallery's own floor, wall and vault (upper.js).
  function drawUpstairs(shot) {
    upstairs.bind();
    ready(3,shot,10);
    gl.depthMask(false);
    upstairs.vault();
    gl.depthMask(true);
    bindSpace(-1);
    const { dial }=ready(-1,shot);
    drawRotunda(shot.x,shot.y,shot.angle,shot.zoom[0],dial,false);
    upstairs.bind();
    upstairs.draw();
    veiled(premultiplied,() => upstairs.signs(dial));
    gl.uniform4f(dial,0,0,0,0);
    bindSpace(-1);
    veiled(premultiplied,() => cage(shot.camera,shot.zoom,shot.lift,hoist));
  }
  // The wave room is worked out along each line of sight and has no mesh, no shadow map and no depth.
  function drawWaves(shot, target) {
    waves.draw(shot,target);
    if (target) finish.end({scale:shot.zoom,lift:shot.lift,eye:shot.camera,time:shot.time,pools:false,polish:0,floor:0,deep:false,sea:false});
  }
  // A room off the gallery upstairs keeps its own mesh and light. sheen: how much of it the finishing pass mirrors in its floor.
  const passes={};
  function drawChamber(shot, target, deep) {
    const pass=passes[shot.room], sheen=pass.sheen ?? 0;
    pass.draw(shot,target,deep);
    if (upstairsPrints[shot.room]) printed.draw(shot);
    if (target) finish.end({scale:shot.zoom,lift:shot.lift,eye:shot.camera,time:shot.time,pools:false,polish:sheen,floor:0,deep:deep && sheen>0,sea:false,...pass.halved?.(shot)});
  }
  function drawScene(room, shot, target, auto) {
    if (room===6) drawTank(shot,target,auto);
    else if (room===7) drawGarden(shot);
    else if (room>=0) drawWing(shot);
    else if (shot.above) drawUpstairs(shot);
    else drawHallScene(shot);
  }
  // The room itself, and the glow and smooth edges over it: the first things a slow device gives up.
  function finished(room,shot,{w,h,auto,deep,time}) {
    const target=finish.begin(w,h,!auto || budget.effects);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    drawScene(room,shot,target,auto);
    if (target) finish.end({scale:shot.zoom,lift:shot.lift,eye:shot.camera,time,pools:room===7,polish:polish[room+1]*(room<0 ? Math.max(0,Math.min(1,shot.camera[4]-.6)) : 1),floor:room===5 ? chequers.level : 0,deep,sea:room===6 && deep});
  }
  const draw = (x,y,angle,place,time,moving,elapsed,swimming,look=0,height=standing) => {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    // The gallery upstairs is a part of the hall, seen from higher up.
    const above=place===10, room=above ? -1 : place;
    const auto=quality.value==="auto", [w,h]=sizeBuffer(room,auto,moving || swimming,elapsed);
    const shot=Object.assign(compose(x,y,angle,room,time,look,w,h,height),{ above, still:draw.still }), { frame,lift,zoom }=shot, main=room<0 ? -1 : 0, deep=!auto || budget.deep;
    draw.shot=shot;
    draw.view={x,y,angle,sx:zoom[0],sy:zoom[1],time,lift,eye:height};
    if (room===9) return drawWaves(shot,finish.begin(w,h,!auto || budget.effects));
    if (passes[room]) return drawChamber(shot,finish.begin(w,h,!auto || budget.effects),deep);
    bindSpace(room);
    ready(main,shot);
    shadows(room,moment => { castSpace(room); if (room===7) blossom?.cast(frame,moment); },frame,room===7 && !deep ? 0 : time,shot.since);
    finished(room,shot,{w,h,auto,deep,time});
    // Every frame ends in the room's main program.
    stage(room,main,frame);
  };
  function drawRotunda(x,y,angle,scaleX,dial,whole) {
    drawHall(x,y,angle,scaleX,whole);
    veiled(premultiplied,() => medals.forEach((texture,i) => {
      gl.uniform4f(dial,bays[i].x,bays[i].y,bays[i].z,bays[i].size);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }));
    gl.uniform4f(dial,0,0,0,0);
  }
  // Builds the gallery upstairs, once, given its module.
  draw.raise = ({ upperModel, lidCorners, plaques }) => {
    if (upstairs) return;
    const mesh=welded(meshed(upperModel)), [points,index]=[gl.createBuffer(),gl.createBuffer()], solid=mesh.index.length-lidCorners;
    begin(gl,...written(10,3));
    const signs=plaques.map(sign => {
      const sheet=Object.assign(document.createElement("canvas"),{ width:1024, height:1024 });
      sign.draw(sheet.getContext("2d"),1024);
      return { ...sign, texture:medallion(sheet) };
    });
    const bind=() => {
      gl.bindBuffer(gl.ARRAY_BUFFER,points);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
      gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
    };
    bind();
    gl.bufferData(gl.ARRAY_BUFFER,new Int16Array(mesh.vertices),gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.index,gl.STATIC_DRAW);
    upstairs={ bind, draw:() => gl.drawElements(gl.TRIANGLES,solid,gl.UNSIGNED_INT,0), vault:() => gl.drawElements(gl.TRIANGLES,lidCorners,gl.UNSIGNED_INT,4*solid),
      signs(dial) {
        for (const { x,y,z,size,texture } of signs) {
          gl.uniform4f(dial,x,y,z,size);
          gl.bindTexture(gl.TEXTURE_2D,texture);
          gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        }
      } };
    bindSpace(loaded>=0 ? loaded : -1);
  };
  // Builds a room off the gallery, once, given what draws it.
  draw.printed = printed;
  draw.furnish = (place,pass) => passes[place] ??= pass(gl);
  draw.hoist = hoist;
  draw.sky = sky;
  draw.orchard = async () => { if (blossom) return; const made = await (await import("./orchard.js")).orchard(); blossom ??= made(gl); };
  // Out of sight, hold only the meshes, shaders and small textures that make coming back
  // instant; every buffer the size of the screen goes back to the device.
  draw.rest = () => {
    finish.release();
    reef.release();
    waves.release();
    canvas.width=canvas.height=1;
  };
  draw.choose = i => { picked = i; };
  draw.light = () => budget.light;
  draw.poses = () => loaded===7 ? life.poses : swim.poses();
  // Set the room's exhibit going at this moment of its clock; null puts it back at rest.
  draw.begin = at => { started = at; };
  draw.waves = waves;
  draw.tubes = tube;
  draw.feed = (x,y,time) => { meal = feeding(x,y,time,meal); };
  return draw;
}

// Tiling stone: R and G are smooth waves for water and leaves, B a fine speckle and A veins,
// ridges of warped noise that swell, thin out and break as they do in marble.
export function stone() {
  const n=256, pattern=new Uint8Array(n*n*4);
  let seed=1741;
  const random=()=>(seed=seed*16807%2147483647)/2147483647;
  const fields=[4,8,16,32,64].map(cells=>({cells,at:Float32Array.from({length:cells*cells},random)}));
  function value(k,u,v) {
    const {cells,at}=fields[k];
    const x=(u*cells%cells+cells)%cells, y=(v*cells%cells+cells)%cells, i=x|0, j=y|0;
    let s=x-i, t=y-j;
    s*=s*(3-2*s); t*=t*(3-2*t);
    const a=j*cells, b=(j+1)%cells*cells, r=(i+1)%cells;
    const top=at[a+i]+(at[a+r]-at[a+i])*s, low=at[b+i]+(at[b+r]-at[b+i])*s;
    return top+(low-top)*t;
  }
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const i=4*(y*n+x), u=x/n, v=y/n, a=u*2*Math.PI, b=v*2*Math.PI;
    const wave=Math.sin(4*a+3*b+1.4*Math.sin(3*b-a)+.57*Math.sin(9*a+7*b));
    pattern[i]=128+80*wave+25*Math.cos(11*b+4*a);
    pattern[i+1]=128+76*Math.cos(12*a-9*b+3*wave)+44*Math.sin(9*b);
    pattern[i+2]=255*(.55*random()+.45*value(4,u,v));
    const s=u+.17*(value(1,u,v)-.5)+.06*(value(3,u,v)-.5), t=v+.17*(value(1,u+.37,v+.61)-.5)+.06*(value(3,v,u)-.5);
    const main=1-Math.abs(2*(.62*value(0,s,t)+.38*value(2,s,t))-1), side=1-Math.abs(2*value(2,t,s)-1);
    const whole=Math.max(0,value(1,u+.13,v+.71)*1.7-.45);
    pattern[i+3]=255*Math.min(1,main**22*whole+.4*side**30*whole);
  }
  return pattern;
}

// Whether the visitor can see a point of the aquarium past its walls, through a window or along the tunnel.
export const throughGlass = (view,u,w,z) => clearSight(view.x,view.y,u,w,z,view.eye);

function joined(a,b) {
  const both=new Float32Array(a.length+b.length);
  both.set(a);
  both.set(b,a.length);
  return both;
}

// 0 for plain surfaces, 1 for the garden's ground and stone and the mailroom's wall, 2 for sky and water, which light themselves.
export function partOf(material,room) {
  const m=Math.floor(material);
  if (m===6 || m===9 || m===11 && (room===3 || room===7)) return 2;
  return room===8 && m===36 || room===7 && (m>=22 && m<=24 || m===29 || m===30) ? 1 : 0;
}
// Sort a triangle list into its parts, each in its first order. ends[k] is the corner after part k.
export function inParts(mesh,room) {
  const lists=[0,1,2].map(part => {
    const list=new Float32Array(mesh.length);
    let n=0, middle=0;
    const take=wanted => { for (let i=0;i<mesh.length;i+=12) if (partOf(mesh[i+3],room)===part && wanted(i)) { list.set(mesh.subarray(i,i+12),n); n+=12; } };
    // In the garden what hides much comes first in each.
    if (room===7) { take(i => hides(mesh,i)); middle=n; take(i => !hides(mesh,i)); } else take(() => true);
    return { list:list.subarray(0,n), middle };
  });
  let end=0;
  const middles=[], ends=lists.map(({ list, middle }) => { middles.push(end+middle/4); return end+=list.length/4; });
  return { mesh:joined(joined(lists[0].list,lists[1].list),lists[2].list), ends, middles };
}
// Whether the triangle that begins at i hides much of what is behind it, wherever somebody looks from: it stands over the floor and has ten
// square centimetres or more.
export function hides(mesh, i) {
  if (Math.max(mesh[i+2],mesh[i+6],mesh[i+10])<20) return false;
  const u=[4,5,6].map(k => mesh[i+k]-mesh[i+k-4]), v=[8,9,10].map(k => mesh[i+k]-mesh[i+k-8]);
  return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>=2000;
}
// The triangles of a room that are worth a place in its map of shadows, seen from the light through frame (render-passes.js). What lies on
// the floor shades nothing, and a triangle that is smaller than a point of the map, or a sliver of one, falls between them.
export function shadeMakers(mesh, index, [sx,sy,,half]) {
  const out=[], point=2*half/1536*1000;
  for (let i=0;i<mesh.length;i+=12) {
    if (Math.max(mesh[i+2],mesh[i+6],mesh[i+10])<20) continue;
    const [a,b,c]=[i,i+4,i+8].map(k => [mesh[k]-sx*mesh[k+2],mesh[k+1]-sy*mesh[k+2]]);
    const long=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(b[0]-c[0],b[1]-c[1]),Math.hypot(c[0]-a[0],c[1]-a[1]));
    const across=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/long;
    if (long<point || !(across>=point/4)) continue;
    const k=i/4;
    out.push(index[k],index[k+1],index[k+2]);
  }
  return new Uint32Array(out);
}
// Share the corners of a triangle list. index keeps the list's order, so a run of its corners is the
// same run of the index. A corner is four floats: millimetres, then its material.
export function welded(mesh, normals) {
  const corners=mesh.length/4, bits=new Uint32Array(mesh.buffer,mesh.byteOffset,mesh.length);
  // Corners that share a place and a material but not a normal stay apart.
  const facing=normals ? new Uint32Array(normals.buffer) : new Uint32Array(corners);
  let size=1024;
  while (size<corners*1.5) size*=2;
  const slots=new Int32Array(size).fill(-1), index=new Uint32Array(corners), vertices=new Float32Array(mesh.length);
  const same=new Uint32Array(vertices.buffer), kept=new Uint32Array(corners);
  let count=0;
  for (let i=0;i<mesh.length;i+=4) {
    const a=bits[i], b=bits[i+1], c=bits[i+2], d=bits[i+3], e=facing[i/4];
    let h=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791)^Math.imul(d,2654435761)^Math.imul(e,1597334677);
    h=Math.imul(h^h>>>15,2246822519);
    let slot=(h^h>>>13)&size-1;
    for (;;) {
      const k=slots[slot];
      if (k<0) {
        slots[slot]=count;
        vertices.set(mesh.subarray(i,i+4),4*count);
        kept[count]=e;
        index[i/4]=count++;
        break;
      }
      if (same[4*k]===a && same[4*k+1]===b && same[4*k+2]===c && same[4*k+3]===d && kept[k]===e) { index[i/4]=k; break; }
      slot=slot+1&size-1;
    }
  }
  return { vertices:vertices.subarray(0,4*count), normals:new Int8Array(kept.buffer,0,4*count), index };
}

// The procedural mesh emits nearby leaves, branches and corals together.
// Bound complete triangles in metres once on entry, preserving draw order.
export function roomChunks(mesh, size = 128) {
  const chunks=[];
  for (let start=0; start<mesh.length; start+=12*size) {
    const end=Math.min(mesh.length,start+12*size);
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
    for (let i=start;i<end;i+=4) {
      l=Math.min(l,mesh[i]); r=Math.max(r,mesh[i]);
      b=Math.min(b,mesh[i+1]); t=Math.max(t,mesh[i+1]);
    }
    chunks.push({start:start/4,end:end/4,x:(l+r)/2000,y:(b+t)/2000,
      // Leaves lean and falling petals drift up to 0.34 m from where they are meshed.
      radius:Math.hypot(r-l,t-b)/2000+.35});
  }
  return chunks;
}

// Reject only bounds wholly beyond a horizontal clip plane. Adjacent visible
// chunks share one call so a busy view does not issue a draw per plant.
export function visibleRanges(chunks,x,y,angle,scale,submit) {
  const s=Math.sin(angle), c=Math.cos(angle), margin=Math.hypot(1,scale);
  let first=0,end=0;
  for (const chunk of chunks) {
    const dx=chunk.x-x, dy=chunk.y-y;
    if (dx*s+dy*c+chunk.radius*margin < Math.abs(dx*c-dy*s)*scale) {
      if (first<chunk.start) submit(first,chunk.start-first);
      first=chunk.end;
    }
    end=chunk.end;
  }
  if (first<end) submit(first,end-first);
}

// Keep one Auto budget across starts, stops and turns. Reallocating the
// drawing buffer also invalidates the aquarium's cached depth and colour.
export function frameBudget() {
  let last = [], limit, native, plain, stalls = 0, open = 0;
  let proven = 0, ceiling = 3840, steady = 0, trial = 0;
  // What the picture was before anything was given up here, where it stood when giving up last helped, where to go back
  // to if asking for it all again was too much, whether it was, and a pace that no smaller picture changes.
  let lost = null, mark = null, retreat = null, refused = false, paced = 0;
  const times = [];
  // Another room or another size of picture: start again from 1920 pixels, or what this device has proven,
  // and sharpen from there. More than five million would cost the smooth edges.
  function begin(room,w,h,dpr,auto) {
    last = [room,w,h,dpr,auto];
    native=Math.min(Math.max(w,h)*dpr,3840,Math.max(w,h)*Math.sqrt(5e6/(w*h)));
    limit=Math.min(Math.max(1920,proven),native);
    plain=Math.min(limit,Math.max(w,h),1000);
    steady=trial=open=stalls=paced=0;
    budget.light=false;
    if (lost) lost={ ...lost, limit, light:false };
    mark=retreat=null;
    refused=false;
    budget.resetSamples();
  }
  const state = () => ({ limit, deep:budget.deep, effects:budget.effects, light:budget.light });
  const restore = was => { limit=was.limit; budget.deep=was.deep; budget.effects=was.effects; budget.light=was.light; };
  // One thing less, and everything at once where that would not be enough. While frames take .05 s or less, the picture
  // keeps a pixel for each point of a phone's page, or 1000 on a wider one, where a smooth walk is worth a softer
  // picture. Slower than that it goes down to 352, so that a device without a graphics chip still moves.
  function giveUp(room,median) {
    const mild = median<=.05;
    if (mild && budget.deep) budget.deep=false;
    else if (mild && budget.effects) budget.effects=false;
    else {
      budget.effects=budget.deep=false;
      if (room===6 && (limit<=480 || !mild)) budget.light=true;
      const ratio=Math.max(.5,Math.min(.74,Math.sqrt(.018/median)));
      limit=Math.max(Math.min(limit,mild ? plain : 352),Math.round(limit*ratio));
      proven=0;
    }
  }
  // After asking for everything back: whether the picture is no slower for it, and so keeps it.
  function kept(median) {
    if (!retreat || median>=retreat.median*1.15) return false;
    paced=median;
    lost=mark=retreat=null;
    return true;
  }
  // As small as it gets, and even so not quick: the pixels may not be to blame, so after a while ask for them back.
  function smallest(median) {
    if (!lost || trial || retreat || budget.effects || median>.05 || limit>plain) return false;
    if (++steady>=8 && !refused) comeBack(median);
    return true;
  }
  // Whether half the pixels turned out no quicker to draw. Then they are given back, and this pace is let be.
  function fruitless(median) {
    if (!mark || median<mark.median*.88) mark={ ...state(), median };
    if (median>=.1 || limit>mark.limit*.742) return false;
    restore(mark);
    paced=median;
    lost=mark=null;
    return true;
  }
  // Too slow. Not every slow frame is the picture's fault: a phone may hold the page to 30 frames a second, or be busy
  // with something else.
  function relent(room,median) {
    if (kept(median) || smallest(median)) return;
    steady=0;
    if (trial) {
      // The last step up was one too many. Go back, and do not ask again.
      limit=ceiling=trial;
      trial=0;
    }
    else if (retreat) {
      ceiling=Math.max(retreat.limit,lost.limit*.8);
      restore(retreat);
      lost=mark=retreat=null;
      refused=true;
    }
    else if (median<paced*1.3) return;
    else if (median<=.05 && limit>1920) {
      limit=ceiling=1920;
      proven=0;
    }
    else if (!fruitless(median)) {
      lost ??= state();
      giveUp(room,median);
    }
  }
  function comeBack(median) {
    steady=0;
    retreat={ ...state(), median };
    restore(lost);
  }
  // About a second and a half without a slow window earns a sharper picture, up to the screen's own. What a passing stall
  // took away comes back in one step.
  function sharpen(median) {
    mark=null;
    paced=0;
    if (++steady<8) return;
    steady=0;
    if (trial) { proven=limit; trial=0; return; }
    if (retreat) { lost=retreat=null; return; }
    if (lost && !refused) return comeBack(median);
    if (!budget.deep && limit>=1920) return;
    const next=Math.min(limit*1.25,native,ceiling);
    if (next>limit*1.02) { trial=limit; limit=Math.round(next); }
  }
  // React quickly to sustained stalls. Ignore isolated hitches, including
  // the first frame after a shader compile or a resolution change.
  const enough = () => times.length===12 || times.length===4 && Math.min(...times)>.05 || times.length===2 && Math.min(...times)>=.15;
  const budget = {
    light: false,
    // Glow and multisampling. A device that could not keep up with them once keeps them off,
    // rather than stalling again at the door of every room.
    effects: true,
    // Reflections, contact shading and the garden's moving shadows, which are given up before the glow.
    deep: true,
    resetSamples() { times.length = 0; },
    sample(room,w,h,dpr,auto,continuous,dt) {
      if ([room,w,h,dpr,auto].some((v,i) => v!==last[i])) begin(room,w,h,dpr,auto);
      if (!auto || !continuous) {
        this.resetSamples();
        return 3840;
      }
      if (dt>0) {
        times.push(dt);
        open += dt;
        // Short taps never gather a run of samples, so three stalled frames in a row count across them.
        stalls = dt>=.15 ? stalls+1 : 0;
      }
      if (stalls>=3 && (this.effects || this.deep)) {
        lost ??= state();
        this.effects=this.deep=false;
      }
      if (enough()) {
        times.sort((a,b)=>a-b);
        const median=times[times.length>>1];
        // Things are still being set up in the first half second in a room, and that says nothing about the picture.
        // Frames of .15 s and more are not waited for: a device that needs so long has to be helped at once.
        if (median<=.021) sharpen(median);
        else if (median<=.05 || median>=.15 || open>=.6) relent(room,median);
        this.resetSamples();
      }
      return limit;
    }
  };
  return budget;
}

// Drawing-buffer size for a CSS size and scale factor, never above the UHD
// pixel budget: rounding both sides up can exceed it, so round down then.
export function bufferSize(cw,ch,factor) {
  let w=Math.max(1,Math.round(cw*factor)), h=Math.max(1,Math.round(ch*factor));
  if (w*h>8294400) {
    w=Math.max(1,Math.floor(cw*factor));
    h=Math.max(1,Math.floor(ch*factor));
  }
  return [w,h];
}
// How much a floor mirrors when seen at a glancing angle: the rotunda first, then each space in order.
const polish=[.62,.55,.5,.6,.16,.5,.62,.6,.10,.58,0,.62];
// The rooms that open off the gallery upstairs, the lower level, and the court before the museum. Each comes from files of its own, fetched the first time it is gone to,
// and gives a visitor all that the walk needs to know of it: title, stop (where one arrives), buttons, path, seats, enter(),
// tap() and reshaped(), and where they apply start, way, ground(), pace and moved(). Its picture is a pass that it gives to draw.furnish().
const chambers={
  11:async (...given) => (await import("./starroom.js")).starroom(...given),
  12:async (...given) => (await import("./mirrorroom.js")).mirrorroom(...given),
  13:async (...given) => (await import("./lowerroom.js")).lowerroom(...given),
  [entrance]:async (...given) => (await import("./forecourt.js")).forecourt(...given)
};

export async function createWalk(dialog, tiles, update, unavailable, portrait, signal, models) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role","img");
  canvas.setAttribute("aria-label","Walk through the rotunda. Drag to look around.");
  canvas.className = "walk-view";
  const draw = await renderer(canvas,tiles,portrait,signal);
  // Everything this view adds to the page goes with it: a lost GPU context, a failed draw or a
  // long-closed museum retires the view, and the next room builds a fresh one.
  const life = new AbortController(), own = { signal: life.signal };
  let x, y, angle, frame, last, drag, active = false, room = -1, time = 0;
  // Eased motion: forward, sideways and turning speeds as a share of full, and a drag's leftover spin.
  let ahead = 0, aside = 0, turning = 0, spin = 0;
  // How far the view is raised (below 0) or lowered, how fast it is moving there, and where it is easing to.
  let look = 0, nodding = 0, aim = null;
  // Where a tap on the floor or a doorway is taking the visitor, if anywhere.
  let goal = null;
  // How high the visitor's eyes are, the seat they are on, and where they stood before they took it.
  let eyes = standing, seat = null, stood;
  // How high the floor under the visitor is, the trip in the lift they are on, and what the rooms upstairs are made with.
  let ground = 0, trip = null, upper = null;
  const opened = {};
  // The lift that has been called and is not there yet. Whoever goes somewhere else meanwhile no longer waits for it.
  let expected = null;
  function callOff() {
    const told = expected?.told;
    expected = null;
    if (told) reread();
  }
  // In the hall the placard goes back to what the visitor stands before now, which may not be what it was before it spoke.
  function reread() {
    asked = undefined;
    if (active && room<0 && dialog.dataset.space === "-1") update(within(),true);
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const pause = dialog.querySelector(".pause-reef"), feed = dialog.querySelector(".feed"), play = dialog.querySelector(".begin"), sail = dialog.querySelector(".sail");
  const gaze = dialog.querySelector(".gaze");
  // Hidden while the book has nowhere to keep its signatures; then the lectern is only furniture.
  const guests = dialog.querySelector(".guest-book"), rest = dialog.querySelector(".rest");
  let paused = calm.matches;
  // Every room but the hall keeps moving until it is paused.
  const living = () => room>=0 && !paused;
  function syncMotion() {
    // In the guided hall there is nothing to pause, feed or begin.
    if (!active) return;
    pause.textContent = paused ? "Play" : "Pause";
    pause.setAttribute("aria-label",pause.textContent+" "+(room===6 ? "aquarium" : room===7 ? "garden" : "room"));
    // Food falls and fish come only while time runs.
    const own = opened[room]?.buttons;
    feed.hidden = own ? !own.feed : room!==8 && (room!==7 && room!==9 || paused);
    play.hidden = own ? !own.play : room!==9 && (!acts[room] || paused);
    sail.hidden = own ? !own.sail : room!==3 && room!==5 && room!==8;
    if (active && living()) start();
  }
  // Stops the clock or lets it run on. A room finishes at once what the clock's stop would leave half done.
  function halt(on) {
    paused = on;
    syncMotion();
    if (active && on) opened[room]?.halt?.();
  }
  pause.onclick = () => halt(!paused);
  calm.addEventListener("change", () => {
    halt(calm.matches);
    if (active && calm.matches) hurry();
  }, own);
  // Track each physical source independently (W and Up can overlap).
  // Count simulated time so a tap between animation frames still takes a step.
  const inputs = new Map();
  function press(id,action) {
    if (!active || inputs.get(id)?.down) return;
    // Turning on the spot is still waiting for the lift.
    if (["up","down","a","d"].includes(action)) callOff();
    inputs.set(id,{action,down:true,remaining:.1});
    start();
  }
  function release(id) {
    const input=inputs.get(id);
    if (!input) return;
    input.down=false;
    if (input.remaining<=0) inputs.delete(id);
  }
  // Set the room's exhibit going from its first moment. The caption follows what it does.
  let performed = null, told = 0;
  const lines = i => i===0 ? [...acts[0].said, [parting(runsOf(0,portrait))*acts[0].lasts/1.06,
    "Now the gap shows. From here each path takes its own turns."]] : acts[i].said;
  function perform() {
    if (!acts[room] || paused) return;
    performed = { at:time, said:lines(room) };
    told = 0;
    draw.begin(time);
    narrate();
    dialog.dispatchEvent(new CustomEvent("exhibit",{ detail:room }));
    start();
  }
  function narrate() {
    if (!performed) return;
    const next = performed.said[told];
    if (next && time-performed.at >= next[0]) { dialog.querySelector(".caption").textContent = next[1]; told++; }
    if (time-performed.at >= acts[room].lasts) performed = null;
  }
  // A button that a room upstairs has given a use of its own. Says whether it has.
  function ownUse(name) {
    const use = opened[room]?.buttons[name];
    use?.[1]();
    return !!use;
  }
  play.onclick = () => ownUse("play") || (room===9 ? useComputer() : perform());
  sail.onclick = () => ownUse("sail") || (room===8 ? usePapers() : room===5 ? useAnts() : useLab());
  // The species guide. Tap an animal, or step through the species with Identify;
  // the chosen animal keeps a warm rim light as it swims.
  const locator=compass(dialog,draw.poses), card=portraitCard(dialog);
  let selected=-1;
  const identify = dialog.querySelector(".species");
  // The placard: what it says of the room itself, and where the visitor stood when it was last given to something else.
  const placard = [".collection","strong",".caption"].map(part => dialog.querySelector(part));
  let sign, asked;
  function label(...words) {
    placard.forEach((part,i) => { part.textContent = words[i]; });
    asked = { x, y };
  }
  let guide = -1, idle;
  const groupOf = i => { let k = 0; while (i >= counts[k]) i -= counts[k++]; return k; };
  function project(i, poses, rect) {
    const v = draw.view, o = i*8;
    const dx = poses[o]-v.x, dy = poses[o+1]-v.y;
    const z = dx*Math.sin(v.angle)+dy*Math.cos(v.angle);
    if (z < .6) return null;
    const nx = (dx*Math.cos(v.angle)-dy*Math.sin(v.angle))*v.sx/z;
    const ny = (poses[o+2]-v.eye)*v.sy/z+v.lift;
    if (Math.abs(nx) > 1 || Math.abs(ny) > 1 || !throughGlass(v,poses[o],poses[o+1],poses[o+2])) return null;
    return { z, x:rect.left+(nx+1)/2*rect.width, y:rect.top+(1-ny)/2*rect.height,
      r:Math.max(16,reach[groupOf(i)]*poses[o+3]*v.sx/z*rect.width/2) };
  }
  function choose(i) {
    selected=i;
    chosen=undefined;
    draw.choose(i);
    if (i < 0) return;
    const [name, latin, , note] = species[guide = groupOf(i)];
    label("Species guide",name,latin + " · " + note);
    if (paused) paint();
  }
  // The skeletons that hang in the halls follow the animals in the guide. Of the points along one, the nearest to a
  // tap, or to the middle of the view, wears the pin.
  function hanging(k, rect, px = rect.width/2, py = rect.height/2) {
    const [,,points,size] = hung[k];
    let best;
    for (const [u,w,z] of points) {
      const at = throughGlass(draw.view,u,w,z) && sight([u,w,z],size,rect), gap = at && Math.hypot(at.x-px,at.y-py);
      if (at && (!best || gap<best.gap)) best = { ...at, gap, spot:[u,w,z] };
    }
    return best;
  }
  function chooseBones(k, { spot }) {
    choose(-1);
    guide = species.length+k;
    chosen = { bones:k, at:() => spot };
    label("Species guide",hung[k][0],hung[k][1]+" · "+hung[k][4]);
    if (paused) paint();
  }
  function pick(e) {
    const poses = draw.poses(), rect = canvas.getBoundingClientRect();
    // Of the animals under the finger, the nearest one is the one you see.
    let best = -1, depth = Infinity;
    for (let i=0;i<poses.length/8;i++) {
      const at = project(i,poses,rect);
      if (at && at.z < depth && Math.hypot(at.x-e.clientX, at.y-e.clientY) < at.r) { depth = at.z; best = i; }
    }
    for (let k=0;k<hung.length;k++) {
      const at = hanging(k,rect,e.clientX-rect.left,e.clientY-rect.top);
      if (at && at.gap<at.r && at.z<depth) { chooseBones(k,at); return true; }
    }
    if (best >= 0) choose(best);
    return best >= 0;
  }
  // The garden guide names what stands or flies in view, nearest first, and pins the chosen one.
  const pin = document.createElement("i");
  pin.className = "pin";
  pin.hidden = true;
  dialog.append(pin);
  let chosen, named = new Set();
  function sight(at, reach, rect) {
    const v = draw.view, dx = at[0]-v.x, dy = at[1]-v.y;
    const z = dx*Math.sin(v.angle)+dy*Math.cos(v.angle);
    if (z < .7 || z > 13) return null;
    const nx = (dx*Math.cos(v.angle)-dy*Math.sin(v.angle))*v.sx/z, ny = (at[2]-v.eye)*v.sy/z+v.lift;
    if (Math.abs(nx) > .96 || Math.abs(ny) > .92) return null;
    return { z, x:(nx+1)/2*rect.width, y:(1-ny)/2*rect.height, r:Math.max(18,reach*v.sx/z*rect.width/2) };
  }
  // Everything with a name that the visitor can see now, nearest first.
  function around(rect) {
    const found = [];
    residents.forEach(([x,y,z,reach,...text],k) => {
      const seen = sight([x,y,z],reach,rect);
      if (seen) found.push({ ...seen, key:"r"+k, text, at:() => [x,y,z] });
    });
    let i = 0;
    visitors.forEach(([name,latin,n,note,reach,above=0],k) => {
      for (const end=i+n;i<end;i++) {
        const o = i*8, at = () => { const p = draw.poses(); return [p[o],p[o+1],p[o+2]+above]; }, seen = sight(at(),reach,rect);
        if (seen) found.push({ ...seen, key:"v"+k, moving:i, text:[name,latin,note], at });
      }
    });
    return found.sort((a,b) => a.z-b.z);
  }
  function introduce(item) {
    chosen = item;
    draw.choose(item?.moving ?? -1);
    const [name,latin,note] = item?.text ?? ["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];
    label("Garden guide",name,latin ? latin+" · "+note : note);
    if (item) named.add(item.key);
    if (paused) paint();
  }
  // Where a tap meets a level surface, if it does.
  function level(px,py,rect,height) {
    const v = draw.view, down = 1-2*py/rect.height-v.lift;
    if (down >= 0) return null;
    const z = (height-v.eye)*v.sy/down, side = (2*px/rect.width-1)*z/v.sx;
    return { z, x:v.x+side*Math.cos(v.angle)+z*Math.sin(v.angle), y:v.y-side*Math.sin(v.angle)+z*Math.cos(v.angle) };
  }
  // Where a tap meets the pond. Planks hide the water under them.
  function water(px,py,rect) {
    const at = level(px,py,rect,pond.level);
    if (!at) return null;
    const { x, y, z } = at;
    return z<14 && pondField(x,y)<.95 && Math.abs(x)>(Math.abs(y-14.4)<1.8 ? 2.25 : 1.05) ? { x, y } : null;
  }
  let fedAt = -9;
  function scatter({x,y}) {
    if (paused || time-fedAt < 1.2) return;
    fedAt = time;
    draw.feed(x,y,time);
    introduce({ key:"v0", text:[visitors[0][0],visitors[0][1],visitors[0][3]], at:() => null });
  }
  feed.onclick = () => {
    if (ownUse("feed")) return;
    if (room===8) return useMail();
    if (room===9) return reachOut();
    // A handful lands ahead of the visitor, or by the near bank from farther off.
    const ahead = { x:x+3.3*Math.sin(angle), y:y+3.3*Math.cos(angle) };
    const side = Math.abs(ahead.x)>.3 ? Math.sign(ahead.x) : 1;
    const clear = pondField(ahead.x,ahead.y)<.8 && Math.abs(ahead.x)>2.4;
    scatter(clear ? ahead : { x:side*3, y:Math.max(12,Math.min(16.8,ahead.y)) });
    if (y<8.4 || y>20.6) dialog.querySelector(".caption").textContent = "The koi are gathering beside the bridge. Walk out to watch them.";
  };
  function touch(e) {
    const rect = canvas.getBoundingClientRect(), px = e.clientX-rect.left, py = e.clientY-rect.top;
    const near = around(rect).filter(item => item.key!=="v0" && (item.gap = Math.hypot(item.x-px,item.y-py)) < item.r);
    const hit = near.find(item => item.moving!==undefined || item.gap < item.r*.5), pool = water(px,py,rect);
    if (hit) introduce(hit);
    else if (pool && !paused) scatter(pool);
    else if (near.length) introduce(near[0]);
    else return false;
    return true;
  }
  // The wave room's old computer changes the hour: the light, the water and the music go over to it together.
  function turnHour(to) {
    const { name, said } = draw.waves.turn(time,to,paused);
    label("Wave room",name,said);
    if (paused) paint();
    else tell();
    return said;
  }
  // The old computer in the wave room opens Morningstar (terminal.js).
  const useComputer = () => stepUp([desk.x,desk.y,desk.top+.34],keys,on => draw.waves.wake(on),
    { name:"Wave room", button:".begin", hours:{ names:hours.map(({ name }) => name), now:() => draw.waves.hour, turn:turnHour } });
  // The one on the pier opens the same terminal, which runs the Wave Laboratory from there, and the one in the lattice runs
  // Langton's ant (wavelab.js).
  const useLab = () => stepUp(helm.screen,helm.keys,on => draw.tubes.wake(3,on),{ name:"Tide hall", button:".sail", lab:"waves" });
  const useAnts = () => stepUp(anthill.screen,anthill.keys,on => draw.tubes.wake(5,on),{ name:"The lattice", button:".sail", lab:"ants" });
  // The one on the review desk runs the mailroom's own terminal (mailshell.js), and is used from the desk's chair.
  function useMail() {
    if (goal?.between) return;
    atDesk(() => boot(onMonitor,.17,on => draw.tubes.wake(8,on),{ name:"Sorting hall", button:".feed", shell:"mail", papers:usePapers }));
  }
  function atDesk(arrived) {
    if (seat) return arrived();
    const place = chairBy(x,y);
    if (place) sitDown(place,arrived);
    else walkToSeat(reviewSeat,arrived);
  }
  // The review desk of the sorting hall: into its chair from wherever the visitor is, and then its papers, which the
  // museum's page opens (review.js). What it shows and stamps lies on the desk in the room as well.
  function usePapers() {
    if (goal?.between) return;
    const open = () => dialog.dispatchEvent(new CustomEvent("papers",{ detail:{
      show(k,stamp) {
        draw.printed.redraw(8,"review",lying(cases[k],stamp));
        if (active && room===8 && !frame) paint();
      },
      away() { if (active && room===8) syncMotion(); }
    } }));
    atDesk(open);
  }
  // What runs on a computer opens out of its screen, wherever that is on the picture. Afterwards the visitor looks up again.
  function boot(screen, reach, rouse, computer) {
    const home = room, spot = sight(screen,reach,canvas.getBoundingClientRect()), box = canvas.getBoundingClientRect();
    clear();
    dialog.dispatchEvent(new CustomEvent("computer",{ detail:{
      computer,
      spot:spot && { x:box.left+spot.x, y:box.top+spot.y, r:2*spot.r },
      wake(on) {
        rouse(on);
        if (!active || room!==home) return;
        // Whatever was held down while it was on its way is let go.
        clear();
        if (!on) aim = seat ? .30 : 0;
        if (!paused && !calm.matches) return start();
        if (aim !== null) tilt(aim);
        aim = null;
        paint();
      }
    } }));
  }
  // Up to a computer, and into what runs on it, which the museum's page opens. With the pool or a pier in between, it
  // answers from where the visitor is.
  function stepUp(screen, keys, rouse, computer) {
    const use = () => boot(screen,.17,rouse,computer);
    const from = seat || goal?.between ? stood : { x, y };
    let clearWay = true;
    for (let k=0;k<=20;k++) clearWay &&= inside(from.x+(keys.x-from.x)*k/20,from.y+(keys.y-from.y)*k/20);
    if (!clearWay) return use();
    const turned = Math.atan2(Math.sin(keys.face-angle),Math.cos(keys.face-angle)), look = () => { tilt(.30); use(); };
    walkTo({ x:keys.x, y:keys.y, face:angle+turned, arrived:look });
    if (calm.matches) look();
  }
  // A fingertip on the water: a ring sets out from it, and a splash follows.
  function touchWater(px,py,rect) {
    const at = level(px,py,rect,pool.level);
    if (!at || at.x<pool.x[0] || at.x>pool.x[1] || at.y<pool.y[0] || at.y>pool.y[1] || !overlooks(x,y,at.x,at.y)) return false;
    draw.waves.touch(at.x,at.y,.05,.22);
    sing("bell"+bellAt(at.x,at.y));
    if (paused) paint();
    return true;
  }
  // The same for someone with no pointer: the water a little way ahead, or the nearest of it.
  function reachOut() {
    const [u,v] = waterAhead(x,y,angle);
    draw.waves.touch(u,v,.05,.22);
    const bell = bellAt(u,v);
    sing("bell"+bell);
    label("Wave room","A ring on the water","The ripple runs out to the walls and comes back.");
  }
  // Which way a point on the picture lies from the visitor's eyes.
  function toward(px,py,rect) {
    const v = draw.view, side = (2*px/rect.width-1)/v.sx, c = Math.cos(v.angle), s = Math.sin(v.angle);
    return [s+side*c,c-side*s,(1-2*py/rect.height-v.lift)/v.sy];
  }
  // On a simulator's computer, or its stand.
  const onStand = (machine,px,py,rect) => [[machine.z,.40],[.6,.30]].some(([z,reach]) => touches([machine.x,machine.y,z],reach,px,py,rect));
  function touches(place, reach, px, py, rect) {
    const seen = sight(place,reach,rect);
    return !!seen && Math.hypot(seen.x-px,seen.y-py) < seen.r;
  }
  // On the computer, or on the desk under it, which is meant for the same.
  function onMachine(px,py,rect) {
    const v = draw.view, [dx,dy,dz] = toward(px,py,rect), machine = sight([desk.x,desk.y,desk.top+.3],.36,rect);
    // A pier can hide a part of it. What counts is the part that was tapped.
    return !!machine && Math.hypot(machine.x-px,machine.y-py) < machine.r && sees(v.x,v.y,v.x+dx*machine.z,v.y+dy*machine.z) ||
      ontoDesk(v.x,v.y,dx,dy,dz,v.eye);
  }
  function touchRoom(px,py,rect) {
    if (!onMachine(px,py,rect)) return touchWater(px,py,rect);
    useComputer();
    return true;
  }
  const sing = name => dialog.dispatchEvent(new CustomEvent("cue",{ detail:name }));
  // What the water does by itself, heard as it is seen: a swell laps at the steps, and drops fall from the ceiling.
  let lapped, dripped;
  function surface() {
    if (room!==9) { lapped = dripped = undefined; return; }
    const now = draw.waves.time, laps = lapsBy(now), fallen = dripsBy(now);
    if (laps-lapped===1) sing("lap");
    if (fallen-dripped===1) {
      const k = dripAt(fallen);
      draw.waves.touch(...drips[k],.03,.13);
      sing("drip"+k);
    }
    [lapped,dripped] = [laps,fallen];
  }
  // A tap on the floor walks there. The ring marks the spot until the visitor arrives.
  const mark = document.createElement("i");
  mark.className = "footing";
  mark.hidden = true;
  function walkTo(to) {
    // Half way into the lift there is no floor to turn round on. The ride comes first.
    if (goal?.aboard) return;
    callOff();
    // Up from the seat first, then on to where they were going.
    if (seat || goal?.between) return rise(() => walkTo(to));
    ahead = aside = turning = spin = 0;
    // A key let go just before still has a moment to run. It came first, so it does not call this walk off.
    for (const [id,input] of inputs) if (!input.down) inputs.delete(id);
    // Someone who asked for less motion arrives at once; the way there is the motion.
    if (calm.matches) {
      if (inside(to.x,to.y)) {
        x = to.x; y = to.y; angle = to.face ?? angle;
        if (to.face !== undefined) { aim = null; tilt(0); }
      }
      return paint();
    }
    // Walking up to an exhibit, the view comes level to meet it.
    if (to.face !== undefined) aim = 0;
    goal = { ...to, from:Math.hypot(to.x-x,to.y-y), stuck:0 };
    start();
  }
  // Sitting down and getting up go over the seats, where nobody walks, so nothing stops them half way.
  function between(to, arrived) {
    goal = { ...to, between:true, from:Math.hypot(to.x-x,to.y-y), low:eyes, stuck:0, arrived };
    if (calm.matches) settle();
    else start();
    offerSeat();
  }
  function settle() {
    if (!goal?.between) return;
    const { x:u, y:v, eye, face, arrived } = goal;
    [x,y,eyes,angle] = [u,v,eye,face ?? angle];
    goal = null;
    // Said before the next picture is drawn, so the page and the picture agree on whether the visitor sits.
    offerSeat();
    arrived?.();
    paint();
  }
  function sitDown(place, arrived) {
    ahead = aside = turning = spin = 0;
    // Someone still on the way up from a seat goes back to where they stood before it; under them now is no floor.
    if (!goal?.between) stood = { x, y };
    seat = place;
    aim = place.aim;
    const turned = Math.atan2(Math.sin(place.face-angle),Math.cos(place.face-angle));
    between({ ...place, face:angle+turned },arrived);
    if (room===8) return label("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");
    label(opened[room]?.title ?? { 9:"Wave room", 10:"Upstairs" }[room] ?? "Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.");
  }
  function rise(arrived) {
    if (!seat) { if (goal) goal.arrived = arrived; return; }
    seat = null;
    between({ ...stood, eye:standing },arrived);
    placard.forEach((part,i) => { part.textContent = sign[i]; });
    asked = undefined;
  }
  // Where there are seats: the nearest one from here, whether a point is on one, and how high their tops are.
  const seating = { 10:{ by:(u,v,within) => upper.benchBy(u,v,within), on:(u,v) => upper.onBench(u,v), way:(...ends) => upper.upperWay(...ends), tops:[.46] },
    6:{ by:seatBy, on:onSeat, tops:[.84,.42] }, 9:{ by:waveSeat, ahead:seatAhead, on:(u,v) => onWaveSeat(u,v) && sees(x,y,u,v), way:waveWay, tops:[.45,0] },
    8:{ by:chairBy, on:onChair, way:mailroomWay, tops:[.51] } };
  // A button about to go may still have the focus; without one inside the museum the keys would stop working.
  function keepKeys(button) {
    if (document.activeElement===button) dialog.querySelector(".walk").focus({ preventScroll:true });
  }
  const offered = () => seating[room]?.by(x,y) ?? seating[room]?.ahead?.(x,y);
  // The button by the seats: it offers the nearest one, and the way up again.
  function offerSeat() {
    // On the way down or up counts as seated too: there is no floor under the visitor either way.
    dialog.classList.toggle("seated",!!(seat || goal?.between));
    const offer = !seat && (goal?.between || !offered()) ? "" : seat ? "Stand up" : "Sit down";
    if (rest.hidden ? !offer : rest.textContent===offer) return;
    if (!offer) keepKeys(rest);
    rest.hidden = !offer;
    if (offer) rest.textContent = offer;
  }
  rest.onclick = () => {
    if (seat) return rise();
    const place = !goal?.between && offered();
    if (place?.eye) sitDown(place);
    else if (place) walkToSeat(place);
  };
  // A tap on a seat walks over and sits down on it.
  function takeSeat(px,py,rect) {
    // The lower level and the court have nowhere to sit.
    if (seat || !seating[room]) return false;
    const { by, on, tops } = seating[room], spot = tops.map(z => level(px,py,rect,ground+z)).find(at => at && at.z<16 && on(at.x,at.y));
    if (!spot) return false;
    const near = by(x,y);
    if (near && Math.hypot(near.x-spot.x,near.y-spot.y) < 1.2) { sitDown(near); return true; }
    return walkToSeat(spot);
  }
  // Goes to the nearest place to stand beside a seat, on the visitor's own side of it, and sits down there.
  function walkToSeat(spot, arrived) {
    const { by, way } = seating[room];
    const floor = [];
    for (let a=0; a<6.28; a+=.2) for (const r of [.7,.95,1.2]) {
      const to = { x:spot.x+r*Math.sin(a), y:spot.y+r*Math.cos(a) };
      if (inside(to.x,to.y)) floor.push({ ...to, off:Math.hypot(to.x-x,to.y-y) });
    }
    if (!floor.length) return false;
    const to = floor.reduce((a,b) => b.off < a.off ? b : a);
    // Only on the seat that was meant. Something in between may have stopped them beside another.
    const sit = () => { const place = by(x,y,2); if (place && Math.hypot(place.x-spot.x,place.y-spot.y) < 2) sitDown(place,arrived); };
    const from = goal?.between ? stood : { x, y }, stops = !calm.matches && way?.(from.x,from.y,to.x,to.y) || [[to.x,to.y]];
    // Through each turning point in one go, without coming to a stand there.
    walkBy(stops,sit);
    if (calm.matches) sit();
    return true;
  }
  // Along a way of several places, and then on to what waits at its end. last: more about that end, such as which way to face.
  function walkBy(stops, arrived, last = {}) {
    if (calm.matches) return walkTo({ ...last, x:stops.at(-1)[0], y:stops.at(-1)[1] });
    const on = speed => {
      // Somebody who asked for less motion on the way goes to its end at once.
      if (calm.matches) {
        walkBy(stops,undefined,last);
        return arrived?.();
      }
      const [u,v] = stops.shift();
      walkTo({ ...(stops.length ? {} : last), led:last.led, x:u, y:v, speed, passing:stops.length > 0, arrived:stops.length ? on : arrived });
    };
    on(0);
  }
  // Whether a point on the picture lies in the doorway back to the hall.
  function onDoor(px,py,rect) {
    if (room < 0 || room===10 || room===13 || room===entrance) return false;
    const v = draw.view, [dx,dy,dz] = toward(px,py,rect);
    if (!throughDoor(room,v.x,v.y,dx,dy,dz,v.eye)) return false;
    // In the wave room a wall, a pier or the computer can stand in front of the door.
    const at = door.at(room);
    return room !== 9 || sees(v.x,v.y,v.x+dx*(at-v.y)/dy,at) && !onMachine(px,py,rect);
  }
  // Out through the door: walk up to it, and into its passage where there is one, then the page goes back to the hall.
  function depart() {
    const leave = () => dialog.dispatchEvent(new CustomEvent("leave")), v = draw.view;
    if (calm.matches) return leave();
    const face = v.angle+Math.atan2(Math.sin(Math.PI-v.angle),Math.cos(Math.PI-v.angle));
    // Somebody who asks for less motion on the way there has left.
    const passage = passageOf(room), last = speed => calm.matches ? leave() : walkTo({ x:0, y:passage.start, face, speed, arrived:leave });
    if (!passage) return walkTo({ x:0, y:-5.8, face, arrived:leave });
    // To the mouth of the passage first, so that nobody walks into the shafts beside it.
    if (y > passage.mouth) walkTo({ x:0, y:-5.8, face, passing:true, arrived:last });
    else last();
  }
  // What a tap in the rotunda is on, the nearest first: an exhibit, or the guest book on its lectern.
  function exhibitAt(px,py,rect) {
    const on = (at,wide) => { const seen = sight(at,wide,rect); return seen && Math.hypot(seen.x-px,seen.y-py) < seen.r ? seen.z : Infinity; };
    const all = bays.map(bay => ({ ...bay, far:on([bay.x,bay.y,bay.z],bay.size*.51) }));
    // The lift can be tapped anywhere on its cage, up to where the arches begin.
    all.push({ far:Math.min(...[.6,1.5,2.4].map(z => on([lift.x,lift.y,z],.72))), lift:true });
    if (!guests.hidden) all.push({ ...lectern, far:on([lectern.x,lectern.y,lectern.z],lectern.reach), arrived:() => guests.click() });
    const best = all.reduce((a,b) => b.far < a.far ? b : a);
    return best.far < Infinity ? best : null;
  }
  // Walk up to an exhibit and face it, or to the lectern and open the book.
  function approach({ turn:face, stand, arrived, lift:rides }) {
    if (rides) return takeLift();
    const now = draw.view.angle, near = now+Math.atan2(Math.sin(face-now),Math.cos(face-now));
    walkTo({ x:stand*Math.sin(face), y:stand*Math.cos(face), face:near, arrived });
    if (calm.matches) arrived?.();
  }
  // --- The lift, and the rooms upstairs ---
  const landing = 1.5, opener = dialog.querySelector(".enter-room");
  // Everything a trip needs comes down the line the first time: the gallery, and for the planetarium its sky and stories.
  // Two calls share one download. One that never ends is given up after half a minute, so the visitor can go on and try again.
  const coming = {};
  const shared = (what, made) => coming[what] ??= made().finally(() => { delete coming[what]; });
  function prepare(destination) {
    let late;
    const tooLate = new Promise((_,fail) => { late = setTimeout(() => fail(Error("The rooms by the lift did not come in time")),30000); });
    return Promise.race([furnished(destination),tooLate]).finally(() => clearTimeout(late));
  }
  // The rooms whose sky failed the last time it was asked for. A visitor there is told, and how to ask again.
  const starless = new Set();
  function noStars() {
    if (active && starless.has(room)) dialog.querySelector(".caption").textContent = "The night sky did not load. Check the connection, then leave and come back to try again.";
  }
  async function furnished(destination) {
    // The room does not wait long for its sky, and opens without one that will not come.
    if (nightOver(destination)!==undefined) await Promise.race([draw.sky.prepare(nightOver(destination)).then(() => { starless.delete(destination); if (active && room===destination && paused) paint(); },error => {
      if (life.signal.aborted) return;
      console.warn("The night sky did not load",error);
      starless.add(destination);
      noStars();
    }),new Promise(done => setTimeout(done,6000))]);
    if (destination>=10 && destination<13 && !upper) await shared("gallery",async () => {
      const made = await import("./upper.js");
      if (!life.signal.aborted) { draw.raise(made); upper = made; }
    });
    // The garden opens with its trees bare where their blossom will not come, and asks again at the next visit.
    if (destination===7) await shared("orchard",() => draw.orchard()).catch(error => { if (!life.signal.aborted) console.warn("The garden's blossom did not load",error); });
    if (chambers[destination] && !opened[destination]) await shared(destination,async () => {
      const made = await chambers[destination](draw,{ time:() => time, still:() => paused, here:() => active && room===destination, sing, paint:() => { if (paused) paint(); else start(); },
        lookUp(to) { if (paused) tilt(to); else aim = to; }, horizon, space, go, ride:() => takeLift(), walking:() => !!goal, leave:() => dialog.dispatchEvent(new CustomEvent("leave")), walk:(stops,arrived,face) => walkBy(stops,arrived,{ face:nearer(face), led:true }),
        rename(button,words) { ({ play, feed, sail, identify })[button].textContent = words; },
        say(name,note,story) {
          label(opened[destination].title,name,note);
          // The story hangs in the room for the eye. It is said here for whoever listens instead.
          if (!story) return;
          placard[2].append(Object.assign(document.createElement("span"),{ className:"spoken", textContent:" "+story }));
          // On a short screen the map steps aside for it.
          if (!locator.shown()) keepKeys(dialog.querySelector(".compass"));
        } });
      if (!life.signal.aborted) { opened[destination] = made; seating[destination] = made.seats; }
    });
  }
  // Takes a visitor on foot to where they see something well, and turns them to it. What was just said stays with them on the
  // way. Someone on a seat stays there.
  function go({ x:u, y:v, face }, way) {
    if (seat || goal?.between || trip) return;
    if (asked) asked = { x:u, y:v };
    walkBy(way(x,y,u,v),undefined,{ face:nearer(face), led:true });
  }
  // The part of the picture that the buttons and the placard leave free about its middle, in the page's pixels.
  // Controls that have faded are woken first and an enlarged map is folded, so what is hung there is clear of them later too.
  function space() {
    wake();
    locator.reset();
    const { left, top, width, height } = canvas.getBoundingClientRect(), w = Math.min(720,width-(width>height ? 184 : 32)), x = (width-w)/2;
    let from = 12, to = height-12;
    for (const part of dialog.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")) {
      const box = part.getBoundingClientRect();
      if (!box.width || box.right-left < x || box.left-left > x+w) continue;
      if (box.top+box.bottom < 2*top+height) from = Math.max(from,box.bottom-top);
      else to = Math.min(to,box.top-top);
    }
    const gap = Math.max(8,Math.min(30,(to-from)*.1-8)), y = from+gap, h = Math.max(120,to-gap-y);
    return { y, w, h, width, height };
  }
  const nearer = face => angle+Math.atan2(Math.sin(face-angle),Math.cos(face-angle));
  // The page's own part of a change of floor: the placard, the buttons and the sound.
  function nowIn(place) {
    keepKeys(opener);
    room = place;
    dialog.dispatchEvent(new CustomEvent("floor",{ detail:place }));
    furnish();
  }
  // Sounds made on the way belong upstairs, whose air is let in as the page takes the new floor in.
  const chime = name => queueMicrotask(() => sing(name));
  // Where a rider stands in the cab, as the lower level is measured: a step back from its middle, where the seams of the brick
  // all meet and would lie edge on to the eye.
  const rider = [.045,-.13];
  // The lower level is measured from the lift itself, and the hall from its own middle.
  function measured(down) {
    [x,y] = down ? fromLift(x,y) : byLift(x,y+lift.r);
    if (down) y -= lift.r;
    angle += down ? -lift.turn : lift.turn;
  }
  // To the lift from wherever the visitor is on this floor, and into it. down: from the hall to the lower level.
  function takeLift(down) {
    if (room===13 || down) return takeDown(room===13);
    if (trip || goal?.aboard) return;
    const up = room<0, call = expected = { told:!upper }, wait = up ? lift.stand : 8.45, [u,v] = byLift(0,wait), face = up ? lift.turn : lift.turn+Math.PI;
    if (call.told) label("The lift","On its way","It will be here in a moment.");
    else if (up && asked) reread();
    prepare(10).then(() => {
      if (!active || trip || expected!==call) return;
      callOff();
      // Up from the seat first, or they would still be on it when they arrive.
      if (calm.matches) return seat ? rise(() => land(up)) : land(up);
      const boarded = () => { stood = { x:u, y:v }; between({ x:lift.x, y:lift.y, eye:standing, face:nearer(face), aboard:true },() => setOff(up)); };
      if (up) walkTo({ x:u, y:v, face:nearer(face), arrived:boarded });
      else walkBy(upper.upperWay(x,y,u,v),boarded,{ face:nearer(face) });
    }).catch(() => {
      if (!active || expected!==call) return;
      expected = null;
      label("The lift","It is not running","The gallery did not load. Check the connection, then try again.");
    });
  }
  // The same between the hall and the lower level.
  function takeDown(up) {
    if (trip || goal?.aboard) return;
    const call = expected = { told:!up && !opened[13] }, wait = 2.05, [u,v] = up ? [0,wait] : byLift(0,lift.stand), face = up ? Math.PI : lift.turn;
    if (call.told) label("The lift","On its way","It will be here in a moment.");
    else if (asked) reread();
    prepare(up ? -1 : 13).then(() => {
      if (!active || trip || expected!==call) return;
      callOff();
      if (calm.matches) return seat ? rise(() => landBelow(up)) : landBelow(up);
      const [p,q] = up ? rider : [lift.x,lift.y];
      const boarded = () => { stood = { x:u, y:v }; between({ x:p, y:q, eye:standing, face:nearer(face), aboard:true },() => setOffBelow(up)); };
      if (up) walkBy(opened[13].way(x,y,u,v),boarded,{ face:nearer(face) });
      else walkTo({ x:u, y:v, face:nearer(face), arrived:boarded });
    }).catch(() => {
      if (!active || expected!==call) return;
      expected = null;
      label("The lift","It is not running","The lower level did not load. Check the connection, then try again.");
    });
  }
  function setOffBelow(up) {
    trip = { up, below:true, t:0, rate:1, rung:false };
    if (!up && room!==13) { measured(true); nowIn(13); }
    if (!up) { [x,y] = rider; ground = lift.deep; }
    aboard(up,up ? "To the hall. Tap to go faster." : "To the lower level. Tap to go faster.");
  }
  // Where a trip below ends, as land() is for one above.
  function landBelow(up, riding) {
    trip = null;
    draw.hoist.splice(0,4,...descent(up,99).hoist);
    ground = 0;
    if (up) { if (room===13) { measured(false); nowIn(-1); } }
    else {
      dialog.dispatchEvent(new CustomEvent("landed",{ detail:13 }));
      if (room!==13) { measured(true); nowIn(13); }
      else placard.forEach((part,i) => { part.textContent = sign[i]; });
    }
    asked = undefined;
    if (riding) return;
    [x,y] = up ? byLift(0,lift.stand-.3) : [0,opened[13].stop];
    angle = up ? lift.turn+Math.PI : 0;
    paint();
  }
  // The doors shut and the cab sets off.
  function setOff(up) {
    trip = { up, t:0, rate:1, rung:false };
    if (up) nowIn(10);
    aboard(up,up ? "To minds and machines. Tap to go faster." : "To the hall. Tap to go faster.");
  }
  function aboard(up, where) {
    // There is nothing to open on the way.
    keepKeys(opener);
    opener.hidden = true;
    chime("lift");
    label("The lift",up ? "Going up" : "Going down",where);
    start();
  }
  function travel(dt) {
    trip.t += dt*trip.rate;
    const { hoist, ground:high, inward, done } = (trip.below ? descent : journey)(trip.up,trip.t);
    draw.hoist.splice(0,hoist.length,...hoist);
    ground = high;
    // Between the hall and the lower level both doors are the way one already looks.
    if (!trip.turned && !trip.below) { const face = nearer(lift.turn+(inward ? Math.PI : 0)); angle += (face-angle)*(1-Math.exp(-dt*trip.rate/.75)); }
    if (!trip.rung && trip.t>1.1+8.5) { trip.rung = true; chime("arrive"); }
    if (done) alight();
  }
  // Out of the cab at the far end.
  function alight() {
    const { up } = trip;
    if (trip.below) {
      landBelow(up,true);
      [x,y] = up ? [lift.x,lift.y] : [...rider];
      const [u,v] = up ? byLift(0,lift.stand-.3) : [0,opened[13].stop];
      return between({ x:u, y:v, eye:standing, face:angle, slow:.6 },() => {});
    }
    const [u,v] = byLift(0,up ? 8.2 : lift.stand-.3);
    land(up,true);
    [x,y] = [lift.x,lift.y];
    // Upstairs the visitor steps out and turns toward the planetarium's door.
    between({ x:u, y:v, eye:standing, face:up ? nearer(lift.turn+landing) : angle, slow:.6 },() => {});
  }
  const endRide = () => trip.below ? landBelow(trip.up) : land(trip.up);
  // Where a trip ends. riding: the visitor is still in the cab and will step out by themselves.
  function land(up, riding) {
    trip = null;
    if (up) dialog.dispatchEvent(new CustomEvent("landed",{ detail:10 }));
    draw.hoist.splice(0,3,...journey(up,99).hoist);
    ground = up ? lift.up : 0;
    if (up !== (room===10)) nowIn(up ? 10 : -1);
    else placard.forEach((part,i) => { part.textContent = sign[i]; });
    asked = undefined;
    if (riding) return;
    [x,y] = byLift(0,up ? 8.2 : lift.stand-.3);
    angle = up ? lift.turn+landing : lift.turn+Math.PI;
    paint();
  }
  // The door upstairs that a tap is on, and in through it. The page opens the room.
  const portalAt = (px,py,rect) => upper.portals.find(({ turn, r }) => {
    const seen = [.7,1.5,2.2].map(z => sight([r*Math.sin(turn),r*Math.cos(turn),ground+z],.85,rect));
    return seen.some(at => at && Math.hypot(at.x-px,at.y-py) < at.r);
  });
  function toPortal({ turn, stand, room:beyond }) {
    const enter = () => dialog.dispatchEvent(new CustomEvent("through",{ detail:beyond }));
    if (calm.matches) return enter();
    walkBy(upper.upperWay(x,y,stand*Math.sin(turn),stand*Math.cos(turn)),enter,{ face:nearer(turn) });
  }
  // Whether a tap is on the lift's cage, from upstairs.
  const onLift = (px,py,rect) => [.6,1.5,2.3].some(z => { const at = sight([lift.x,lift.y,ground+z],.72,rect); return at && Math.hypot(at.x-px,at.y-py) < at.r; });
  function tapUpstairs(px,py,rect) {
    const portal = portalAt(px,py,rect);
    if (portal) toPortal(portal);
    else if (onLift(px,py,rect)) takeLift();
    else if (!takeSeat(px,py,rect)) return walkRound(px,py,rect);
    return true;
  }
  // A tap on the gallery's floor: round behind the rail, not across the well.
  function walkRound(px,py,rect) {
    const spot = level(px,py,rect,ground);
    if (!spot || spot.z>24) return true;
    const far = Math.hypot(spot.x,spot.y), out = Math.max(7.6,Math.min(9.6,far));
    if (far<6 || far>11.5 || !inside(spot.x*out/far,spot.y*out/far)) return true;
    walkBy(upper.upperWay(x,y,spot.x*out/far,spot.y*out/far),undefined,{ marked:true });
    return true;
  }
  const tapChamber = (px,py,rect) => opened[room].tap(px,py,[draw.view.x,draw.view.y,draw.view.eye],toward(px,py,rect),at => onPicture(at,rect));
  // Where a place is on the picture, however far off it is.
  function onPicture(at, rect) {
    const v = draw.view, dx = at[0]-v.x, dy = at[1]-v.y, z = dx*Math.sin(v.angle)+dy*Math.cos(v.angle);
    if (z < .2) return null;
    const nx = (dx*Math.cos(v.angle)-dy*Math.sin(v.angle))*v.sx/z, ny = (at[2]-v.eye)*v.sy/z+v.lift;
    return Math.abs(nx) > 1 || Math.abs(ny) > 1 ? null : { x:(nx+1)/2*rect.width, y:(1-ny)/2*rect.height };
  }
  function tapFloor(px,py,rect) {
    const spot = level(px,py,rect,0);
    if (!spot || spot.z > 16) return;
    // Past the edge of the floor, go as far toward the spot as the floor does.
    for (let t=1; t>.1; t-=.03) {
      const to = { x:x+(spot.x-x)*t, y:y+(spot.y-y)*t, marked:true };
      if (inside(to.x,to.y)) return walkTo(to);
    }
  }
  // What a tap can be on in one room only. Each says whether it was.
  const tappedIn = {
    3:(_,px,py,rect) => { const hit = onStand(helm,px,py,rect); if (hit) useLab(); return hit; },
    5:(_,px,py,rect) => { const hit = onStand(anthill,px,py,rect); if (hit) useAnts(); return hit; },
    6:(e,px,py,rect) => pick(e) || takeSeat(px,py,rect),
    7:e => touch(e),
    8:(_,px,py,rect) => { if (touches(onMonitor,.20,px,py,rect)) { useMail(); return true; } const at = level(px,py,rect,.80), hit = at && at.z<16 && onDesk(at.x,at.y); if (hit) usePapers(); return hit || takeSeat(px,py,rect); },
    9:(_,px,py,rect) => touchRoom(px,py,rect) || takeSeat(px,py,rect),
    10:(_,px,py,rect) => tapUpstairs(px,py,rect)
  };
  const guides = { 8:mailLabels, ...livingLabels, ...upstairsLabels, ...studyLabels(models) };
  for (const [id,label] of Object.entries(panelLabels)) guides[id] = [introductions[id],label];
  const labels = () => guides[room] ?? opened[room]?.labels ?? [];
  function tapped(e) {
    const rect = canvas.getBoundingClientRect(), px = e.clientX-rect.left, py = e.clientY-rect.top;
    if (trip) { trip.rate = 4; return; }
    if (onDoor(px,py,rect)) return depart();
    const v = draw.view, ray = toward(px,py,rect);
    const picked = labels().findIndex(({ print }) => print && hitsPrint(print,[v.x,v.y,v.eye],ray));
    if (picked>=0) {
      dialog.dispatchEvent(new CustomEvent("inspect-print",{ detail:picked }));
      return;
    }
    if (opened[room] ? tapChamber(px,py,rect) || takeSeat(px,py,rect) : tappedIn[room]?.(e,px,py,rect)) return;
    if (acts[room] && !paused) {
      const { at, reach:wide } = acts[room], seen = sight(at,wide,rect);
      if (seen && Math.hypot(seen.x-px,seen.y-py) < seen.r) return perform();
    }
    const exhibit = room < 0 && exhibitAt(px,py,rect);
    if (exhibit) approach(exhibit);
    else if (!tapSky(px,py,rect)) tapFloor(px,py,rect);
  }
  // The plant nearest the middle of the view that has not been named yet.
  function nextPlant() {
    const list = around(canvas.getBoundingClientRect());
    if (list.length && list.every(item => named.has(item.key))) named = new Set(chosen ? [chosen.key] : []);
    introduce(list.find(item => !named.has(item.key)) ?? list[0]);
  }
  identify.onclick = () => {
    if (ownUse("identify")) return;
    if (room === 7) return nextPlant();
    const poses = draw.poses(), rect = canvas.getBoundingClientRect();
    for (let step=1;step<=species.length+hung.length;step++) {
      const k = (guide+step)%(species.length+hung.length), bones = k-species.length, held = bones>=0 && hanging(bones,rect);
      if (held) return chooseBones(bones,held);
      if (bones>=0) continue;
      const first = counts.slice(0,k).reduce((a,b)=>a+b,0);
      let best = -1, near = Infinity;
      for (let i=first;i<first+counts[k];i++) {
        const at = project(i,poses,rect);
        const d = at && Math.hypot(at.x-rect.left-rect.width/2, at.y-rect.top-rect.height/2);
        if (at && d < near) { near = d; best = i; }
      }
      if (best >= 0) return choose(best);
    }
    // Nothing swims in front of the camera, for example when facing the lobby.
    choose(-1);
    guide = -1;
    label("Species guide","No animals in view","Turn toward the glass, then press Identify again.");
    if (paused) paint();
  };
  // A name stays up while the visitor is near, or can still see what it names. Once they have walked on, the
  // room's own title comes back. Identify carries on from where it was.
  function moveOn() {
    if (!asked || goal?.led || Math.hypot(x-asked.x,y-asked.y) < 3) return;
    const poses = draw.poses(), rect = canvas.getBoundingClientRect();
    const koi = () => { for (let o=0;o<visitors[0][2]*8;o+=8) if (sight([poses[o],poses[o+1],poses[o+2]],.3,rect)) return true; };
    if (room===6 ? chosen ? hanging(chosen.bones,rect) : selected>=0 && project(selected,poses,rect) : chosen && (chosen.key==="v0" ? koi() : sight(chosen.at(),.3,rect))) return;
    if (room<0) return reread();
    placard.forEach((part,i) => { part.textContent = sign[i]; });
    asked = chosen = undefined;
    selected = -1;
    draw.choose(-1);
  }
  // Standing still in the aquarium, the garden or the wave room fades the controls; any input brings them back.
  // They stay for someone going through them with the keyboard. Walking by the keys is not that, though a
  // browser then marks whichever button has the focus just the same, so say which of the two it is.
  function wake(e) {
    dialog.classList.remove("observing");
    if (e?.type==="keydown") dialog.classList.toggle("by-foot",active && e.target.tagName!=="SELECT" && Object.hasOwn(controls,e.code));
    clearTimeout(idle);
    if (active && isGallery(room)) idle = setTimeout(function rest() {
      // Only a key or a finger still down keeps them. A step a slow device has yet to draw does not.
      if (drag || [...inputs.values()].some(input => input.down)) idle = setTimeout(rest, 1000);
      else dialog.classList.add("observing");
    }, 5000);
  }
  for (const type of ["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"]) dialog.addEventListener(type, wake, {passive:true, ...own});
  // Tell the page where the visitor stands, so what they hear can follow; at most eight times a second.
  let heard = 0, telling, knocked, called, flights;
  function tell() {
    clearTimeout(telling);
    const now = performance.now(), wait = 120-(now-heard);
    // The last step of a move can fall inside the pause and be the last picture drawn, so it is told a moment later.
    if (wait > 0) {
      telling = setTimeout(() => { if (active) tell(); },wait);
      return;
    }
    heard = now;
    // How closely the largest animals are passing, from 0 to 1.
    let mass = 0;
    if (room === 6) {
      const poses = draw.poses();
      for (const k of [0,2]) for (let o=firsts[k]*8;o<(firsts[k]+counts[k])*8;o+=8)
        mass = Math.max(mass,1-(Math.hypot(poses[o]-x,poses[o+1]-y,poses[o+2]-eyes)-1.4)/3.6);
      mass = Math.min(1,Math.max(0,mass))**2;
    }
    dialog.dispatchEvent(new CustomEvent("stand",{ detail:[x,y,angle,room,mass,room===7 ? paving(x,y) : "stone",draw.waves.hour] }));
    // What knocks or calls in the garden does so by the garden's clock. Nothing is made up for after a pause.
    const cue = (count, before, name) => { if (count-before>0 && count-before<3) dialog.dispatchEvent(new CustomEvent("cue",{ detail:name })); return count; };
    if (room===7) {
      knocked = cue(Math.floor(time/spoutBeat),knocked,"spout");
      called = cue(croaks(time),called,"frog"+caller(croaks(time)));
    } else knocked = called = undefined;
    // An airliner opening up for its roll, and one coming down over the threshold.
    if (room===1) flights = timetable(time).map(([name,count],k) => cue(count,flights?.[k],name));
    else flights = undefined;
  }
  // The pin over what was chosen, and the ring on the floor where a tap sent the visitor.
  function point() {
    const spot = chosen?.at(), seen = spot && sight(spot,.3,canvas.getBoundingClientRect());
    pin.hidden = !seen;
    if (seen) pin.style.transform = "translate("+seen.x.toFixed(1)+"px,"+seen.y.toFixed(1)+"px)";
    const foot = goal?.marked && sight([goal.x,goal.y,ground],.3,canvas.getBoundingClientRect());
    mark.hidden = !foot;
    if (foot) mark.style.transform = "translate("+foot.x.toFixed(1)+"px,"+foot.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/foot.z).toFixed(3)+")";
  }
  // What in the hall is close enough, and squarely enough ahead, to be offered.
  function within() {
    let target = -1;
    const off = Math.hypot(lectern.x-x,lectern.y-y);
    if (!guests.hidden && off < 1.5 && ((lectern.x-x)*Math.sin(angle)+(lectern.y-y)*Math.cos(angle))/off > .85) target = "book";
    bays.forEach(({x:bx,y:by,r,stand},i) => {
      const d = Math.hypot(bx-x,by-y);
      if (d < r-stand+.7 && ((bx-x)*Math.sin(angle)+(by-y)*Math.cos(angle))/d > .92) target = i;
    });
    if (isAhead(lift.x,lift.y,2.5,.9)) target = "lift";
    return target;
  }
  // --- The night sky ---
  // Looking up in a room that is open to it brings out the figures of the constellations. The one in the middle of the view is
  // named on the placard once the view has come to rest there. The words are the room's own again after that.
  let sighted = -1, spoken = -1, named_at, waiting;
  // The lens as it is about to be, which may not have been drawn yet.
  const now = () => ({ ...draw.shot, lift:draw.shot.lift+look-draw.shot.look, camera:[x,y,Math.sin(angle),Math.cos(angle),draw.shot.camera[4]] });
  function stargaze() {
    // Somebody who has just come in looks ahead, whatever they were looking at in the room before.
    if (!openAir(room) || !draw.shot || draw.shot.room!==room) { hush(); draw.sky.look(-1,0); return; }
    const up = Math.max(0,Math.min(1,(-look-.12)/.45));
    // On the way up to one that was tapped, it keeps its name.
    if (up<.5 && !(named_at && aim!==null)) { hush(); draw.sky.look(-1,up); return; }
    const k = named_at && Math.hypot(look-named_at[0],angle-named_at[1])<.12 ? spoken : draw.sky.nearest(room,now(),0,.12);
    draw.sky.look(k,up);
    if (k===sighted) return;
    sighted = k;
    clearTimeout(waiting);
    // Seen while the clock stands still, the figures come out in one step.
    waiting = setTimeout(() => {
      if (!active || sighted!==k || !openAir(room)) return;
      tellOf(k);
      if (paused) paint();
    },450);
  }
  function tellOf(k) {
    const figure = draw.sky.figures?.[k];
    if (!figure || k===spoken) return;
    spoken = k;
    label("The night sky",figure.name,figure.means+(figure.star ? ". Its brightest star is "+figure.star+"." : ".")+" Seen from "+places[room].from+".");
  }
  function hush() {
    clearTimeout(waiting);
    named_at = undefined;
    sighted = -1;
    if (spoken<0) return;
    spoken = -1;
    if (placard[0].textContent!=="The night sky" || !sign) return;
    placard.forEach((part,i) => { part.textContent = sign[i]; });
    asked = undefined;
  }
  // A tap on the open sky names the constellation nearest to it.
  function tapSky(px, py, rect) {
    if (!openAir(room) || !draw.shot) return false;
    const [,,up] = toward(px,py,rect);
    if (up<.06) return false;
    const k = draw.sky.nearest(room,now(),2*px/rect.width-1,1-2*py/rect.height,.24);
    if (k<0) return false;
    const to = Math.min(look,-.45);
    if (paused) tilt(to); else aim = to;
    named_at = [to,angle];
    sighted = k;
    tellOf(k);
    if (paused) paint(); else start();
    return true;
  }
  // The gallery and the lower level are reached by the lift, not through a door.
  const byRide = () => room===10 || room===13;
  function takeTheLift() {
    const up = room===10;
    [x,y,angle] = up ? [lift.x,lift.y,lift.turn] : [0,0,0];
    if (up) { if (calm.matches) land(true); else setOff(true); }
    else if (calm.matches) landBelow(false);
    else setOffBelow(false);
  }
  // A paused exhibit still shows the current minute, without keeping its animation running.
  let paintedHands;
  const clockTimer = setInterval(() => {
    if (active && !frame && !document.hidden && hasClock(room) && paintedHands !== clockHands()) paint();
  },1000);
  life.signal.addEventListener("abort",() => clearInterval(clockTimer),{ once:true });
  function picture(dt) {
    const moving = inputs.size || drag || drifting();
    opened[13]?.pose(draw.hoist[0]+lift.deep,draw.hoist[3]);
    // On the way between them the hall is seen until the eye has passed its floor.
    if (room===13 && ground>below) draw(...byLift(x,y+lift.r),angle+lift.turn,-1,time,moving,dt,living(),look,ground-lift.deep+eyes);
    else draw(x,y,angle,room,time,moving,dt,living(),look,ground+eyes);
  }
  // Tells the page what stands before the visitor.
  function notice() {
    // While the page is going on to another space, what stands before the visitor in this one is no news.
    if (trip || goal?.between && room===10 || dialog.dataset.space !== String(room)) return;
    if (room===10) update(upstairsBy());
    else if (room===13) update(opened[13].before(x,y,angle));
    else if (room < 0) update(within());
  }
  function paint(dt=0,failed=retire) {
    if (!active) return;
    cancelAnimationFrame(failing);
    // Out of doors the ground rises, and what is there may answer to where the visitor has got to.
    if (opened[room]?.ground) ground = opened[room].ground(x,y);
    opened[room]?.moved?.(x,y);
    if (!active) return;
    paintedHands = hasClock(room) && clockHands();
    draw.still = paused || calm.matches;
    stargaze();
    try {
      picture(dt);
    } catch (error) {
      // A resize or quality change can fail after a good entry, for example an
      // incomplete UHD target. Retire this view and return to the guide; the next room starts fresh.
      console.warn("Unable to draw the 3D galleries",error);
      failed("draw");
      return;
    }
    locator.draw(room,x,y,angle,isGallery(room)?Math.floor(time*8):0);
    moveOn();
    point();
    card(asked ? guide : -1,selected<0?0:draw.poses()[selected*8+5]);
    surface();
    tell();
    offerSeat();
    notice();
  }
  // Whether a place is this near and this squarely ahead.
  function isAhead(u, v, near, square) {
    const d = Math.hypot(u-x,v-y);
    return d < near && ((u-x)*Math.sin(angle)+(v-y)*Math.cos(angle))/d > square;
  }
  // What the visitor stands before upstairs.
  function upstairsBy() {
    if (isAhead(lift.x,lift.y,4.6,.9)) return "lift";
    const portal = upper.portals.find(({ turn, r }) => isAhead(r*Math.sin(turn),r*Math.cos(turn),2.6,.8));
    return portal ? "door "+portal.room : -1;
  }
  function inside(a,b) {
    if (room === 7) return gardenPath(a,b);
    if (room === 6) return aquariumPath(a,b);
    if (room === 8) return mailroomPath(a,b);
    if (room === 9) return wavePath(a,b);
    if (room === 10) return upper.upperPath(a,b);
    if (opened[room]) return opened[room].path(a,b);
    return room < 0 ? hallPath(a,b) : roomPath(room,a,b);
  }
  let crawl = 0;
  // UHD never adapts, so a device that needs seconds for a frame would leave the visitor stuck in it.
  function rescue(wait) {
    const quality = dialog.querySelector(".quality");
    crawl = quality.value==="uhd" && wait>1000 ? crawl+1 : 0;
    if (crawl<2) return;
    crawl = 0;
    quality.value = "auto";
    quality.dispatchEvent(new Event("change"));
    dialog.querySelector(".caption").textContent = "UHD is too slow on this device. Quality is back on Auto.";
  }
  // How long each way was held within this frame, in seconds.
  function heldFor(dt) {
    const held = new Map();
    for (const [id,input] of inputs) {
      // A delayed frame must not stretch a released tap into a long stride.
      const duration=input.down ? dt : Math.min(dt,input.remaining);
      held.set(input.action,Math.max(duration,held.get(input.action) || 0));
      input.remaining-=dt;
      if (!input.down && input.remaining<=0) inputs.delete(id);
    }
    return held;
  }
  // A walker leans into a step and out of it. The easing spreads a tap's distance out, never adds to it.
  function eased(dt, way) {
    if (calm.matches || dt <= 0) return way;
    const ease = 1-Math.exp(-dt/.075), rest = v => Math.abs(v) < .004 ? 0 : v;
    ahead = rest(ahead+(way.forward/dt-ahead)*ease);
    aside = rest(aside+(way.right/dt-aside)*ease);
    turning = rest(turning+(way.turn/dt-turning)*ease);
    nodding = rest(nodding+(way.nod/dt-nodding)*ease);
    if (!drag && spin) {
      angle += spin*dt;
      spin *= Math.exp(-dt/.2);
      if (Math.abs(spin) < .015) spin = 0;
    }
    return { forward:ahead*dt, right:aside*dt, turn:turning*dt, nod:nodding*dt };
  }
  // Turn and look up or down, then ease toward where the view is meant to end up, if anywhere.
  function gazeOn(dt, { turn, nod }) {
    angle += turn*1.85;
    tilt(look+nod*1.3);
    if (aim === null) return;
    tilt(calm.matches ? aim : look+(aim-look)*(1-Math.exp(-dt/.24)));
    if (Math.abs(aim-look) < .004) { tilt(aim); aim = null; }
  }
  // How fast one walks here, as a share of the pace indoors.
  const pace = () => opened[room]?.pace ?? 1;
  function stride(dt, { forward, right }) {
    const steps = Math.max(1,Math.ceil(dt/.04)), length = 2.7*pace()/steps * Math.min(1,dt/(Math.hypot(forward,right)||1));
    const dx = length*(forward*Math.sin(angle)+right*Math.cos(angle));
    const dy = length*(forward*Math.cos(angle)-right*Math.sin(angle));
    for (let i=0; i<steps; i++) {
      if (inside(x+dx,y)) x += dx;
      if (inside(x,y+dy)) y += dy;
    }
  }
  // What a key held means to someone on a seat, or on the way to one.
  function seated(wanted) {
    // On the way to a seat the view turns to the glass, unless the visitor turns it themselves.
    if (goal?.between && wanted.turn) goal.face = undefined;
    // Once on the seat a step gets them up, even while the view is still turning.
    const landed = !goal || goal.between && Math.hypot(goal.x-x,goal.y-y) < .02;
    if (seat && landed && (wanted.forward || wanted.right)) rise();
  }
  // What the held keys and buttons ask for. It replaces a walk under way, but not one on to a seat or up from it.
  function steer(held) {
    const axis = (a,b) => (held.get(a)||0)-(held.get(b)||0);
    if (held.size && !goal?.between) goal = null;
    const wanted = { forward:axis("up","down"), right:axis("d","a"), turn:axis("right","left"), nod:axis("sink","rise") };
    if (wanted.nod) aim = null;
    seated(wanted);
    if (goal?.between || seat || trip) wanted.forward = wanted.right = 0;
    if (trip && (held.size || drag)) trip.turned = !!(wanted.turn || drag);
    return wanted;
  }
  function tick(now) {
    frame = 0;
    if (!active || reading || !dialog.open || document.hidden) return;
    // A room moving by itself needs no more than 60 frames a second; walking takes all the screen offers.
    if (!inputs.size && !drag && now-last<12) { frame = requestAnimationFrame(tick); return; }
    const passed = Math.max(0,(now-last)/1000), dt = Math.min(.15,passed);
    rescue(now-last);
    last = now;
    const held = heldFor(dt), way = eased(dt,steer(held));
    gazeOn(dt,way);
    // The way out of the doorway keeps to the clock, down to two frames a second. The clock starts with the first picture
    // of it; that one and those just after it can take long to make.
    if (goal) follow(goal.arriving && goal.speed !== undefined ? Math.min(.5,passed) : dt);
    if (trip) travel(dt);
    stride(dt,way);
    const moving = living();
    if (moving) time+=dt;
    narrate();
    paint(dt);
    if (active && (held.size || moving || drifting())) frame = requestAnimationFrame(tick);
  }
  const drifting = () => !!(goal || trip || ahead || aside || turning || spin || nodding || aim !== null);
  // Far enough to see what hangs overhead or what lies at your feet.
  function tilt(to) {
    look = Math.max(-.95,Math.min(.95,to));
    const away = Math.abs(look) > .25;
    if (away === (gaze.dataset.away === "true")) return;
    gaze.dataset.away = away;
    gaze.textContent = away ? "Look ahead" : "Look up";
  }
  gaze.onclick = () => {
    aim = gaze.dataset.away === "true" ? 0 : -.8;
    start();
  };
  // Moves go metres toward the goal, left metres away, sliding along whatever stands in between. Gives how far it got.
  function advance(go, left) {
    if (left <= 1e-6) return 0;
    const was = [x,y], steps = Math.max(1,Math.ceil(go/.1)), du = (goal.x-x)/left*go/steps, dv = (goal.y-y)/left*go/steps;
    for (let i=0; i<steps; i++) {
      const u = x+du, v = y+dv;
      if (goal.between || inside(u,y)) x = u;
      if (goal.between || inside(x,v)) y = v;
    }
    return Math.hypot(x-was[0],y-was[1]);
  }
  // One step along the way to the goal: quick at first, slowing into the last metre, and giving up where it cannot get past.
  function follow(dt) {
    const left = Math.hypot(goal.x-x,goal.y-y);
    if (goal.face !== undefined) angle += (goal.face-angle)*(1-Math.exp(-dt/(goal.slow ?? .28)));
    // Down onto a seat, or up from it, in step with the way there.
    if (goal.between) eyes = goal.eye+(goal.low-goal.eye)*(goal.from ? Math.min(1,left/goal.from) : 0);
    goal.speed = Math.min((goal.speed ?? 0)+dt*(goal.between ? 3 : 7),goal.between ? 1.3 : 2.7*pace()*(goal.brisk ?? 1),goal.passing ? 2.7*pace() : .25+left*2.6);
    const go = Math.min(left,goal.speed*dt);
    goal.stuck = advance(go,left) < go*.3 ? goal.stuck+dt : 0;
    if (goal.face !== undefined && !goal.passing && Math.abs(goal.face-angle) >= .004) return;
    if (left < (goal.passing ? .3 : .02) || !goal.between && goal.stuck > .25) arrive();
  }
  function arrive() {
    if (goal.between) return settle();
    const { arrived, speed } = goal;
    goal = null;
    arrived?.(speed);
  }
  // Somebody has just asked for less motion. A walk, sitting down or a ride that is under way ends at once where it was going.
  function hurry() {
    if (goal && !goal.between) {
      if (inside(goal.x,goal.y)) [x,y] = [goal.x,goal.y];
      angle = goal.face ?? angle;
    }
    if (goal) arrive();
    if (trip) endRide();
    paint();
  }
  function start() {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function clear() {
    // A trip that is broken off, by another window for one, ends where it was going.
    if (trip) endRide();
    // Whoever looks away while arriving comes back to where the walk was going, and not to the dark of the passage.
    if (goal?.arriving) [x,y] = [goal.x,goal.y];
    // On the way into the lift they go back to where they waited for it: in the cab there is no floor to walk on.
    if (goal?.aboard) Object.assign(goal,stood);
    if (goal?.between) { goal.arrived = undefined; settle(); }
    inputs.clear();
    showTouches();
    drag = goal = aim = null;
    ahead = aside = turning = spin = nodding = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    // A blur or hidden tab drops held input without a release, so restart the idle fade here.
    wake();
  }
  const controls = { ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right",
    KeyW:"up", KeyS:"down", KeyA:"a", KeyD:"d", PageUp:"rise", PageDown:"sink" };
  function keyboard(e) {
    if (!Object.hasOwn(controls,e.code)) return;
    // A release always counts, even after focus moved to Render quality.
    if (e.type === "keyup") return release(e.code);
    if (e.target.tagName==="SELECT" || !active) return;
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      press(e.code,controls[e.code]);
    }
  }
  dialog.addEventListener("keydown",keyboard,own);
  dialog.addEventListener("keyup",keyboard,own);
  window.addEventListener("blur",clear,own);
  // Returning to the page redraws once, so Auto restores its stationary size
  // even when the visitor does not move again.
  let reading = false;
  function regain() {
    syncMotion();
    if (active && !frame) paint();
  }
  document.addEventListener("visibilitychange",() => {
    clear();
    if (!document.hidden) regain();
  },own);
  window.addEventListener("focus",regain,own);
  const directions = [...dialog.querySelectorAll("[data-walk]")];
  function showTouches() {
    const held = new Set([...inputs.values()].filter(input => input.touch && input.down).map(input => input.action));
    for (const button of directions) button.classList.toggle("touch-held",held.has(button.dataset.walk));
  }
  for (const button of directions) {
    button.onpointerdown = e => {
      if (e.button!==0 || !active) return;
      button.setPointerCapture(e.pointerId);
      press(e.pointerId,button.dataset.walk);
      if (e.pointerType==="touch") {
        inputs.get(e.pointerId).touch = true;
        showTouches();
      }
    };
    // Keep capture on the original button so a slide cannot activate a room or tap the floor.
    button.onpointermove = e => {
      const input = inputs.get(e.pointerId);
      if (!input?.touch || !input.down) return;
      const over = document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-walk]");
      const next = directions.includes(over) ? over.dataset.walk : null;
      if (next === input.action) return;
      if (next==="up" || next==="down") callOff();
      input.action = next;
      input.remaining = 0;
      showTouches();
    };
    button.onpointerup = e => { release(e.pointerId); showTouches(); };
    button.onpointercancel = button.onlostpointercapture = e => {
      if (inputs.get(e.pointerId)?.down) inputs.delete(e.pointerId);
      showTouches();
    };
    button.onclick = e => {
      if (e.detail || !active) return;
      press(button,button.dataset.walk);
      release(button);
    };
  }
  const tolerance = e => e.pointerType === "touch" ? 10 : 6;
  canvas.onpointerdown = e => {
    if (drag || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    spin = 0;
    aim = null;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, stamp:e.timeStamp, rate:0, from:[e.clientX,e.clientY], turned:false, tilted:false };
  };
  canvas.onpointerup = e => {
    // A finger rolls as it lifts, so a tap tolerates more vertical drift than sideways,
    // and a finger more than a mouse.
    const across = Math.abs(e.clientX-drag?.from[0]);
    if (drag?.id !== e.pointerId) return;
    if (!drag.turned && !drag.tilted && across < tolerance(e)) {
      // Any tap ends the walk out of the doorway, one on the sky too.
      if (goal?.arriving) goal = null;
      return tapped(e);
    }
    // Nearly level is meant to be level.
    if (look && Math.abs(look) < .1) aim = 0;
    // Let go mid-swing and the view coasts to a stop; held still first, it stays put.
    if (!calm.matches && drag.turned && e.timeStamp-drag.stamp < 60) spin = Math.max(-2.6,Math.min(2.6,drag.rate));
  };
  canvas.onpointermove = e => {
    if (!drag && e.pointerType === "mouse") {
      const rect = canvas.getBoundingClientRect();
      canvas.style.cursor = onDoor(e.clientX-rect.left,e.clientY-rect.top,rect) ? "pointer" : "";
    }
    if (drag?.id !== e.pointerId) return;
    // A drag out and back ends where it began, but it turned the view: not a tap.
    if (Math.abs(e.clientX-drag.from[0]) >= tolerance(e)) drag.turned = true;
    // The picture follows the pointer up and down too, once the drag clearly means it.
    if (!drag.tilted && Math.abs(e.clientY-drag.from[1]) >= 24) { drag.tilted = true; drag.y = e.clientY; }
    if (drag.tilted) { tilt(look-(e.clientY-drag.y)*2/canvas.clientHeight); drag.y = e.clientY; }
    const swing = (drag.x-e.clientX)*3/canvas.clientWidth, gap = Math.max(1,e.timeStamp-drag.stamp)/1000;
    angle += swing;
    if (drag.turned && goal) goal.face = undefined;
    // Whoever looks round on the way out of the doorway has arrived.
    if ((drag.turned || drag.tilted) && goal?.arriving) goal = null;
    drag.rate += (swing/gap-drag.rate)*Math.min(1,gap/.05);
    drag.stamp = e.timeStamp;
    drag.x = e.clientX;
    start();
  };
  canvas.onlostpointercapture = e => { if (drag?.id === e.pointerId) { drag = null; start(); } };
  // Phones drop the GPU context when the tab is backgrounded or memory runs short. Retire this view;
  // the museum builds a fresh one the next time a room is chosen.
  canvas.addEventListener("webglcontextlost",() => retire("lost"),own);
  dialog.querySelector(".quality").addEventListener("change",()=>paint(),own);
  canvas.addEventListener("reprinted",()=>{ if (active && !frame) paint(); },own);
  // Retiring swaps this canvas for the guide's. Within the observer's callback that resizes what is being
  // observed, which browsers report as an uncaught error, so it waits for the next frame. Leaving, or
  // drawing again, calls it off: this same view may be open and well by then.
  let failing;
  const resized = new ResizeObserver(() => {
    let drawn = true;
    const later = reason => { drawn = false; failing = requestAnimationFrame(()=>retire(reason)); };
    paint(0,later);
    // A page that hangs in a room is set again, for the shape that has just been drawn.
    if (active && drawn && opened[room]?.reshaped()) paint(0,later);
  });
  resized.observe(canvas);
  function dispose() {
    active = false;
    cancelAnimationFrame(failing);
    clear();
    life.abort();
    draw.sky.close();
    resized.disconnect();
    locator.remove();
    card.remove();
    pin.remove();
    mark.remove();
    canvas.remove();
    // The buttons belong to the page and outlive this view. What they still called would keep all of it in memory.
    for (const button of [pause,feed,play,sail,gaze,rest,identify,...directions]) {
      button.onclick = button.onpointerdown = button.onpointermove = button.onpointerup = null;
      button.onpointercancel = button.onlostpointercapture = null;
    }
    draw.close();
  }
  // The page learns of the failure first, while this view can still leave its room properly.
  function retire(reason) {
    unavailable(reason);
    dispose();
  }
  canvas.hidden = true;
  dialog.prepend(canvas,mark);
  // What the buttons say in this room, and what of the room is at rest.
  function furnish() {
    pause.hidden = room < 0;
    const own = opened[room]?.buttons;
    identify.hidden = own ? !own.identify : room!==6 && room!==7;
    identify.textContent = own?.identify?.[0] ?? "Identify";
    if (own) identify.removeAttribute("aria-label");
    else identify.setAttribute("aria-label",room===7 ? "Identify the next thing in view" : "Identify the next species");
    chosen = asked = undefined;
    sign = placard.map(part => part.textContent);
    named.clear();
    guide = selected = -1;
    draw.choose(-1);
    draw.begin(null);
    performed = null;
    if (acts[room]) play.textContent = acts[room].label;
    if (room===9) play.textContent = "Use the computer";
    if (own?.play) play.textContent = own.play[0];
    feed.textContent = own?.feed?.[0] ?? (room===8 ? "Use the computer" : room===9 ? "Touch the water" : "Feed the koi");
    sail.textContent = own?.sail?.[0] ?? (room===8 ? "Review desk" : "Use the computer");
    canvas.setAttribute("aria-label",room<0 ? "Rotunda" : dialog.querySelector("strong").textContent);
    syncMotion();
  }
  return {
    dispose, prepare, takeLift, labels,
    diagram:() => opened[room]?.diagram?.(),
    goInside:() => opened[room]?.goInside?.(),
    // Back out of a room upstairs, on to the gallery in front of its door.
    backUpstairs() {
      const { turn, stand } = upper.portals.find(portal => portal.room===room);
      clear();
      seat = null;
      eyes = standing;
      [x,y,angle] = [stand*Math.sin(turn),stand*Math.cos(turn),turn+Math.PI];
      draw.hoist.splice(0,3,...journey(true,99).hoist);
      ground = lift.up;
      tilt(0);
      locator.reset();
      room = 10;
      furnish();
      paint();
      if (active && !calm.matches) canvas.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"});
      wake();
    },
    // While a visitor reads beside it, the room keeps the moment it was left at.
    hold(on) {
      if (reading === on) return;
      reading = on;
      if (on) { callOff(); clear(); }
      else regain();
    },
    enter(index,near,destination) {
      // A ride that is left half way does not end where it was going.
      trip = expected = null;
      clear();
      seat = null;
      eyes = standing;
      locator.reset();
      room = destination;
      ground = 0;
      draw.hoist.splice(0,4,0,1,0,0);
      furnish();
      const { turn, stand } = bays[index];
      angle = turn;
      x = near ? stand*Math.sin(angle) : 0;
      y = near ? stand*Math.cos(angle) : 0;
      const stop = opened[room]?.stop ?? (room===6 ? arrival : -4.4);
      if (room >= 0) {
        x = angle = 0;
        // With motion on, the visitor walks in from the door, or out of the passage behind it.
        y = calm.matches ? stop : passageOf(room)?.start ?? opened[room]?.start ?? -5.8;
      }
      tilt(0);
      gaze.hidden = false;
      active = true;
      syncMotion();
      canvas.hidden = false;
      opened[room]?.enter(paused);
      noStars();
      if (byRide()) takeTheLift();
      paint();
      // The room comes up out of the dark, like eyes adjusting at the door.
      if (active && !calm.matches) {
        canvas.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"});
        if (room >= 0 && !byRide())
          // Where the room begins further in, the visitor steps out a little faster, and is there as soon as anywhere else.
          walkTo({ x:0, y:stop, arriving:!!passageOf(room), brisk:Math.max(1,(stop-y)/4.5) });
      }
      wake();
    },
    exit() {
      card(-1,0);
      pause.hidden = identify.hidden = feed.hidden = play.hidden = sail.hidden = gaze.hidden = pin.hidden = mark.hidden = true;
      clearTimeout(idle);
      dialog.classList.remove("observing","by-foot");
      active = false;
      trip = expected = null;
      cancelAnimationFrame(failing);
      clear();
      seat = null;
      eyes = standing;
      rest.hidden = true;
      dialog.classList.remove("seated");
      canvas.hidden = true;
      draw.rest();
    }
  };
}
