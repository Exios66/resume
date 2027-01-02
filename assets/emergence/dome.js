// Draws the planetarium (planetarium.js). Floor, wall and dome are worked out along each line of sight; what stands in
// the room is a mesh; the stars are points of light laid over both, and again in the polished floor. What is written hangs
// upright in the air before whoever reads it, so that no line of it bends.
import { compile } from "./render-passes.js";
import { threshold } from "./threshold.js";
import { patterns, chart } from "./patterns.js";
import { masonry, grainUnit } from "./masonry.js";
import { door } from "./landmarks.js";
import { meshed, spaces } from "./rooms.js";
import { creased } from "./surfaces.js";
import { firmament } from "./firmament.js";
import { room, desk, controls, seats, projector, onDesk, layers, neurons, turning, starAt, laid } from "./planetarium.js";
const { sin, cos, PI, max, min, exp, abs } = Math;
const tau = PI*2, number = v => v.toFixed(4);

// --- What stands in the room ---
// Materials: 0 brass, 1 marble, 2 dark stone, 3 teal, 4 cyan light, 5 lamp light, 12 walnut, 13 rose light, 19 red leather,
// 21 black enamel. The parts that move add 32 for each: the dial, the three levers, and the projector's head.
const dial = 32, levers = [64,96,128], head = 160;

function workbench({ box, rod, quad, curve, bead, limb }) {
  const { x, y, half, deep } = desk;
  box(x,y+.02,.46,1.28,.44,.80,12); box(x,y+.02,.05,1.44,.58,.10,0); box(x,y+.02,.115,1.36,.52,.03,1);
  for (const u of [-.42,0,.42]) { box(x+u,y-.205,.49,.36,.02,.60,2); for (const s of [-1,1]) { box(x+u+s*.18,y-.215,.49,.012,.02,.62,0); box(x+u,y-.215,.49+s*.30,.36,.02,.012,0); } }
  // Under the top: a wedge that fills in the slope.
  const P = (u,v,w) => onDesk(u,v,w), top = [[-half,-deep],[half,-deep],[half,deep],[-half,deep]];
  const face = (w,m) => quad(...top.map(([u,v]) => P(u,v,w)),m);
  face(.03,21); face(-.03,12);
  top.forEach(([u,v],k) => { const [a,b] = top[(k+1)%4]; quad(P(u,v,-.03),P(a,b,-.03),P(a,b,.03),P(u,v,.03),12); rod(P(u,v,.032),P(a,b,.032),.016,0); bead(...P(u,v,.036),.024,0); });
  for (const s of [-1,1]) { const c = [P(s*.62,-deep+.05,-.03),P(s*.62,deep-.05,-.03)]; quad(c[0],c[1],[c[1][0],c[1][1],.86],[c[0][0],c[0][1],.86],12); }
  // The dial that picks a star: a wheel with a star let into it, in a ring of studs.
  const [,at] = controls[0], ring = (r,w,thick,m) => curve(28,t => P(at+r*cos(t*tau),r*sin(t*tau),w),thick,m);
  ring(.165,.045,.012,0); ring(.120,.085,.018,dial);
  for (let k=0;k<8;k++) { const a = k*tau/8, u = at+.120*cos(a), v = .120*sin(a); bead(...P(u,v,.095),.017,dial); rod(P(at,0,.08),P(u,v,.085),.007,dial); }
  bead(...P(at,0,.09),.036,dial); bead(...P(at,.120,.105),.024,4+dial);
  // Three levers, each standing in a slot. They are drawn upright; pose tips them.
  levers.forEach((part,k) => {
    const u = controls[k+1][1], knob = [4,13,5][k];
    for (const s of [-1,1]) rod(P(u+s*.028,-.14,.036),P(u+s*.028,.14,.036),.008,0);
    curve(10,t => P(u,.05*cos(PI*t),.035+.05*sin(PI*t)),.020,0);
    limb([P(u,0,.05),P(u,0,.12),P(u,0,.24)],[.014,.010,.012],part,8);
    limb([P(u,0,.235),P(u,0,.255),P(u,0,.285),P(u,0,.315),P(u,0,.332)],[.012,.036,.044,.032,.006],knob+part,10);
  });
  // A shaded lamp on a stalk, for reading the lettering by.
  curve(10,t => [x+.70-.10*t,y+.30-.16*t,1.18+.40*sin(t*PI/2)],.012,0);
  limb([[x+.60,y+.14,1.60],[x+.60,y+.13,1.57],[x+.60,y+.12,1.53]],[.02,.07,.10],0,10); bead(x+.60,y+.12,1.535,.045,5);
}
// Turned a little, so that both arms of its fork are seen from the console.
const turnedBy = .75;
function starProjector({ limb, rod, curve, bead }) {
  // A pier of walnut and brass, a fork, and between its arms the two star balls of an old planetarium.
  limb([[0,0,0],[0,0,.10],[0,0,.11]],[.72,.72,.60],1,16); limb([[0,0,.10],[0,0,.18],[0,0,.60],[0,0,.70]],[.52,.44,.36,.46],12,12);
  curve(24,t => [.46*cos(t*tau),.46*sin(t*tau),.70],.024,0); curve(24,t => [.56*cos(t*tau),.56*sin(t*tau),.12],.018,0);
  limb([[0,0,.70],[0,0,.78],[0,0,.86],[0,0,1.0]],[.44,.20,.12,.10],0,14);
  const z = projector.z, lean = .52, along = t => [t*sin(lean),0,z+t*cos(lean)];
  for (const s of [-1,1]) curve(14,t => { const a = -PI/2+PI*.62*t; return [.10*sin(t*PI),s*.62*cos(a),z+.92*sin(a)]; },.028,0);
  rod([0,-.62,z],[0,.62,z],.022,0);
  for (const s of [-1,1]) {
    const c = s*.50, R = .30, n = 12;
    limb(Array.from({ length:n+1 },(_,i) => along(c-R*cos(PI*i/n)*.999)),Array.from({ length:n+1 },(_,i) => max(.004,R*sin(PI*i/n))),21+head,18);
    // The lenses: rows of small bright holes.
    for (let j=1;j<6;j++) for (let i=0,m=5+4*(3-abs(3-j));i<m;i++) {
      const a = i*tau/m+j*.4, h = -R*cos(PI*j/6), r = R*sin(PI*j/6)*1.02, [px,,pz] = along(c+h*1.02);
      bead([px+r*cos(a)*cos(lean),r*sin(a),pz-r*cos(a)*sin(lean)],.012+.006*((i*7+j)%3===0),(s>0 ? 5 : 4)+head);
    }
    for (const q of [-.02,.02]) { const [px,,pz] = along(c+q); curve(26,t => [px+(R+.012)*cos(t*tau)*cos(lean),(R+.012)*sin(t*tau),pz-(R+.012)*cos(t*tau)*sin(lean)],.009,head); }
  }
  // The cage that joins the two, round the middle.
  for (let k=0;k<8;k++) {
    const a = k*tau/8, at = (t,r) => { const [px,,pz] = along(t); return [px+r*cos(a)*cos(lean),r*sin(a),pz-r*cos(a)*sin(lean)]; };
    rod(at(-.24,.17),at(.24,.17),.010,head);
  }
  for (const t of [-.24,0,.24]) { const [px,,pz] = along(t); curve(22,q => [px+.17*cos(q*tau)*cos(lean),.17*sin(q*tau),pz-.17*cos(q*tau)*sin(lean)],.012,head); }
}
const turned = (turn, build) => kit => {
  const s = sin(turn), c = cos(turn), go = ([x,y,z]) => [x*c+y*s,y*c-x*s,z], { quad, rod, bead, limb, curve } = kit;
  const block = (x,y,z,w,d,h,m) => {
    const p = [-1,1].flatMap(k => [-1,1].flatMap(j => [-1,1].map(i => go([x+i*w/2,y+j*d/2,z+k*h/2]))));
    for (const [a,b,e,f] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]]) quad(p[a],p[b],p[e],p[f],m);
  };
  build({ block, rod:(a,b,r,m) => rod(go(a),go(b),r,m), bead:(p,r,m) => bead(...go(p),r,m), limb:(p,...rest) => limb(p.map(go),...rest), curve:(n,f,r,m) => curve(n,t => go(f(t)),r,m) });
};
function reclining({ block, rod, bead }) {
  const { r, half, deep, high } = seats;
  block(0,r,high-.05,2*half,deep,.11,19); block(0,r,high-.13,2*half+.06,deep+.05,.04,0);
  // The back leans on the wall, so that whoever sits looks up.
  for (let k=-2;k<=2;k++) block(k*.455,r+.33,high+.24,.43,.12,.46,19);
  block(0,r+.35,high+.50,2*half+.08,.10,.06,12); rod([-half-.04,r+.31,high+.53],[half+.04,r+.31,high+.53],.014,0);
  for (const s of [-1,1]) { block(s*(half-.10),r,(high-.14)/2,.13,deep-.06,high-.14,12); block(s*(half-.10),r,.03,.19,deep,.06,0); bead([s*(half+.03),r-.24,high-.05],.045,0); }
}
function pilaster({ block, bead, limb }) {
  const r = room.r, z = room.spring;
  block(0,r-.10,.16,.50,.28,.32,1); block(0,r-.07,1.30,.34,.14,2.0,1); for (const x of [-.10,0,.10]) block(x,r-.145,1.30,.04,.016,1.84,2);
  block(0,r-.09,z-.22,.46,.22,.09,0); block(0,r-.11,z-.10,.54,.28,.15,1);
  // A small lamp, turned low.
  limb([[0,r-.26,1.60],[0,r-.26,1.68],[0,r-.26,1.84],[0,r-.26,1.92]],[.02,.055,.05,.015],5,8); limb([[0,r-.26,1.52],[0,r-.26,1.60]],[.012,.065],0,8); bead([0,r-.20,1.56],.03,0);
}
const pilasters = [0,1,2,4,5,7,8,10,11,12].map(k => (k+.5)*tau/13+PI);
export const pilasterTurns = pilasters.filter(a => abs(Math.atan2(sin(a-PI),cos(a-PI))) > .5);
export function furniture(kit) {
  threshold({ room:11, name:spaces[11][0], pattern:patterns[11] },kit); workbench(kit); turned(turnedBy,starProjector)(kit);
  for (const turn of seats.turns) turned(turn,reclining)(kit);
  for (const turn of pilasterTurns) turned(turn,pilaster)(kit);
}

// --- Shaders ---
const lens = `
uniform vec4 eye;
uniform float stature, lift, house, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const cover = `#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`;
// The room itself. The light goes down after a visitor comes in: house runs from 1 to 0.
const shell = `#version 300 es
precision highp float;
${lens}
uniform vec2 extent;
out vec4 color;
const float R=${number(room.r)}, spring=${number(room.spring)};
float squared(float v) { return v*v; }
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
${firmament("dome")}
// The dome, and the drum of wall it stands on, from a place on them. glow is what the finishing pass spreads.
vec3 sky(vec3 p, out float glow) {
  float az=atan(p.x,p.y), h=(p.z-spring)/R;
  // The projected night: dusk behind a ring of high peaks, and the Milky Way where it stands in September.
  vec4 night=heavens((p-vec3(0.,0.,spring))/R);
  vec3 rgb=night.rgb;
  // Fine rings part the layers, as the circles on a star chart do.
  float ring=abs(fract((h-${number(.055)})/${number((.985-.055)/layers)}+.5)-.5)*${number((.985-.055)/layers)}*R, thick=fwidth(h)*R;
  rgb+=vec3(.42,.33,.22)*.13*(1.-smoothstep(thick*.4,thick*1.4,ring))*smoothstep(.16,.30,h);
  rgb+=vec3(.42,.24,.14)*house*(.16+.5*exp(-h*4.));
  glow=night.a*.6;
  return rgb;
}
vec3 wall(vec3 p, out float glow) {
  float az=atan(p.x,p.y), z=p.z;
  vec3 rgb, blue=vec3(.050,.082,.190);
  // Plaster stencilled with small stars, over a walnut dado.
  vec2 cell=vec2(az*R/.46,z/.46), at=fract(cell+vec2(.5*mod(floor(cell.y),2.),0.))-.5;
  float ray=min(abs(at.x),abs(at.y)), star=(1.-smoothstep(.008,.022,ray*(1.+9.*length(at))))*step(length(at),.13);
  rgb=blue*(.85+.3*noise(vec2(az*40.,z*9.)))+vec3(.42,.27,.10)*star*.85;
  float grain=noise(vec2(az*160.,z*3.));
  float plank=smoothstep(0.,.02,abs(fract(az*R/.62)-.5));
  if (z<.95) rgb=vec3(.155,.072,.036)*(.62+.6*grain)*(.7+.3*plank);
  rgb=mix(rgb,vec3(.62,.36,.12),step(abs(z-.97),.028)+step(abs(z-.10),.02));
  rgb=mix(rgb,vec3(.50,.42,.36),step(z,.08));
  // The cornice, with the lamps behind it that wash the foot of the sky.
  float crown=smoothstep(spring-.17,spring-.165,z);
  rgb=mix(rgb,vec3(.66,.40,.14),crown);
  float lamps=exp(-squared((z-spring+.02)*16.));
  float light=.42+.62*house+.55*exp(-(spring-z)*2.6);
  // The small lamps on the pilasters.
  float near=0.;
  for (int k=0;k<${pilasterTurns.length};k++) {
    const float turns[${pilasterTurns.length}]=float[${pilasterTurns.length}](${pilasterTurns.map(number).join(",")});
    vec3 to=vec3((R-.26)*vec2(sin(turns[k]),cos(turns[k])),1.76)-p;
    near+=.10/(.09+dot(to,to));
  }
  rgb=rgb*(vec3(.42,.46,.66)*light+vec3(1.,.62,.30)*near*(.5+.9*house));
  rgb+=vec3(1.,.60,.28)*lamps*(.30+.6*house);
  glow=lamps*.35;
  return rgb;
}
// Whether a place on the wall is behind the stone round the door, and whether it is in the opening.
bool stoned(vec3 p) { return p.y<0. && abs(p.x)<1.72 && p.z<4.05; }
bool ajar(vec3 p) { return p.y<0. && (p.z<${number(door.spring)} ? abs(p.x) : length(vec2(p.x,p.z-${number(door.spring)})))<${number(door.half+.01)}; }
vec3 enclosure(vec3 from, vec3 d, out float t, out float glow) {
  float a=dot(d.xy,d.xy), b=dot(from.xy,d.xy), c=dot(from.xy,from.xy)-R*R;
  t=(-b+sqrt(max(0.,b*b-a*c)))/max(a,1e-6);
  vec3 p=from+d*t;
  // From the passage, whatever lies to the south is stone.
  if (t<=0.) { t=1e3; glow=0.; return vec3(0.); }
  // The wall is open at the door: what stands there is a mesh. In the floor the lit doors show.
  if (stoned(p)) { glow=0.; if (ajar(p)) t=1e3; return ajar(p) ? vec3(1.,.72,.42)*.42 : vec3(.16,.14,.13); }
  if (p.z<=spring) return wall(p,glow);
  vec3 u=from-vec3(0.,0.,spring);
  float A=dot(d,d), B=dot(u,d), C=dot(u,u)-R*R;
  t=(-B+sqrt(max(0.,B*B-A*C)))/A;
  p=from+d*t;
  vec3 rgb=sky(p,glow);
  // The dome leans in over the door, and would hide the beam with the museum's name. It is counted as standing behind it.
  if (p.y<0. && abs(p.x)<2.8 && p.z<4.9) t+=1.6/sqrt(a);
  return rgb;
}
void main() {
  vec2 ndc=gl_FragCoord.xy/extent*2.-1.;
  float side=ndc.x/scale.x;
  vec3 from=vec3(eye.xy,stature), d=vec3(eye.zw+vec2(eye.w,-eye.z)*side,(ndc.y-lift)/scale.y);
  float t, glow, down=d.z<-1e-4 ? -from.z/d.z : 1e6;
  vec3 rgb=enclosure(from,d,t,glow);
  vec3 p=from+d*down;
  if (d.z<0. && dot(p.xy,p.xy)<R*R) {
    // Black stone inlaid with brass: a ring for each layer, and a compass star under the projector.
    t=down;
    float r=length(p.xy), az=atan(p.x,p.y), wide=max(fwidth(r),.002), far;
    vec3 stone=vec3(.030,.036,.078)*(.8+.5*cloud(p.xy*2.3));
    vec2 tile=floor(vec2(az*R/1.05,r/.78));
    stone*=.82+.36*mod(tile.x+tile.y,2.);
    float ring=abs(fract(r/.78+.5)-.5)*.78;
    float inlay=1.-smoothstep(.010,.010+wide,ring);
    // At the door the floor is a chart of its own (patterns.js), on one slab.
    bool charted=abs(p.x)<${number(chart.half)} && p.y<${number(chart.to)};
    if (charted) { inlay=0.; stone=vec3(.030,.036,.078)*(.8+.5*cloud(p.xy*2.3))*1.05; }
    float point=abs(fract(az*${number(8/tau)}+.5)-.5)*${number(tau/8)}*r;
    inlay=max(inlay,step(r,2.9)*step(1.0,r)*(1.-smoothstep(0.,wide,point-.10*(2.9-r)/1.9)));
    vec3 brass=vec3(.50,.29,.10);
    vec3 look=normalize(d), up=vec3(d.xy,-d.z);
    float graze=1.-abs(look.z), shine, share=.10+.62*graze*graze*graze;
    vec3 mirrored=enclosure(p+vec3(0.,0.,.001),up,far,shine);
    float warm=.30*house+.10;
    rgb=mix(stone,brass,inlay)*(vec3(.30,.36,.58)*.9+vec3(1.,.62,.3)*warm);
    // The reading lamp makes a pool of light about the console.
    vec2 to=p.xy-vec2(${number(desk.x+.2)},${number(desk.y-.25)});
    rgb+=mix(stone*2.,brass,inlay)*vec3(1.,.66,.34)*.5/(.5+2.*dot(to,to));
    rgb=mix(rgb,mirrored,share*(1.-.35*inlay));
    glow=shine*share*.6;
  }
  color=vec4(rgb,glow);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`;

const solid = [`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${lens}
uniform float pose[5];
out vec3 world;
out vec3 facing;
flat out int material;
const float slope=${number(desk.slope)};
vec3 about(vec3 v, vec3 axis, float a) { float c=cos(a), s=sin(a); return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c); }
void main() {
  int code=int(point.w), piece=code>>5;
  // The museum's own stone keeps its number, and never moves.
  if (code>=256) piece=0;
  material=code>=256 ? code : code&31;
  vec3 p=point.xyz*.001, n=normal.xyz;
  const vec3 out_=vec3(0.,-sin(slope),cos(slope)), across=vec3(1.,0.,0.);
  if (piece==1) {
    const vec3 hub=vec3(${onDesk(controls[0][1],0,.08).map(number).join(",")});
    p=hub+about(p-hub,out_,pose[0]); n=about(n,out_,pose[0]);
  } else if (piece>1 && piece<5) {
    const float at[3]=float[3](${controls.slice(1).map(([,u]) => number(u)).join(",")});
    vec3 hub=vec3(${number(desk.x)}+at[piece-2],${onDesk(0,0,.05).slice(1).map(number).join(",")});
    p=hub+about(p-hub,across,pose[piece-1]); n=about(n,across,pose[piece-1]);
  } else if (piece==5) {
    const vec3 hub=vec3(0.,0.,${number(projector.z)}), axis=vec3(${number(sin(.52)*cos(turnedBy))},${number(-sin(.52)*sin(turnedBy))},${number(cos(.52))});
    p=hub+about(p-hub,axis,pose[4]); n=about(n,axis,pose[4]);
  }
  world=p;
  facing=n;
  gl_Position=seen(p);
}`,`#version 300 es
precision highp float;
float squared(float v) { return v*v; }
${lens}
in vec3 world;
in vec3 facing;
flat in int material;
uniform vec3 tone;
uniform float flare;
out vec4 color;
${masonry(11,.20)}
void main() {
  vec3 to=vec3(eye.xy,stature)-world, view=normalize(to), n=normalize(facing);
  if (dot(n,view)<0.) n=-n;
  bool stone=isStone(material);
  float wide=max(length(fwidth(world.xy)),fwidth(world.z));
  vec3 base=stone ? masoned(material,world,wide,n) : material==0 ? vec3(.86,.50,.17) : material==1 ? vec3(.74,.66,.60) : material==2 ? vec3(.045,.060,.13) : material==3 ? vec3(.03,.24,.24) :
    material==12 ? vec3(.30,.135,.065)*(.88+.12*sin((world.x-world.y)*95.+sin(world.z*6.+world.x*9.)*1.6)+.06*sin((world.x+world.y)*41.+sin(world.z*11.))) : material==19 ? vec3(.44,.045,.050) : material==21 ? vec3(.030,.034,.060) : vec3(.5);
  // The sky lights it from above, the cove from all round, and the reading lamp and the chosen star from where they are.
  vec3 light=vec3(.20,.25,.46)*(.55+.45*n.z)+vec3(1.,.58,.28)*(.20+.55*house)*(.55-.25*n.z);
  vec3 lamp=vec3(${number(desk.x+.6)},${number(desk.y+.12)},1.50)-world;
  float far=dot(lamp,lamp);
  light+=vec3(1.,.68,.36)*max(0.,dot(n,lamp*inversesqrt(far)))*.42/(.10+far)*smoothstep(-.02,.10,lamp.z);
  light+=tone*flare*(.35+.5*max(0.,n.z));
  // The pilasters' own lamps.
  float out_=length(world.xy);
  light+=vec3(1.,.60,.28)*smoothstep(5.6,7.1,out_)*(.35+.5*house)*exp(-squared((world.z-1.75)*1.5));
  vec3 rgb=base*light;
  // Brass and enamel give the room back: a warm ring at the cornice, and the night above it.
  vec3 r=reflect(-view,n);
  float graze=pow(max(0.,1.-max(0.,dot(n,view))),4.);
  vec3 mirrored=mix(vec3(.05,.07,.18),vec3(.02,.03,.10),smoothstep(0.,.9,r.z))+vec3(1.,.60,.26)*exp(-squared((r.z-.16)*7.))*(.30+.55*house)+vec3(1.,.72,.42)*pow(max(0.,dot(r,normalize(lamp))),60.)*1.3/(1.+far*.5);
  if (material==0) rgb=rgb*.55+mirrored*vec3(1.,.70,.36)*.95;
  if (stone) rgb=metals[(material-256)&15] ? rgb*.75+mirrored*base*1.3 : rgb+mirrored*(.02+.10*graze);
  rgb=passaged(rgb,base,world,n);
  if (material==21) rgb+=mirrored*(.14+.6*graze);
  if (material==1 || material==12 || material==19) rgb+=mirrored*(.03+.22*graze);
  float glow=0.;
  if (material==5) { rgb=vec3(1.,.80,.50)*(.62+.38*house); glow=.6; }
  if (material==4) { rgb=vec3(.42,.80,.92)*(.55+.55*dot(n,view)); glow=.35; }
  if (material==13) { rgb=vec3(.92,.32,.52)*(.55+.55*dot(n,view)); glow=.35; }
  color=vec4(rgb,glow);
}`];

// The lettering on the console's top.
const plate = [`#version 300 es
${lens}
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*vec2(${number(desk.half-.02)},${number(desk.deep-.02)});
  const float s=${number(sin(desk.slope))}, c=${number(cos(desk.slope))}, w=.034;
  gl_Position=seen(vec3(${number(desk.x)}+q.x,${number(desk.y)}+q.y*c-w*s,${number(desk.z)}+q.y*s+w*c));
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D engraving;
uniform float house;
out vec4 color;
void main() {
  vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y));
  color=vec4(ink.rgb*(1.05+.25*house),ink.a);
}`];

// The stars. Each is a small round light; the marked ones have rays once they are among few.
const stars = [`#version 300 es
layout(location=0) in vec4 star;
${lens}
uniform float sift, high, mirror, since, strength;
uniform vec3 origin;
uniform int chosen;
out vec3 tint;
out float rays;
const float R=${number(room.r-.03)}, spring=${number(room.spring)};
void main() {
  int layer=gl_VertexID>>10;
  float az=star.x+(${number(turning(0))}-${number(turning(0)-turning(1))}*float(layer))*clockTime, h=star.y, wide=sqrt(1.-h*h);
  vec3 p=vec3(R*wide*sin(az),R*wide*cos(az),spring+R*h);
  float best=star.w, own=sift<=1. ? 1.-sift*step(best,.5) : step(.5,best)*(1.-(sift-1.)*step(best,1.5));
  float few=min(1.,sift)*step(.5,best);
  // Most stars are faint and a few are bright, as in any sky. Here a bright one outdoes more random pushes.
  float share=max(0.,star.z), bright=.07+.42*share*share*share+.62*pow(max(0.,star.z),22.);
  float beat=.86+.14*sin(clockTime*(1.1+fract(star.x*7.3)*1.9)+star.x*40.);
  // A push sends a ring of light out from its star across the sky.
  float away=distance(normalize(p-vec3(0.,0.,spring)),origin), front=away-since*.62;
  float wave=since<0. ? 0. : strength*exp(-front*front*150.)*exp(-since*.55)*2.2;
  bool one=gl_VertexID==chosen;
  own=one ? 1. : own;
  tint=mix(vec3(1.,.74,.48),vec3(.56,.74,1.),(float(layer)+.5)/${number(layers)});
  tint=mix(tint,vec3(1.),.22);
  if (few>0.) tint=mix(tint,best>1.5 ? vec3(1.,.86,.56) : vec3(.72,.86,1.),few);
  float size=(.95+3.4*bright+few*(best>1.5 ? 5.2 : 3.6)+(one ? 5. : 0.)+wave*1.6)*max(1.,high/820.);
  tint*=own*beat*(bright+few*1.1+(one ? 1.2 : 0.)+wave)*(1.-.45*house);
  rays=max(few,one ? 1. : 0.);
  gl_Position=seen(p);
  if (mirror>0.) {
    // In the floor: below it by as much as it stands above, and seen only where the line to it crosses the floor.
    p.z=-p.z;
    float t=stature/(stature-p.z);
    vec2 cross_=mix(eye.xy,p.xy,t);
    gl_Position=seen(p);
    float depth=dot(cross_-eye.xy,eye.zw), graze=1.-stature/length(vec3(cross_-eye.xy,stature));
    gl_Position.z=(depth*1.002-.1)/max(depth,1e-3)*gl_Position.w-.0006*gl_Position.w;
    tint*=(.10+.55*graze*graze*graze)*step(dot(cross_,cross_),R*R);
    size*=.9;
  } else gl_Position.z-=.0004*gl_Position.w;
  if (own*bright<.004 && !one && wave<.01) gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=size*2.6;
}`,`#version 300 es
precision highp float;
in vec3 tint;
in float rays;
out vec4 color;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float d=dot(q,q);
  float light=exp(-d*9.)+.22*exp(-d*2.6)*(1.-d);
  light+=rays*.5*(exp(-abs(q.x)*26.)*(1.-abs(q.y))+exp(-abs(q.y)*26.)*(1.-abs(q.x)))*(1.-d);
  if (d>1.) discard;
  color=vec4(tint*max(0.,light),dot(tint,vec3(.25))*max(0.,light));
}`];
// The projector's beam, and the ring about the star it points to.
const beam = [`#version 300 es
${lens}
uniform vec3 target;
uniform vec2 extent;
uniform highp int kind;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  const vec3 from=vec3(0.,0.,${number(projector.z+.35)});
  if (kind==0) {
    // A flat ribbon that always faces the eye, narrow at the lens and wider at the dome.
    vec3 p=mix(from,target,uv.y*.5+.5), view=p-vec3(eye.xy,stature), side=normalize(cross(target-from,view));
    gl_Position=seen(p+side*uv.x*(.020+.050*(uv.y*.5+.5)));
  } else {
    gl_Position=seen(target);
    gl_Position.xy+=uv*vec2(extent.y/extent.x,1.)*.042*gl_Position.w;
  }
  gl_Position.z-=.0008*gl_Position.w;
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 tone;
uniform float strength, clockTime;
uniform highp int kind;
out vec4 color;
void main() {
  float light;
  if (kind==0) light=(1.-uv.x*uv.x)*(1.-uv.x*uv.x)*(.05+.30*(1.-smoothstep(.0,.75,uv.y*.5+.5)));
  else {
    float r=length(uv), a=atan(uv.y,uv.x)+clockTime*.35;
    light=(1.-smoothstep(.02,.07,abs(r-.74)))*(.35+.65*smoothstep(.15,.30,abs(fract(a*.6366)-.5)))*.9;
  }
  color=vec4(tone*light*strength,light*strength*.35);
}`];
// What is written: a pane of night glass that hangs upright, and faces the way its reader faced. The view keeps upright
// things square, so the lines are level and every letter has its own shape, however far up the reader looks.
const pane = [`#version 300 es
${lens}
uniform vec3 middle;
uniform vec4 way;
uniform vec2 margin;
out vec2 at;
out vec2 size;
void main() {
  // way: the way to the right along the pane, and half its width and height. margin: the glass about the lettering.
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  size=way.zw;
  at=q*(size+margin);
  gl_Position=seen(middle+vec3(way.xy*at.x,at.y));
}`,`#version 300 es
precision highp float;
in vec2 at;
in vec2 size;
uniform sampler2D writing;
uniform vec3 tone;
uniform vec2 margin, shown;
out vec4 color;
void main() {
  // shown: how much of the page there is, and how far it is written.
  vec2 past=max(vec2(0.),abs(at)-size)/margin;
  float glass=(1.-smoothstep(0.,1.,length(past)))*.74*shown.x;
  // Red is the ink, green when it is written, and blue what was given rather than made up.
  vec3 sheet=texture(writing,at*vec2(.5,-.5)/size+.5).rgb;
  float inside=step(abs(at.x),size.x)*step(abs(at.y),size.y);
  float ink=sheet.r*inside*shown.x*smoothstep(sheet.g,sheet.g+.03,shown.y);
  color=vec4(mix(tone,vec3(.86,.90,.98),sheet.b)*ink+vec3(.004,.006,.020)*glass*(1.-ink),max(glass,ink));
}`];
export const domeSources = [[cover,shell],solid,plate,stars,beam,pane];

// --- What is written ---
const tones = [[.70,.86,1.],[1.,.93,.74],[1.,.76,.85]];
// The lettering of the placard. The labels are in the letters of the buttons.
const lettering = (size, small) => small ? "600 "+size+"px Inter, system-ui, sans-serif" : "500 "+size+"px Newsreader, Georgia, 'Times New Roman', serif";
// Sets a page and letters it, sharp enough for the screen. Gives its size in the picture's pixels.
function letter(sheet, page, w, h) {
  const pen = sheet.getContext("2d"), wide = (text, size, small) => { pen.font = lettering(size,small); return pen.measureText(text).width; };
  const set = laid(page,w,h,wide), fine = min(2,1500/max(set.wide,set.high)), across = set.wide+4;
  sheet.width = Math.ceil(across*fine); sheet.height = Math.ceil(set.high*fine);
  pen.scale(fine,fine);
  pen.fillStyle = "#000"; pen.fillRect(0,0,across,set.high);
  pen.textAlign = "center"; pen.textBaseline = "middle";
  for (const { text, part, y, tall, size } of set.rows) {
    // Each line is written from its left end, after the one above it.
    const band = pen.createLinearGradient(0,0,across,0), blue = part===2 ? 0 : 255;
    for (const end of [0,1]) band.addColorStop(end,"rgb(0,"+Math.round(247*(y-tall/2+tall*end)/set.high)+","+blue+")");
    pen.globalCompositeOperation = "source-over"; pen.fillStyle = band; pen.fillRect(0,y-tall/2,across,tall);
    pen.globalCompositeOperation = "lighter"; pen.fillStyle = part ? "#f00" : "#c80000"; pen.font = lettering(size,!part);
    pen.fillText(text,across/2,y);
  }
  return { w:across, h:set.high, size:set.size };
}
function engraved() {
  const sheet = Object.assign(document.createElement("canvas"),{ width:1024, height:424 }), pen = sheet.getContext("2d");
  const at = u => (u/(desk.half-.02)+1)*512, gilt = "#f0b866";
  pen.strokeStyle = gilt; pen.lineWidth = 3; pen.strokeRect(14,14,996,396); pen.lineWidth = 1.5; pen.strokeRect(24,24,976,376);
  pen.fillStyle = gilt; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.font = "600 30px Inter, system-ui, sans-serif";
  for (const [name,u] of controls) pen.fillText({ star:"STAR", push:"PUSH", random:"RANDOM", sift:"LEFT" }[name],at(u),364);
  pen.font = "italic 30px Georgia, 'Times New Roman', serif"; pen.fillText("The Neuron Atlas",at(.04),62);
  pen.font = "500 20px Inter, system-ui, sans-serif";
  ["ALL","41","21"].forEach((text,i) => pen.fillText(text,at(.70),262-i*64));
  return sheet;
}

// --- The pass ---
// A texture unit nothing else in the museum uses.
const writingUnit = 19;
// How far down the lights go: never so far that a visitor cannot see the floor.
const dim = .14;
const ease = (now, to, dt, rate) => now+(to-now)*(1-exp(-dt*rate));
// night: the sky that the walk keeps (firmament.js).
export function domePass(gl, night) {
  const located = ([vertex,fragment], names) => {
    const program = compile(gl,vertex,fragment), at = { program };
    for (const name of ["eye","stature","lift","scale","house","clockTime",...names]) at[name] = gl.getUniformLocation(program,name);
    return at;
  };
  const bind = (unit, made) => { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,made); };
  const inside = located(domeSources[0],["extent","turned","vista","galaxy","vantage","pixel","drifting"]), things = located(solid,["pose","tone","flare","grains"]), label = located(plate,["engraving"]);
  const points = located(stars,["sift","high","mirror","since","strength","origin","chosen"]), ray = located(beam,["target","extent","kind","tone","strength"]);
  const hung = located(pane,["middle","way","margin","shown","tone","writing"]);
  function texture(source, mip) {
    const made = gl.createTexture();
    bind(writingUnit,made);
    for (const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return made;
  }
  const raw = meshed(furniture), normals = creased(raw), corners = raw.length/4, body = gl.createVertexArray();
  const keep = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const buffer = data => { gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); };
  gl.bindVertexArray(body);
  buffer(raw); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  buffer(normals); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.BYTE,true,0,0);
  const cloud = gl.createVertexArray(), bare = gl.createVertexArray();
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,keep);
  const sheets = [0,1].map(() => Object.assign(document.createElement("canvas"),{ width:16, height:16 }));
  const pages = sheets.map(sheet => texture(sheet,true)), engraving = texture(engraved(),true);
  let sky = null, last = null, front = 0;
  // house: how far up the lights are. sift: how few stars are left. Both ease toward where they are meant to be.
  const state = { house:1, sift:0, wanted:0, chosen:-1, pose:[0,0,0,-.42,0], tips:[0,0,0], spin:0, written:-9, page:null, old:null, pushed:-9, origin:[0,0,1], tone:0, strength:1 };
  const pull = [0,-9,-9];
  function step(time, dt) {
    state.house = ease(state.house,dim,dt,.55);
    // Stars go out one after another rather than all at once.
    const gap = state.wanted-state.sift;
    state.sift += Math.sign(gap)*min(abs(gap),dt*.42);
    state.pose[0] = ease(state.pose[0],state.spin,dt,6);
    // A lever that is pulled comes forward and springs back; the last one stays where it is put.
    for (const k of [1,2]) { const t = time-pull[k]; state.pose[k] = t<0 || t>1.4 ? -.30 : -.30+.75*sin(min(1,t/.28)*PI/2)*(1-max(0,min(1,(t-.45)/.9))); }
    state.pose[3] = ease(state.pose[3],.42-.42*state.wanted,dt,7);
    state.pose[4] = time*.05;
  }
  const share = (at, time) => at ? max(0,min(1,(time-at)/.6)) : 0;
  function common(set, { camera, zoom, lift, time }) {
    gl.useProgram(set.program);
    gl.uniform4f(set.eye,...camera.slice(0,4));
    gl.uniform1f(set.stature,camera[4]);
    gl.uniform1f(set.lift,lift);
    gl.uniform2f(set.scale,...zoom);
    gl.uniform1f(set.house,state.house);
    gl.uniform1f(set.clockTime,time);
  }
  // One page as it hangs. It clears away for a visitor who walks up to it or through it, never for one still where it was hung.
  function leaf({ middle, facing, reach, half, margin, tone, sheet }, there, far, shot) {
    const [x,y] = shot.camera, whole = min(1.2,.95*reach), clear = max(0,min(1,(((middle[0]-x)*facing[0]+(middle[1]-y)*facing[1])/whole-.42)/.58));
    if (there*clear <= 0) return;
    common(hung,shot);
    gl.uniform3f(hung.middle,...middle); gl.uniform4f(hung.way,facing[1],-facing[0],...half); gl.uniform2f(hung.margin,...margin);
    gl.uniform2f(hung.shown,there*clear,far); gl.uniform3f(hung.tone,...tone); gl.uniform1i(hung.writing,writingUnit);
    bind(writingUnit,pages[sheet]);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  return {
    state,
    // The stars, once they have come down the line.
    fill(charted) {
      sky = charted;
      const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.bindVertexArray(cloud);
      buffer(charted); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER,held);
    },
    get stars() { return sky; },
    // The lights go down each time somebody comes in.
    enter(calm) { state.house = calm ? dim : 1; last = null; },
    // Everything that is under way is done with at once, for somebody who asked for less motion or has stopped the clock.
    finish(time) { state.house = dim; state.sift = state.wanted; if (state.page) state.page.from = time-60; state.old = null; state.pose[0] = state.spin; state.pushed = time-60; state.pose[3] = .42-.42*state.wanted; pull.fill(-9); },
    choose(k) { state.chosen = k; state.spin += tau/8; },
    // Hangs a page where the reader looks. space: how many pixels of the picture it may take up, its middle in the room, the
    // way its reader faces, how far off it is, and what one pixel comes to there, across and up.
    write(page, time, { w:most, h:tall, middle, facing, reach, across, up }) {
      if (state.page) state.old = { ...state.page, since:time };
      front = 1-front;
      const { w, h, size } = letter(sheets[front],page,most,tall);
      bind(writingUnit,pages[front]);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheets[front]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
      state.tone = page.tone;
      state.page = { sheet:front, middle, facing, reach, size, pixels:[w,h], half:[w/2*across,h/2*up], margin:[48*across,48*up], tone:tones[page.tone], from:time+.35 };
    },
    push(time, from, strength, lever) { state.pushed = time; state.origin = from; state.strength = strength; pull[lever] = time; },
    sift(to) { state.wanted = to; },
    // Lets what is written fade, and the beam with it.
    quiet(time) { if (state.page) state.old = { ...state.page, since:time }; state.page = null; state.chosen = -1; },
    clear() { state.page = state.old = null; state.chosen = -1; state.wanted = state.sift = 0; state.pushed = -9; state.tone = 0; },
    draw(shot, target) {
      const { time, w, h } = shot, dt = last === null ? 0 : max(0,min(.15,time-last));
      last = time;
      step(time,dt);
      const { page, old } = state, tone = tones[state.tone], since = time-state.pushed;
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,w,h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.ALWAYS);
      common(inside,shot);
      gl.uniform2f(inside.extent,w,h);
      // The picture is painted on the dome, so it stays where it is as a visitor walks.
      night.bind(inside,"dome",{ ...shot, camera:[0,0,0,1,0] });
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.depthFunc(gl.LESS);
      common(things,shot);
      gl.uniform1i(things.grains,grainUnit);
      gl.uniform1fv(things.pose,state.pose);
      gl.uniform3f(things.tone,...tone);
      gl.uniform1f(things.flare,since>=0 ? 1.1*exp(-since*1.4)*min(1,since*6) : 0);
      gl.bindVertexArray(body);
      gl.drawArrays(gl.TRIANGLES,0,corners);
      gl.bindVertexArray(bare);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      common(label,shot);
      gl.uniform1i(label.engraving,writingUnit);
      bind(writingUnit,engraving);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.blendFunc(gl.ONE,gl.ONE);
      if (sky) {
        common(points,shot);
        gl.uniform1f(points.sift,state.sift); gl.uniform1f(points.high,h); gl.uniform1f(points.since,since>12 ? -1 : since); gl.uniform1f(points.strength,state.strength);
        gl.uniform3f(points.origin,...state.origin); gl.uniform1i(points.chosen,state.chosen);
        gl.bindVertexArray(cloud);
        for (const mirror of [1,0]) { gl.uniform1f(points.mirror,mirror); gl.drawArrays(gl.POINTS,0,layers*neurons); }
        if (state.chosen>=0) {
          gl.bindVertexArray(bare);
          common(ray,shot);
          gl.uniform3f(ray.target,...starAt(sky,state.chosen,time)); gl.uniform2f(ray.extent,w,h); gl.uniform3f(ray.tone,...tone); gl.uniform1f(ray.strength,1);
          for (const kind of [0,1]) { gl.uniform1i(ray.kind,kind); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
        }
      }
      // What is written comes last, before everything else.
      gl.disable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(bare);
      if (old) leaf(old,max(0,1-(time-old.since)/.5),9,shot);
      if (page) leaf(page,share(page.from,time),max(0,(time-page.from)*.36),shot);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
}
