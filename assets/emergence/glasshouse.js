// Draws the hall of mirrors (mirrors.js). Floor, walls and vault are worked out along each line of sight, which turns at
// every mirror it meets, twice at most, and then ends in dusk. What stands in the room is a mesh. Behind each mirror the
// room goes on, turned round, so the mesh is drawn there again: the wall hides all of it but what an opening lets through.
import { throughGlass, overheadUnit } from "./firmament.js";
import { compile } from "./render-passes.js";
import { door } from "./landmarks.js";
import { meshed } from "./rooms.js";
import { creased } from "./surfaces.js";
import { hall, bays, side, ends, figure, plinths, seats, images, names, steps, always, crowd, columns, bands, parted, beyond } from "./mirrors.js";
const { sin, cos, PI, max, min, abs, exp } = Math;
const tau = PI*2, number = v => v.toFixed(4);
const { half:W, spring:H, south:S, north:E } = hall;

// --- What stands in the room ---
// Materials: 0 brass, 1 marble, 2 dark stone, 5 the light behind the door, 12 oak, 13 rose bead, 14 the figure's wood,
// 15 its joints, 16 old silver, 17 wax, 18 flame, 20 velvet.
const piers = [-4.125,-1.375,1.375,4.125], wick = 2.02, stand = W-.27;
const arched = (half, foot, spring, n = 24) => [[-half,foot],...Array.from({ length:n+1 },(_,i) => { const a = PI-i*PI/n; return [half*cos(a),spring+half*sin(a)]; }),[half,foot]];

function candle({ limb }, x, y, z, high = .17) {
  limb([[x,y,z],[x,y,z+.014]],[.040,.05],16,8);
  limb([[x,y,z+.01],[x,y,z+high]],[.017,.015],17,7);
  limb([[x,y,z+high+.008],[x,y,z+high+.026],[x,y,z+high+.055],[x,y,z+high+.088]],[.004,.013,.010,.001],18,6);
}
function frames({ limb }) {
  // A side mirror's frame: a round moulding of old silver on a flat one, and a foot to stand on.
  for (const s of [-1,1]) for (const at of bays) for (const [grow,out,thick,sides] of [[.035,.03,.034,6],[.095,.015,.024,4]]) {
    const line = arched(side.half+grow,side.foot-grow,side.spring).map(([u,z]) => [s*(W-out),at+u,z]);
    limb(line,line.map(() => thick),16,sides);
    limb([line[0],line.at(-1)],[thick,thick],16,sides);
  }
  for (const s of [-1,1]) {
    for (const [grow,out,thick] of [[.045,.05,.046],[.125,.025,.026]]) {
      const line = arched(ends.half+grow,ends.foot-grow,ends.spring,26).map(([u,z]) => [s*ends.at+u,E-out,z]);
      limb(line,line.map(() => thick),16,8);
      limb([line[0],line.at(-1)],[thick,thick],16,8);
    }
  }
}
// The door back to the gallery: two glazed leaves of oak, set deep in the wall under a fan of glass.
function wayOut({ limb, box, quad, rod, tri }) {
  const { half, spring } = door, leaf = S-.42, edge = arched(half,0,spring), at = ([u,z], y) => [u,y,z];
  for (const [grow,y,thick,sides] of [[.05,S+.03,.050,8],[.135,S+.01,.026,6]]) {
    const line = arched(half+grow,0,spring).map(p => at(p,y));
    limb(line,line.map(() => thick),16,sides);
  }
  // The depth of the wall, and the light beyond the glass.
  for (let i=1;i<edge.length;i++) { quad(at(edge[i-1],S+.02),at(edge[i],S+.02),at(edge[i],leaf-.05),at(edge[i-1],leaf-.05),12); tri([0,leaf-.03,1],at(edge[i-1],leaf-.03),at(edge[i],leaf-.03),5); }
  tri([0,leaf-.03,1],[-half,leaf-.03,0],[half,leaf-.03,0],5);
  for (const s of [-1,1]) {
    for (const [u,wide] of [[.045,.09],[half-.05,.10]]) box(s*u,leaf,spring/2,wide,.07,spring,12);
    for (const [z,high] of [[.20,.40],[1.02,.10],[spring-.06,.13]]) box(s*half/2,leaf,z,half,.07,high,12);
    for (const u of [.37,.68]) rod([s*u,leaf,.40],[s*u,leaf,spring-.1],.014,12);
    for (const z of [.71,1.56]) rod([s*.09,leaf,z],[s*(half-.1),leaf,z],.014,12);
    limb([[s*.075,leaf+.075,.92],[s*.075,leaf+.085,1.0],[s*.075,leaf+.085,1.12],[s*.075,leaf+.075,1.2]],[.008,.014,.014,.008],16,6);
  }
  for (let k=1;k<6;k++) { const a = k*PI/6; rod([.22*cos(a),leaf,spring+.22*sin(a)],[half*cos(a),leaf,spring+half*sin(a)],.014,12); }
  limb(Array.from({ length:13 },(_,i) => [.22*cos(i*PI/12),leaf,spring+.22*sin(i*PI/12)]),Array(13).fill(.018),12,5);
  box(0,(S+leaf)/2,.012,2*half,S-leaf+.1,.024,12);
}
function pier({ box, limb }, s, y) {
  box(s*(W-.045),y,.16,.10,.56,.32,12); box(s*(W-.05),y,.335,.12,.60,.03,16);
  box(s*(W-.035),y,1.72,.07,.40,2.74,2);
  for (const u of [-.13,.13]) box(s*(W-.074),y+u,1.72,.012,.016,2.50,16);
  box(s*(W-.06),y,3.12,.13,.52,.05,16); box(s*(W-.08),y,3.20,.17,.58,.10,12);
  // A bracket of old silver, and two candles.
  limb([[s*(W-.08),y,1.62],[s*(W-.10),y,1.72],[s*(W-.10),y,1.86],[s*(W-.08),y,1.98]],[.02,.065,.075,.02],16,10);
  for (const u of [-1,1]) {
    limb(Array.from({ length:7 },(_,i) => { const t = i/6; return [s*(W-.10-.17*t),y+u*.115*t,1.78-.10*sin(t*PI)+.06*t]; }),Array(7).fill(.011),16,5);
    candle({ limb },s*stand,y+u*.115,wick-.21);
  }
}
function seat({ box, limb }, s, y) {
  const { x, half, deep, high } = seats;
  box(s*x,y,high-.05,deep,2*half,.10,20); box(s*x,y,high-.115,deep+.03,2*half+.04,.035,16);
  for (const v of [-1,1]) for (const u of [-1,1]) limb([[s*x+u*(deep/2-.05),y+v*(half-.09),high-.12],[s*x+u*(deep/2-.05),y+v*(half-.09),.22],[s*x+u*(deep/2-.05),y+v*(half-.09),.0]],[.034,.022,.014],12,8);
  for (const v of [-1,1]) limb([[s*x-deep/2+.03,y+v*(half-.03),high+.02],[s*x+deep/2-.03,y+v*(half-.03),high+.02]],[.055,.055],20,10);
}
function plinth({ box }, { x, y }) {
  box(x,y,.05,.78,.78,.10,12); box(x,y,.115,.68,.68,.03,16); box(x,y,.46,.56,.56,.66,2); box(x,y,.81,.68,.68,.05,12); box(x,y,.845,.60,.60,.02,16);
  for (const u of [-1,1]) for (const v of [-.24,.24]) { box(x+u*.283,y+v,.46,.012,.012,.54,16); box(x+v,y+u*.283,.46,.012,.012,.54,16); }
}
// The abacus from the gallery: the first of the machines. It is turned to face the hall.
function abacus({ box, rod, limb }, { x, y }) {
  const w = .60, h = .74, base = .855, z = base+.10+h/2, wide = .86;
  for (const s of [-1,1]) { box(x,y+s*wide/2,z,.09,.055,h+.05,12); box(x,y,z+s*h/2,.10,wide+.10,.06,12); box(x,y+s*.26,base+.045,.26,.10,.09,16); }
  box(x,y,z+.13,.05,wide,.022,16);
  [2,0,4,8,8,1,9,2].forEach((digit,k) => {
    const v = y-wide/2+.09+k*(wide-.18)/7, five = digit>4, ones = digit%5;
    rod([x,v,z-h/2],[x,v,z+h/2],.006,16);
    const ball = (at,m) => limb([-1,-.45,.45,1].map(t => [x,v,at+t*.030]),[.012,.044,.044,.012],m,8);
    // One bead above the bar counts five when it is down; four below count one each when they are up.
    ball(z+(five ? .185 : .30),13);
    for (let i=0;i<4;i++) ball(z+(i<ones ? .085-i*.064 : -.125-(i-1)*.064),i<ones ? 13 : 1);
  });
  return w;
}
function candelabrum(kit, { x, y }) {
  const { limb } = kit;
  limb([[x,y,.855],[x,y,.875],[x,y,.90],[x,y,.98],[x,y,1.04],[x,y,1.12],[x,y,1.34],[x,y,1.40]],[.17,.16,.06,.028,.055,.024,.020,.040],16,14);
  candle(kit,x,y,1.42,.20);
  for (let k=0;k<4;k++) {
    const a = k*PI/2+PI/4, out = t => .215*sin(t*PI/2), up = t => 1.20-.11*sin(t*PI)+.13*t;
    limb(Array.from({ length:11 },(_,i) => { const t = i/10; return [x+out(t)*cos(a),y+out(t)*sin(a),up(t)]; }),Array(11).fill(.012),16,6);
    candle(kit,x+.215*cos(a),y+.215*sin(a),1.33,.17);
  }
}
export function furniture(kit) {
  wayOut(kit); frames(kit);
  for (const s of [-1,1]) { for (const y of piers) pier(kit,s,y); }
  for (const { s, y } of seats.places) seat(kit,s,y);
  for (const at of plinths) plinth(kit,at);
  abacus(kit,plinths[0]); candelabrum(kit,plinths[1]);
}
// The figure artists draw from: turned wood on round joints, on a low step. It is nobody. It looks along y, away from the
// door and into the mirrors, one hand raised as if it were about to speak.
export function layFigure({ quad, tri, limb }) {
  const ring = ([x,y,z,rx,ry], n) => Array.from({ length:n },(_,j) => [x+rx*cos(j*tau/n),y+ry*sin(j*tau/n),z]);
  // A turned shape: ovals, one above another.
  const turned = (rows, m, n = 14) => {
    const rings = rows.map(row => ring(row,n));
    for (let i=1;i<rings.length;i++) for (let j=0;j<n;j++) quad(rings[i-1][j],rings[i-1][(j+1)%n],rings[i][(j+1)%n],rings[i][j],m);
    for (const end of [rings[0],rings.at(-1)]) for (let j=1;j<n-1;j++) tri(end[0],end[j],end[j+1],m);
  };
  const egg = ([x,y,z], [a,b,c], m, n = 12) => turned(Array.from({ length:8 },(_,i) => { const t = -PI/2+PI*(.03+.94*i/7); return [x,y,z+c*sin(t),a*cos(t),b*cos(t)]; }),m,n);
  const joint = (at, r) => egg(at,[r,r,r],15,10);
  // One length of an arm or a leg: thickest a third of the way along.
  const bone = (a, b, r0, r1) => {
    const at = t => a.map((v,i) => v+(b[i]-v)*t), rows = [.05,.10,.30,.55,.80,.90,.95];
    limb(rows.map(at),rows.map(t => (r0+(r1-r0)*t)*(t<.07 || t>.93 ? .55 : t<.1 || t>.9 ? .86 : 1+.16*sin(PI*min(1,t*1.4)))),14,10);
  };
  const up = .13;
  turned([[0,0,0,.50,.50],[0,0,.03,.50,.50],[0,0,.04,.48,.48],[0,0,.10,.48,.48],[0,0,.115,.46,.46],[0,0,up,.45,.45]],12,32);
  turned([[0,0,.035,.507,.507],[0,0,.052,.507,.507]],16,32);
  const P = (x,y,z) => [x,y,z+up];
  // Trunk: hips, a ball for the waist, and the chest, which leans back over the standing leg.
  turned([[.012,0,.815,.060,.055],[.012,0,.845,.125,.085],[.010,0,.895,.150,.098],[.008,0,.950,.132,.088],[.006,0,.985,.085,.062]].map(([x,y,z,...r]) => [x,y,z+up,...r]),14,20);
  joint(P(.004,0,1.025),.064);
  turned([[0,0,1.062,.080,.060],[0,.004,1.10,.118,.082],[-.002,.008,1.20,.152,.104],[-.004,.008,1.30,.172,.108],[-.006,.002,1.375,.160,.092],[-.006,-.004,1.42,.095,.064],[-.006,-.006,1.435,.050,.042]].map(([x,y,z,...r]) => [x,y,z+up,...r]),14,18);
  limb([P(-.006,-.006,1.43),P(-.006,-.002,1.50)],[.034,.031],15,10); joint(P(-.006,0,1.485),.040);
  // The head: an egg, narrower at the chin, a little bowed and turned.
  turned([[.012,.026,1.492,.020,.022],[.012,.026,1.505,.046,.050],[.010,.022,1.545,.068,.078],[.006,.014,1.60,.082,.097],[.002,.006,1.655,.083,.101],[-.002,0,1.70,.066,.084],[-.004,-.002,1.728,.038,.050],[-.004,-.002,1.738,.010,.014]].map(([x,y,z,...r]) => [x,y,z+up,...r]),14,20);
  // Legs: the left one stands, the right one rests.
  for (const [hip,knee,ankle] of [[[-.078,0,.835],[-.082,.018,.475],[-.080,-.012,.085]],[[.102,.004,.832],[.138,.075,.478],[.160,.012,.085]]]) {
    joint(P(...hip),.062); bone(P(...hip),P(...knee),.070,.050); joint(P(...knee),.050); bone(P(...knee),P(...ankle),.050,.032); joint(P(...ankle),.034);
    egg(P(ankle[0]+(ankle[0]>0 ? .012 : -.004),ankle[1]+.062,.034),[.042,.112,.034],14);
  }
  // Arms: one hangs, the other hand comes up before the chest.
  for (const [shoulder,elbow,wrist,palm,tip] of [
    [[-.200,0,1.360],[-.262,-.030,1.085],[-.262,.045,.835],[-.258,.062,.765],[-.252,.082,.690]],
    [[.190,0,1.360],[.272,.030,1.105],[.140,.200,1.225],[.104,.232,1.272],[.072,.246,1.335]]]) {
    joint(P(...shoulder),.052); bone(P(...shoulder),P(...elbow),.046,.036); joint(P(...elbow),.038); bone(P(...elbow),P(...wrist),.037,.025); joint(P(...wrist),.026);
    limb([P(...wrist),P(...palm),P(...palm.map((v,i) => (v+tip[i])/2)),P(...tip)],[.016,.036,.030,.008],14,9);
  }
}

// --- Shaders ---
const lens = `
uniform vec4 eye;
uniform float stature, lift, lit, clockTime;
uniform vec2 scale;
vec4 seen(vec3 world) {
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  return vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
// The light, the same for the room and for what stands in it. Moonlight comes down through a strip of glass along the
// crown of the vault and lies in panes on the floor. The candles stand in pairs on the piers.
const light = `
const float W=${number(W)}, H=${number(H)}, S=${number(S)}, E=${number(E)}, bay=2.75;
const vec3 moon=vec3(.52,.67,1.), warm=vec3(1.,.62,.30), dusk=vec3(.020,.030,.062);
const vec3 kept=vec3(.74,.80,.86);
float squared(float v) { return v*v; }
float moonlit(vec3 p) {
  float x=p.x-.17*(H+W-p.z), y=p.y+.11*(H+W-p.z);
  float pane=(1.-smoothstep(.50,.74,abs(x)))*smoothstep(.03,.11,abs(fract(y/.6875)-.5))*smoothstep(.02,.07,abs(x));
  return pane*smoothstep(S,S+1.2,p.y);
}
vec3 candles(vec3 p, vec3 n) {
  const float at[4]=float[4](${piers.map(number).join(",")});
  float sum=0.;
  for (int i=0;i<9;i++) {
    vec3 c=i<8 ? vec3(float(i&1)*2.-1.,at[i>>1],${number(wick)})*vec3(${number(stand)},1.,1.) : vec3(${number(plinths[1].x)},0.,1.62);
    vec3 to=c-p;
    float far=dot(to,to), beat=.95+.05*sin(clockTime*(2.1+.37*float(i))+float(i)*2.);
    sum+=max(0.,.30+.70*dot(n,to*inversesqrt(far)))*beat/(.10+far);
  }
  return warm*sum*.30*lit;
}`;
const cover = `#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`;
const shell = `#version 300 es
precision highp float;
${lens}
${light}
uniform vec2 extent;
uniform highp int turns;
out vec4 color;
float hash(vec2 p) { p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p) { return .55*noise(p)+.28*noise(p*2.1+7.)+.17*noise(p*4.3+19.); }
float line(float v, float wide, float soft) { return 1.-smoothstep(wide,wide+soft,abs(v)); }
${throughGlass}
// How far inside an arched mirror a point is, or below 0 outside it.
float arch(vec2 q, float half_, float foot, float spring) {
  return q.y>spring ? half_-length(vec2(q.x,q.y-spring)) : min(half_-abs(q.x),q.y-foot);
}
vec3 flooring(vec3 p, float fine, out float glow) {
  // Oak laid in herringbone, dark with age and wax.
  vec2 q=p.xy/vec2(.42,.105);
  float column=floor(q.x), lean=mod(column,2.)*2.-1., slope=(fract(q.x)-.5)*lean*4., row=q.y+slope;
  float grain=noise(vec2(p.x*9.+column*5.,p.y*60.+slope*6.)), board=hash(vec2(column,floor(row)));
  float seam=max(line(fract(row)-.5+.5*sign(.5-fract(row)),.03,.02+fine*9.),line(fract(q.x)-.5+.5*sign(.5-fract(q.x)),.012,.01+fine*2.5))*(1.-smoothstep(.02,.08,fine));
  vec3 wood=mix(vec3(.115,.064,.040),vec3(.185,.105,.062),board*.75+.25*grain)*(1.-.45*seam);
  glow=0.;
  vec3 n=vec3(0.,0.,1.);
  return wood*(moon*.74+candles(p,n)*1.9+moon*moonlit(p)*4.6);
}
// The night behind the glass, and thin cloud lit by the moon going over.
vec3 heavenly(vec3 d) {
  vec3 e=normalize(d);
  float veil=smoothstep(.46,.88,cloud(e.xy/(e.z+.35)*2.6+vec2(clockTime*.010,-clockTime*.006)+3.));
  return aloft(d,2./(extent.y*scale.y))*1.55*(1.-.55*veil)+vec3(.030,.052,.120)+vec3(.115,.170,.300)*veil;
}
vec3 vault(vec3 p, vec3 d, out float glow) {
  float a=atan(p.x,p.z-H), y=p.y/bay+.5, near=abs(fract(y)-.5)*bay;
  vec3 n=vec3(-sin(a),0.,-cos(a));
  // Blue plaster in deep coffers, between ribs that stand on the piers.
  vec3 rgb=vec3(.070,.098,.190)*(.86+.28*cloud(vec2(a*5.,p.y*1.7)));
  float around=abs(fract(a*2.2918+.5)-.5)/2.2918*W, coffer=min(min(abs(near-.17),abs(near-1.25)),around);
  rgb*=1.-.35*line(coffer,.05,.03);
  rgb=mix(rgb,vec3(.40,.45,.55),line(coffer,.010,.012)*.62);
  rgb=mix(rgb,vec3(.115,.140,.215),line(near,.115,.01)); rgb=mix(rgb,vec3(.46,.50,.58),line(abs(near)-.120,.012,.010)*.8);
  rgb*=moon*.74+candles(p,n)*2.6;
  glow=0.;
  // The strip of glass, and the night behind it.
  float wide=abs(a)*W;
  if (wide<.60) {
    vec3 night=heavenly(d);
    float bar=max(line(abs(fract(p.y/.6875)-.5)-.5,.022,.02),line(wide,.018,.012));
    rgb=mix(night,vec3(.05,.065,.10),bar);
    glow=clamp(.10+night.g*.5,0.,.6)*(1.-bar);
  }
  rgb=mix(rgb,vec3(.42,.47,.57)*.55,line(wide-.62,.035,.01));
  return rgb;
}
// A wall, given along it and up. along is 0 in the middle of a bay.
vec3 panelled(vec3 p, vec3 n, float along, float z) {
  vec3 blue=vec3(.215,.240,.315)*(.90+.2*noise(vec2(along*7.,z*5.)));
  float low=.42, u=abs(along);
  vec3 rgb=blue;
  if (z<low+.02) rgb=vec3(.120,.068,.042)*(.8+.4*noise(vec2(along*46.,z*4.)));
  float mould=max(line(z-low,.018,.008),line(z-.115,.012,.006));
  mould=max(mould,line(z-(H-.05),.05,.01));
  mould=max(mould,line(z-(H-.17),.012,.006));
  rgb=mix(rgb,vec3(.50,.55,.64),mould*.85);
  rgb*=.72+.28*smoothstep(0.,.10,abs(z-(H-.11)));
  return rgb*(moon*(.50+.14*z/H)+candles(p,n)*2.3+moon*moonlit(p)*.35);
}
vec3 gable(vec3 p, vec3 d, bool far, out float glow) {
  vec3 n=vec3(0.,far ? -1. : 1.,0.);
  vec3 rgb=panelled(p,n,p.x,p.z);
  glow=0.;
  // Through the door: only the warmth of the gallery, behind whatever stands in the opening.
  if (!far && (p.z<${number(door.spring)} ? abs(p.x)<${number(door.half)} : length(vec2(p.x,p.z-${number(door.spring)}))<${number(door.half)})) { glow=.08; return vec3(.40,.27,.14); }
  if (p.z>H) {
    rgb=vec3(.085,.115,.205)*(.9+.2*cloud(p.xz*2.))*(moon*.85+candles(p,n)*1.8);
    float r=length(vec2(p.x,p.z-H));
    rgb=mix(rgb,vec3(.30,.35,.45),line(r-W+.16,.03,.01)*.7);
  }
  if (far) {
    // A round window over the mirrors, and the moon in the middle of it, wherever one stands.
    vec2 q=vec2(p.x,p.z-4.62);
    float r=length(q), az=atan(q.x,q.y);
    if (r<.86) {
      float disc=1.-smoothstep(.325,.340,r), sea=cloud(q*7.+2.);
      vec3 night=heavenly(d)+moon*(.36*exp(-r*3.4)+.20*exp(-pow(abs(r-.44)*13.,2.)));
      night=mix(night,vec3(.93,.96,1.)*(.80+.22*smoothstep(.35,.62,sea)),disc);
      float bar=max(line(r-.50,.012,.010),line(abs(fract(az*1.2732+.5)-.5)*.7854*r,.010,.010)*step(.50,r));
      float edge=line(r-.83,.045,.012);
      rgb=mix(mix(night,vec3(.040,.052,.085),bar),vec3(.42,.47,.57)*.72,edge);
      glow=(disc*.85+.12)*(1.-max(bar,edge));
    }
  }
  return rgb;
}
void main() {
  vec2 ndc=gl_FragCoord.xy/extent*2.-1.;
  float t=0., glow=0., own=1.;
  vec3 p=vec3(eye.xy,stature), d=vec3(eye.zw+vec2(eye.w,-eye.z)*ndc.x/scale.x,(ndc.y-lift)/scale.y), tint=vec3(1.), veil=vec3(0.), rgb=dusk;
  d+=(1.-step(vec3(1e-5),abs(d)))*1e-5;
  float fine=2./(extent.y*scale.y);
  for (int i=0;i<=turns;i++) {
    // The nearest of floor, sides, ends and vault.
    float down=d.z<0. ? -p.z/d.z : 1e6, across=(sign(d.x)*W-p.x)/d.x, along=((d.y>0. ? E : S)-p.y)/d.y;
    bool high=p.z+d.z*across>H;
    if (high) {
      float a=dot(d.xz,d.xz), b=p.x*d.x+(p.z-H)*d.z, c=p.x*p.x+(p.z-H)*(p.z-H)-W*W;
      across=(-b+sqrt(max(0.,b*b-a*c)))/a;
    }
    float far=min(down,min(across,along));
    vec3 q=p+d*far;
    t+=far;
    float inside=-1.;
    vec2 on;
    if (far==across && !high) { on=vec2((fract(q.y/bay+.5)-.5)*bay,q.z); inside=abs(q.y)<6.8 ? arch(on,${number(side.half)},${number(side.foot)},${number(side.spring)}) : -1.; }
    else if (far==along && d.y>0.) { on=vec2(abs(q.x)-${number(ends.at)},q.z); inside=arch(on,${number(ends.half)},${number(ends.foot)},${number(ends.spring)}); }
    if (inside<0.) {
      rgb=far==down ? flooring(q,fine*t/max(.12,abs(normalize(d).z)),glow) : far==along ? gable(q,d,d.y>0.,glow) : high ? vault(q,d,glow) : panelled(q,vec3(-sign(d.x),0.,0.),(fract(q.y/bay+.5)-.5)*bay,q.z);
      if (far==along && d.y<0.) t+=4.*step(q.z<${number(door.spring)} ? abs(q.x) : length(vec2(q.x,q.z-${number(door.spring)})),${number(door.half)});
      break;
    }
    // Old glass: blackened at the rim, with a breath of blue all over.
    float spots=smoothstep(.46,.92,.52*cloud(q.yz*vec2(5.,4.)+q.x*3.)+.70*exp(-inside*8.)), bevel=line(inside-.055,.006,.004);
    vec3 keep=kept*(1.-.55*spots)*(1.-.4*bevel);
    veil+=tint*(vec3(.010,.015,.028)+vec3(.030,.036,.050)*spots+vec3(.09,.12,.18)*bevel);
    tint*=keep;
    own*=.72;
    if (far==along) d.y=-d.y; else d.x=-d.x;
    p=q+d*1e-4;
  }
  color=vec4(mix(dusk,rgb,own)*mix(vec3(1.),tint/max(own,.01),step(own,.99))*1.+veil,glow*own);
  gl_FragDepth=clamp(.5*(t*1.002-.1)/t+.5,0.,.99999);
}`;
// What stands in the room, here or behind a mirror. place: how x and y are turned and moved. fade: what is left of it there.
const solid = [`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 normal;
${lens}
uniform vec4 place;
uniform float nearer;
out vec3 world;
out vec3 home;
out vec3 facing;
flat out int material;
void main() {
  material=int(point.w);
  home=point.xyz*.001;
  world=vec3(home.xy*place.xz+place.yw,home.z);
  facing=normal.xyz;
  gl_Position=seen(world);
  // nearer: how many metres nearer it is counted when two things are weighed against each other.
  if (nearer>0.) { float before=max(.2,gl_Position.w-nearer); gl_Position.z=(before*1.002-.1)/before*gl_Position.w; }
}`,`#version 300 es
precision highp float;
${lens}
${light}
in vec3 world;
in vec3 home;
in vec3 facing;
flat in int material;
uniform vec4 place;
uniform vec3 origin;
uniform float fade, ghost;
out vec4 color;
void main() {
  // The light is where the thing itself stands; the eye looks at its image.
  vec3 turn=vec3(place.xz,1.), at=home+origin, n=normalize(facing), view=normalize(vec3(eye.xy,stature)-world)*turn;
  if (dot(n,view)<0.) n=-n;
  float along=(home.x*1.3-home.y)*95.+sin(home.z*7.+home.x*9.)*1.7, grain=.5+.5*sin(along)*(1.-smoothstep(.5,2.2,fwidth(along)));
  vec3 base=material==0 ? vec3(.62,.44,.22) : material==1 ? vec3(.44,.46,.52) : material==2 ? vec3(.085,.110,.180) : material==12 ? vec3(.155,.088,.054)*(.86+.24*grain) : material==13 ? vec3(.46,.13,.16) :
    material==14 ? vec3(.74,.54,.36)*(.97+.035*sin(home.x*41.+home.y*23.+sin(home.z*5.+home.x*8.)*2.4)) : material==15 ? vec3(.44,.28,.17) : material==16 ? vec3(.62,.66,.74) : material==17 ? vec3(.86,.80,.70) : material==20 ? vec3(.085,.120,.235) : vec3(.3);
  float up=n.z*.5+.5, graze=squared(squared(max(0.,1.-max(0.,dot(n,view)))));
  vec3 lights=moon*(.34+.42*up)+candles(at,n)*1.7+moon*moonlit(at+vec3(0.,0.,.02))*max(0.,n.z*.8+n.x*-.2)*2.4;
  // The moon in the round window falls on whatever faces the end of the hall, and edges the rest.
  vec3 window=normalize(vec3(0.,E,4.62)-at);
  lights+=moon*(.42*max(0.,dot(n,window))+.35*graze);
  // The figure stands in moonlight of its own.
  float near=exp(-dot(at.xy-vec2(${number(figure.x)},${number(figure.y)}),at.xy-vec2(${number(figure.x)},${number(figure.y)}))*.9);
  lights+=vec3(.72,.82,1.)*near*(.30+.55*max(0.,dot(n,normalize(vec3(-.45,-.55,.70))))+.45*max(0.,dot(n,normalize(vec3(.35,.75,.55)))));
  vec3 rgb=base*lights, r=reflect(-view,n);
  vec3 given=mix(vec3(.030,.040,.080),vec3(.20,.27,.46),smoothstep(.35,.95,r.z))+warm*lit*.42*exp(-squared((r.z-.05)*4.))*(.4+.6*abs(r.x))+moon*pow(max(0.,dot(r,window)),40.)*.9;
  if (material==16 || material==0) rgb=rgb*.45+given*base*1.25;
  if (material==12 || material==14 || material==2 || material==13) rgb+=given*(.045+.30*graze);
  if (material==20) rgb+=moon*.035*graze+base*.10;
  float glow=0.;
  if (material==5) {
    // Lamplight behind old glass, warmest at the height of the gallery's lamps.
    float lamp=exp(-1.1*squared(home.z-1.9)-.9*home.x*home.x);
    rgb=vec3(1.,.70,.38)*(.16+.52*lamp)*(.94+.06*sin(home.x*31.+sin(home.z*17.)*1.5)); glow=.16*lamp;
  }
  if (material==17) rgb+=warm*lit*.34*smoothstep(.0,.25,fract(home.z*2.));
  if (material==18) { rgb=mix(vec3(1.,.70,.34),vec3(1.,.95,.80),.6)*(.25+.95*lit); glow=.95*lit; }
  color=vec4(mix(dusk,rgb,fade)*mix(vec3(1.),vec3(.90,.97,1.05),1.-fade),glow*fade);
  color=vec4(color.rgb*ghost,ghost);
  if (ghost>.99) color.a=glow*fade;
}`];
// The names over the two mirrors, and what is written there in light. sheet: which row of how many, and how far along the hall.
const plate = [`#version 300 es
${lens}
uniform vec4 where;
uniform vec3 sheet;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 q=(uv*2.-1.)*where.zw;
  uv.y=(uv.y+sheet.y-1.-sheet.x)/sheet.y;
  gl_Position=seen(vec3(where.x+q.x,sheet.z,where.y+q.y));
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D engraving;
uniform float lit, shown;
out vec4 color;
void main() { vec4 ink=texture(engraving,vec2(uv.x,1.-uv.y))*shown; color=vec4(ink.rgb*(.55+.45*lit),ink.a); }`];
// A column of light in the glass: brightest along its middle and at its top, and gone at its edges.
const column = [`#version 300 es
${lens}
uniform vec4 where;
out vec2 at;
void main() {
  // where: its middle, half its breadth, its foot and its height. at: across it from -1 to 1 with its halo about twice that, and metres below its top.
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  at=vec2(q.x*4.-2.,(1.-q.y)*(where.w+.12)-.12);
  gl_Position=seen(vec3(where.x+at.x*where.y,${number(columns.y)},where.z+where.w-at.y));
}`,`#version 300 es
precision highp float;
in vec2 at;
uniform vec4 where;
uniform float strength, clockTime;
out vec4 color;
void main() {
  float u=abs(at.x), body=(1.-smoothstep(.82,1.,u))*step(0.,at.y), round=sqrt(max(0.,1.-u*u)), up=1.-clamp(at.y/max(.001,where.w),0.,1.);
  float light=body*(.20+.62*round)*(.50+.50*up)*(.96+.04*sin(at.y*5.-clockTime*.7+where.x*9.));
  light+=body*.75*exp(-at.y*22.);
  float fall=max(0.,1.-u*.5);
  light+=.16*fall*fall*(at.y<0. ? 1.+at.y/.12 : 1.)*(1.-body);
  light*=strength;
  color=vec4(vec3(.56,.76,1.)*light,light*.35);
}`];
// Fine lines of light in the glass: always as thin as they can be drawn, and no thinner.
const thread = [`#version 300 es
${lens}
uniform vec3 from, to;
uniform float wide;
uniform vec2 extent;
out vec2 uv;
void main() {
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec4 a=seen(from), b=seen(to), c=uv.y<0. ? a : b;
  vec2 way=normalize((b.xy/b.w-a.xy/a.w)*extent+1e-5), off=vec2(-way.y,way.x);
  float px=max(1.6,wide*scale.y*extent.y*.5/c.w);
  // The images hang where these lines do. Counted as a little nearer, the lines are seen before them, and still behind the frame.
  float before=max(.2,c.w-.45);
  gl_Position=c;
  gl_Position.z=(before*1.002-.1)/before*c.w;
  gl_Position.xy+=off*uv.x*px*2./extent*c.w;
}`,`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 tone;
uniform float dashes;
out vec4 color;
void main() {
  float ink=1.-smoothstep(.35,1.,abs(uv.x));
  if (dashes>0.) ink*=smoothstep(.10,.18,abs(fract((uv.y*.5+.5)*dashes)-.5));
  color=vec4(tone*ink,ink*.25*max(tone.r,tone.b));
}`];
export const glassSources = [[cover,shell],solid,plate,thread,column];

function engraved() {
  const sheet = Object.assign(document.createElement("canvas"),{ width:1024, height:352 }), pen = sheet.getContext("2d");
  // An older browser draws the plates with square corners.
  const frame = (x, y, w, h, corner) => { pen.beginPath(); if (pen.roundRect) pen.roundRect(x,y,w,h,corner); else pen.rect(x,y,w,h); };
  names.forEach((name,k) => {
    const y = k*176;
    pen.fillStyle = "#0d1526"; pen.strokeStyle = "#aeb8c9"; pen.lineWidth = 5;
    frame(8,y+8,1008,160,22); pen.fill(); pen.stroke();
    pen.lineWidth = 1.5; frame(20,y+20,984,136,14); pen.stroke();
    pen.fillStyle = "#e3eaf6"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.font = "500 98px Newsreader, Georgia, 'Times New Roman', serif";
    pen.fillText(name,512,y+94);
  });
  return sheet;
}

// What is written in light: a row for each mirror's miss, or for how many answers it gave, and a row for the numbers of its
// three columns. A row is as broad as a mirror's three columns ask.
const rows = 4, broad = { across:1.86, high:1.86/1024*256 };
function letter(sheet, { misses, crowded }) {
  const pen = sheet.getContext("2d"), say = (text, x, y, size, small) => { pen.font = (small ? "600 " : "500 ")+size+"px "+(small ? "Inter, system-ui, sans-serif" : "Newsreader, Georgia, 'Times New Roman', serif"); pen.fillText(text,x,y); };
  sheet.width = 1024; sheet.height = rows*256;
  pen.fillStyle = "#dfe9fb"; pen.textAlign = "center"; pen.textBaseline = "middle";
  [crowd.model,crowd.ai].forEach((counts,k) => {
    say(crowded ? counts.reduce((a,b) => a+b)+" answers" : misses[k].toFixed(2)+" points out",512,k*256+128,136);
    counts.forEach((count,i) => {
      const x = 512+(i-1)*columns.apart/broad.across*1024;
      say(count,x,(k+2)*256+88,164); say(bands[i],x,(k+2)*256+212,54,true);
    });
  });
}

// --- The pass ---
const engravingUnit = 19;
const pale = [.66,.82,1.], amber = [.66,.45,.22];
const smooth = t => { const k = max(0,min(1,t)); return k*k*(3-2*k); };
const ease = (now, to, dt, rate) => now+(to-now)*(1-exp(-dt*rate));
const straight = [1,0,1,0], turnedBy = k => k%2 ? [-1,2*W*k,1,0] : [1,2*W*k,1,0], ended = ([a,b]) => [a,b,-1,2*E];
export function glassPass(gl) {
  const located = ([vertex,fragment], own) => {
    const program = compile(gl,vertex,fragment), at = { program };
    for (const name of ["eye","stature","lift","scale","lit","clockTime",...own]) at[name] = gl.getUniformLocation(program,name);
    return at;
  };
  const room = located(glassSources[0],["extent","turns","overhead"]), things = located(solid,["place","origin","fade","ghost","nearer"]), label = located(plate,["where","sheet","shown","engraving"]), beam = located(column,["where","strength"]), ray = located(thread,["from","to","wide","extent","tone","dashes"]);
  const bind = made => { gl.activeTexture(gl.TEXTURE0+engravingUnit); gl.bindTexture(gl.TEXTURE_2D,made); };
  function fill(made, sheet) {
    bind(made);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
  }
  const [engraving,writing] = [0,1].map(() => {
    const made = gl.createTexture();
    bind(made);
    for (const edge of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,edge,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    return made;
  });
  const sheet = document.createElement("canvas");
  fill(engraving,engraved());
  const keep = gl.getParameter(gl.ARRAY_BUFFER_BINDING), bare = gl.createVertexArray();
  const body = build => {
    const raw = meshed(build), made = gl.createVertexArray();
    gl.bindVertexArray(made);
    [[raw,4,gl.FLOAT,false],[creased(raw),4,gl.BYTE,true]].forEach(([data,size,type,whole],k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,type,whole,0,0);
    });
    return { made, corners:raw.length/4 };
  };
  const inside = body(furniture), wooden = body(layFigure);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,keep);
  // lit: how far the candles have come up. miss: how far out each guesser is as the glass shows it now, on its way to wanted.
  // crowd: 0 while the figure's images stand in the glass, 1 when the columns do. told: how far the writing has come up.
  const first = [steps[0].model,steps[0].ai];
  const state = { lit:0, miss:[...first], wanted:first, crowd:0, crowded:false, told:0, telling:false };
  let last = null;
  function common(set, { camera, zoom, lift, time }) {
    gl.useProgram(set.program);
    gl.uniform4f(set.eye,...camera.slice(0,4));
    gl.uniform1f(set.stature,camera[4]);
    gl.uniform1f(set.lift,lift);
    gl.uniform2f(set.scale,...zoom);
    gl.uniform1f(set.lit,state.lit);
    gl.uniform1f(set.clockTime,time);
  }
  function put({ made, corners }, place, fade, { origin = [0,0,0], ghost = 1, nearer = 0 } = {}) {
    gl.uniform4f(things.place,...place); gl.uniform1f(things.fade,fade); gl.uniform1f(things.ghost,ghost); gl.uniform1f(things.nearer,nearer); gl.uniform3f(things.origin,...origin);
    gl.bindVertexArray(made);
    gl.drawArrays(gl.TRIANGLES,0,corners);
  }
  const standing = [figure.x,figure.y,0];
  // The figure where it stands, seen straight or through so many side mirrors.
  const figureAt = (k, fade) => { const [a,b,c] = turnedBy(k); put(wooden,[a,a*figure.x+b,c,figure.y],fade,{ origin:standing }); };
  // A mirror's two images. Each is laid over what is behind it as one sheet: first how near it is, then its light.
  function doubled(k, fade, there) {
    const [a,b] = turnedBy(k);
    images(state.miss).forEach(({ x, y },i) => {
      const place = [a,a*x+b,-1,y], how = { origin:standing, ghost:.80*there, nearer:i%2*.7 };
      gl.colorMask(false,false,false,false); gl.disable(gl.BLEND);
      put(wooden,place,fade,how);
      gl.colorMask(true,true,true,true); gl.enable(gl.BLEND); gl.depthFunc(gl.LEQUAL);
      put(wooden,place,fade,how);
      gl.depthFunc(gl.LESS);
    });
  }
  function drawn(from, to, wide, tone, dashes = 0) {
    gl.uniform3f(ray.from,...from); gl.uniform3f(ray.to,...to); gl.uniform1f(ray.wide,wide); gl.uniform3f(ray.tone,...tone); gl.uniform1f(ray.dashes,dashes);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  // Whether any of the picture looks toward a wall: s is -1 for the west one and 1 for the east. The north one is the end.
  function faces({ angle, zoom }) {
    const half = Math.atan(1/zoom[0])+.02, toward = way => cos(angle-way) > -sin(half);
    return { side:s => toward(s*PI/2), end:toward(0) };
  }
  // How far apart the images stand, and how far apart always guessing the average would put them.
  function spans(there) {
    const y = E+beyond, z = 2.13, even = parted(always), [near,far] = [pale,amber].map(tone => tone.map(c => c*there));
    state.miss.forEach((miss,k) => {
      const x = (k*2-1)*ends.at, wide = parted(miss);
      drawn([x-wide,y,z],[x+wide,y,z],.007,near);
      for (const s of [-1,1]) { drawn([x+s*wide,y,z-.16],[x+s*wide,y,z],.007,near); drawn([x+s*even,y,.13],[x+s*even,y,z+.10],.004,far); }
    });
  }
  // Each place of the three columns in both mirrors: where it stands, how many it is for, and how many the people themselves were.
  const stands = [crowd.model,crowd.ai].flatMap((counts,k) => counts.map((count,i) => ({ x:(k*2-1)*columns.at+(i-1)*columns.apart, count, people:crowd.people[i] })));
  function marks(there) {
    const { half, foot, tall, y } = columns, tone = amber.map(c => c*1.5*there);
    for (const { x, people } of stands) {
      const z = foot+people*tall;
      drawn([x-half*1.35,y,z],[x+half*1.35,y,z],.012,tone);
      for (const s of [-1,1]) drawn([x+s*half*1.35,y,foot],[x+s*half*1.35,y,z],.004,tone.map(c => c*.55),people*tall/.09);
    }
  }
  // One row of a sheet, hung upright across the hall. at: its middle, and half its breadth and height.
  function row(made, k, of, y, at, shown) {
    bind(made);
    gl.uniform4f(label.where,...at); gl.uniform3f(label.sheet,k,of,y); gl.uniform1f(label.shown,shown);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  // The guessers are told so much, from 0 to 3, and either the images or the columns stand in the glass.
  function change(k, crowded) {
    state.wanted = [steps[k].model,steps[k].ai];
    state.crowded = crowded;
    letter(sheet,{ misses:state.wanted, crowded }); fill(writing,sheet);
    state.told = 0;
    state.telling = true;
  }
  // The furniture and the figure, and behind the mirrors that the picture looks toward, the room again. there: how strongly the images show.
  function furnished(shot, deep, there) {
    put(inside,straight,1); figureAt(0,1);
    const look = faces(shot), sides = [-1,1].filter(look.side), further = deep ? sides : [];
    for (const k of sides) { put(inside,turnedBy(k),.72); figureAt(k,.72); }
    if (look.end) put(inside,ended(straight),.72);
    for (const k of further) { put(inside,turnedBy(2*k),.50); figureAt(2*k,.50); if (look.end) put(inside,ended(turnedBy(k)),.50); }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    if (look.end && there>.02) { doubled(0,.88,there); for (const k of further) doubled(k,.62,there); }
  }
  // The names, what is written over them, and the numbers under the columns.
  function written(shot, risen) {
    const half = broad.across/2, tall = broad.high/2;
    common(label,shot);
    gl.uniform1i(label.engraving,engravingUnit);
    for (const k of [0,1]) {
      const s = k*2-1, x = s*ends.at;
      row(engraving,k,2,E-.10,[x,3.38,1.12,.193],1);
      if (state.told>.01) row(writing,k,rows,E-.10,[x,3.74,half*.8,tall*.8],state.told);
      if (risen>.01) row(writing,k+2,rows,columns.y,[s*columns.at,columns.foot-.05-tall,half,tall],risen);
    }
  }
  function risenColumns(shot, risen) {
    common(beam,shot);
    gl.uniform1f(beam.strength,risen);
    for (const { x, count } of stands) if (count) { gl.uniform4f(beam.where,x,columns.half,columns.foot,count*columns.tall*risen); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }
  }
  function step(dt) {
    state.lit = ease(state.lit,1,dt,.7);
    state.miss = state.miss.map((miss,k) => ease(miss,state.wanted[k],dt,2));
    state.crowd += max(-dt*.7,min(dt*.7,state.crowded-state.crowd));
    state.told = ease(state.told,state.telling ? 1 : 0,dt,1.8);
  }
  return {
    state,
    // The images move to the misses of a step.
    tell:k => change(k,false),
    // The three columns take the images' place in the glass, as they were after a step.
    gather:k => change(k,true),
    // Everything under way is done with at once, for somebody who asked for less motion or has stopped the clock.
    finish() { state.lit = 1; state.told = +state.telling; state.miss = [...state.wanted]; state.crowd = +state.crowded; },
    // How strongly the finishing pass mirrors the room in its waxed floor.
    sheen:.46,
    enter(calm) { Object.assign(state,{ lit:calm ? 1 : .25, miss:[...first], wanted:first, crowd:0, crowded:false, told:0, telling:false }); last = null; },
    draw(shot, target, deep) {
      const { time, w, h } = shot, dt = last === null ? 0 : max(0,min(.15,time-last));
      last = time;
      step(dt);
      // The images fade before the columns rise, and the other way round.
      const there = 1-smooth(state.crowd*2), risen = smooth(state.crowd*2-1);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,w,h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.ALWAYS);
      common(room,shot);
      gl.uniform2f(room.extent,w,h); gl.uniform1i(room.turns,deep ? 3 : 2); gl.uniform1i(room.overhead,overheadUnit);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.depthFunc(gl.LESS);
      common(things,shot);
      furnished(shot,deep,there);
      gl.depthMask(false);
      gl.bindVertexArray(bare);
      written(shot,risen);
      gl.blendFunc(gl.ONE,gl.ONE);
      if (risen>.01) risenColumns(shot,risen);
      common(ray,shot);
      gl.uniform2f(ray.extent,w,h);
      if (there>.02) spans(there);
      if (risen>.01) marks(risen);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
}
