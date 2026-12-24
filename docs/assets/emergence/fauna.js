// The garden's night life: a peacock, tree frogs, moon moths and the fireflies' common time. Models and
// timing only; pond.js poses, lights and draws them with the rest.
import { builder, stations, spine } from "./mesh.js?v=e566d5f341";
const { sin, cos, PI, hypot, min, max, floor, abs } = Math;
const tau = PI*2;
const smooth = v => { const t = max(0,min(1,v)); return t*t*(3-2*t); };
const lift = v => { const t = max(0,min(1,v)); return t*t*t*(t*(6*t-15)+10); };

// Fireflies that nudge one another's clocks (Kuramoto's model). They start out of step, fall in within a
// minute, flash together for a while, and are scattered again. Worked out once for the whole loop, so any
// moment of it can be asked for.
export const swarm = 60, chorus = 96;
const tick = .1, held = 70;
let table;
function clocks() {
  if (table) return table;
  const steps = Math.round(chorus/tick), phase = new Float64Array(swarm), first = new Float64Array(swarm), pace = new Float64Array(swarm);
  let seed = 7;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  for (let i=0;i<swarm;i++) { phase[i] = first[i] = random(); pace[i] = .42*(1+.10*(random()+random()-1)); }
  table = new Float32Array((steps+1)*swarm);
  for (let k=0;k<=steps;k++) {
    const t = k*tick;
    let x = 0, y = 0;
    for (let i=0;i<swarm;i++) { table[k*swarm+i] = phase[i]; x += cos(phase[i]*tau); y += sin(phase[i]*tau); }
    const r = hypot(x,y)/swarm, mean = Math.atan2(y,x), pull = .10*smooth((t-6)/24);
    for (let i=0;i<swarm;i++) phase[i] += tick*(pace[i]+pull*r*sin(mean-phase[i]*tau));
  }
  // From here on each drifts back to where it began, a whole number of turns later.
  for (let i=0;i<swarm;i++) {
    const last = table[steps*swarm+i], home = first[i]+Math.round(last-first[i]);
    for (let k=Math.round(held/tick);k<=steps;k++) table[k*swarm+i] += (home-last)*smooth((k*tick-held)/(chorus-held));
  }
  return table;
}
// Where firefly i is in its own beat at time t, from 0 to 1: it flashes at 0.
export function beat(i, t) {
  const list = clocks(), at = (t%chorus+chorus)%chorus/tick, k = min(floor(at),list.length/swarm-2), a = list[k*swarm+i];
  const v = a+(list[(k+1)*swarm+i]-a)*(at-k);
  return v-floor(v);
}

// Three tree frogs call in turn, never over one another, then rest. The count of calls so far tells whose
// turn it is; puff is how full frog i's throat is.
const bout = 15, singing = 8.1, turn = .3;
export function croaks(t) {
  const n = floor(t/bout), s = t-n*bout, per = Math.round(singing/turn);
  return n*per+min(per,floor(s/turn)+1);
}
export const caller = count => (count-1)%3;
export function puff(i, t) {
  const s = t-floor(t/bout)*bout-i*turn, k = floor(s/(3*turn)), u = s-k*3*turn;
  if (s<0 || k*3+i>=singing/turn) return 0;
  return smooth(u/.09)*(1-smooth((u-.12)/.34));
}

// The peacock's train is shut for a while, then it is raised and held.
export function train(t) {
  const u = t/52-floor(t/52);
  return lift((u-.24)/.07)*(1-lift((u-.86)/.09));
}

const thin = a => [cos(a),sin(a)];
// A tube through points: [x, y, z, radius].
function tube(b, points, segments, material) {
  const n = points.length;
  b.loft(points.map((p,i) => {
    const q = points[min(n-1,i+1)], o = points[max(0,i-1)], d = [q[0]-o[0],q[1]-o[1],q[2]-o[2]], l = hypot(...d);
    const [x,y,z] = d.map(c => c/l), flat = hypot(x,y);
    const u = flat>.05 ? [-y/flat,x/flat,0] : [0,1,0], v = [y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]];
    return { c:p.slice(0,3), u:u.map(c => c*p[3]), v:v.map(c => c*p[3]) };
  }),segments,material);
}
// Forward is x, up is z, and the ground is at 0. Material 41 is plumage, 42 the train, 43 horn and quill.
// A corner of the train is given by how far out it is along its feather (tens count the rows), the
// feather's place in the fan and the distance from the quill; the vertex shader opens it.
export function peacock() {
  const b = builder();
  b.loft(spine(stations([[-.34,.02,.03,.50],[-.24,.075,.085,.51],[-.06,.125,.135,.52],[.10,.125,.14,.545],[.20,.09,.11,.60],[.25,.03,.05,.64]],17)),16,41);
  tube(b,stations([[.17,0,.60,.088],[.235,0,.70,.066],[.245,0,.82,.044],[.235,0,.94,.036],[.25,0,1.03,.036],[.285,0,1.075,.046],[.33,0,1.075,.032],[.35,0,1.068,.014]],22),12,41);
  tube(b,[[.335,0,1.072,.017],[.375,0,1.062,.011],[.405,0,1.040,.002]],7,43);
  for (const s of [-1,1]) {
    b.ellipsoid([.298,s*.036,1.085],[.010,.006,.010],32,4,7);
    // Legs, toes and folded wings.
    tube(b,[[-.02,s*.06,.44,.040],[-.035,s*.065,.30,.020],[.005,s*.07,.16,.011],[.0,s*.07,.02,.011]],7,43);
    for (const a of [-.5,0,.5]) tube(b,[[0,s*.07,.022,.010],[.05*cos(a),s*.07+.05*sin(a),.014,.008],[.10*cos(a),s*.07+.10*sin(a),.004,.002]],5,43);
    b.fin([[.16,s*.115,.62],[.02,s*.165,.62],[-.30,s*.10,.55]],[[.12,s*.10,.47],[-.06,s*.15,.45],[-.30,s*.10,.55]],.018,41,7,7);
  }
  // The crest: a fan of bare quills, each with a tuft.
  for (let j=-3;j<=3;j++) {
    const a = j*.17, x = .285-.05*cos(a*2)+.02, y = .075*sin(a*1.6), z = 1.115+.085*cos(a);
    tube(b,[[.285,0,1.11,.003],[x,y,z,.002]],3,43);
    b.ellipsoid([x,y,z+.006],[.010,.010,.012],41,3,5);
  }
  const data = Array.from(b.mesh());
  for (const [row,count,wide] of [[0,31,.074],[1,25,.066],[2,18,.058]]) for (let j=0;j<count;j++) {
    const a = (2*(j+.5)/count-1), rows = [0,.3,.62,.76,.90,1].map((t,k) => [t+10*row,[.006,.030,.042,.95*wide,wide,.45*wide][k]]);
    for (let k=1;k<rows.length;k++) for (const s of [-1,1]) {
      const [p,u] = rows[k-1], [q,v] = rows[k];
      const corners = [[p,a,0],[q,a,0],[q,a,s*v],[p,a,0],[q,a,s*v],[p,a,s*u]];
      for (const c of corners) data.push(...c,42,0,0,1);
    }
  }
  return new Float32Array(data);
}
// A frog sitting up. Material 44 is skin, 45 the throat that swells as it calls.
export function frog() {
  const b = builder();
  b.loft(spine(stations([[-.42,.05,.03,.10],[-.30,.17,.09,.15],[-.05,.25,.17,.23],[.18,.23,.16,.31],[.36,.19,.10,.35],[.46,.10,.045,.345],[.49,.02,.012,.34]],17)),14,44);
  b.ellipsoid([.26,0,.235],[.15,.15,.10],45,7,12);
  for (const s of [-1,1]) {
    b.ellipsoid([.285,s*.155,.425],[.062,.05,.058],44,6,9);
    b.ellipsoid([.305,s*.178,.432],[.040,.034,.040],46,5,8);
    tube(b,[[-.26,s*.15,.17,.08],[-.02,s*.31,.17,.075],[.10,s*.36,.10,.05],[-.14,s*.35,.045,.036],[-.26,s*.33,.03,.024]],8,44);
    for (const a of [-.35,.05,.45]) tube(b,[[-.24,s*.33,.026,.018],[-.24+.20*cos(a),s*(.33+.20*sin(a)),.016,.012],[-.24+.24*cos(a),s*(.33+.24*sin(a)),.018,.024]],5,44);
    tube(b,[[.20,s*.19,.22,.055],[.25,s*.27,.13,.036],[.29,s*.24,.03,.026]],7,44);
    for (const a of [-.5,.1,.7]) tube(b,[[.29,s*.24,.026,.016],[.29+.11*cos(a),s*(.24+.11*sin(a)),.014,.011],[.29+.14*cos(a),s*(.24+.14*sin(a)),.016,.021]],5,44);
  }
  return b.mesh();
}
// A moon moth: broad fore wings and hind wings drawn out into tails. 47 is wing, 48 fur.
export function moonMoth() {
  const b = builder();
  b.loft(spine(stations([[-.30,.03,.03,0],[-.16,.075,.07,0],[.02,.08,.085,.01],[.16,.075,.08,.015],[.25,.05,.05,.01],[.29,.008,.01,0]],12)),9,48);
  for (const s of [-1,1]) b.fin([[.24,s*.03,.03],[.36,s*.09,.05],[.42,s*.20,.05]],[[.21,s*.04,.03],[.27,s*.12,.05],[.42,s*.20,.05]],.004,48,4,5,thin);
  const data = Array.from(b.mesh());
  const outlines = [
    [[.06,.03],[.22,.05],[.42,.36],[.52,.70],[.50,.98],[.36,.86],[.10,.72],[-.06,.42],[-.04,.05]],
    [[-.02,.04],[-.02,.40],[-.16,.58],[-.36,.56],[-.52,.42],[-.78,.36],[-1.06,.44],[-1.26,.50],[-1.30,.40],[-1.10,.32],[-.80,.22],[-.56,.20],[-.38,.10],[-.16,.03]]];
  for (const s of [-1,1]) for (const [root,...rim] of outlines) for (let i=0;i<rim.length-1;i++)
    for (const [x,y] of [root,rim[i],rim[i+1]]) data.push(x,s*y,0,47,0,0,1);
  return new Float32Array(data);
}
// Lamps the moths circle: x, y, height of the light.
export const lights = [[-2.11,5.84,.95],[2.11,3.16,.95],[-2.2,12.7,.95],[2.2,16.1,.95],[-3.35,23.1,.6]];

// How each of them stands and moves (vertex shader), and its skin (fragment shader).
export const bearing = `
// A feather of the train: shut, it trails behind; raised, it stands in a fan that leans forward a little.
void feather(inout vec3 p, inout vec3 n, float open, float t) {
  float row=floor(p.x*.1), u=p.x-10.*row, a=p.y, reach=(row<.5 ? 1.34 : row<1.5 ? .98 : .66)*(1.-.10*a*a);
  float fan=a*(1.86-.10*row), shiver=.012*open*sin(t*31.+a*19.+row*2.);
  vec3 up=vec3(-.20+.05*row,sin(fan+shiver),cos(fan+shiver));
  vec3 back=vec3(-1.,a*(.13+.05*row),-.27+.035*row+.02*sin(a*40.));
  vec3 d=normalize(mix(back,up,open)), face=normalize(mix(vec3(-.25,0.,1.),vec3(1.,0.,.22),open));
  vec3 s=normalize(cross(face,d));
  vec3 root=vec3(-.27,.05*a,.545)+vec3(.0,0.,.035)*row;
  p=root+d*u*reach+s*p.z*mix(.62,1.,open)+face*(open*.16*u*u+.012*row);
  p.z=max(p.z,.02+.01*row);
  n=normalize(face-d*.25*u*open);
}`;
export const plumage = `
// An eye-spot in a peacock's train: each ring is a thin film of its own thickness, so its colour slides
// toward blue as it is seen more aslant.
vec4 ocellus(vec3 q, float aslant) {
  float row=floor(q.x*.1), t=q.x-10.*row, across=q.z;
  float wide=row<.5 ? .074 : row<1.5 ? .066 : .058, reach=row<.5 ? 1.34 : row<1.5 ? .98 : .66;
  vec2 e=vec2((t-.875)*reach,across)/wide;
  float r=length(e*vec2(.78,1.)), quill=(1.-smoothstep(.002,.0045,abs(across)));
  // Loose barbs below the eye, close-set around it.
  float barb=fract((t*reach-abs(across)*1.35)*46.), closeSet=(1.-smoothstep(1.02,1.35,r));
  float solid=max(closeSet,max(quill,step(barb,.62)*step(abs(across),.012+.055*t)));
  float slide=.30*aslant;
  vec3 c=mix(vec3(.20,.42,.10),vec3(.58,.46,.13),.5+.5*sin(t*reach*26.+abs(across)*30.));
  c=mix(c,vec3(.10,.52,.34),slide*1.6);
  vec3 bronze=mix(vec3(.62,.30,.09),vec3(.34,.46,.12),slide*2.), teal=mix(vec3(.02,.60,.62),vec3(.05,.34,.86),slide*2.2), dark=mix(vec3(.05,.03,.36),vec3(.16,.02,.34),slide*2.);
  c=mix(c,vec3(.50,.62,.16),(1.-smoothstep(1.04,1.12,r))); c=mix(c,bronze,(1.-smoothstep(.86,.93,r))); c=mix(c,teal,(1.-smoothstep(.53,.60,r)));
  // The dark heart has a notch at its foot.
  c=mix(c,dark,(1.-smoothstep(.30,.36,length((e-vec2(.06,0.))*vec2(.9,1.))+.22*(1.-smoothstep(-.35,.0,e.x))*(1.-smoothstep(.0,.22,abs(e.y))))));
  c=mix(c,vec3(.72,.62,.42),quill*step(r,3.)*(smoothstep(.5,.8,r)));
  return vec4(c,solid);
}
// A blue neck, a scaled bronze-green back and barred wings.
vec3 peacockSkin(vec3 p, float aslant) {
  vec2 g=vec2(p.x*24.,p.y*26.);
  g.x+=.5*mod(floor(g.y),2.);
  float scale1=(1.-smoothstep(.30,.52,length(fract(g)-.5)));
  vec3 neck=mix(vec3(.01,.20,.78),vec3(.02,.62,.74),smoothstep(.15,.75,aslant)), back=mix(vec3(.06,.34,.16),vec3(.52,.50,.12),scale1);
  vec3 c=mix(back,neck,smoothstep(.10,.22,p.x+.35*max(0.,p.z-.6)));
  float wing=smoothstep(.115,.13,abs(p.y))*step(p.z,.63)*step(p.x,.13);
  c=mix(c,mix(vec3(.10,.08,.07),vec3(.72,.62,.46),step(.5,fract((p.x*.8+p.z)*17.+.25*sin(p.x*60.)))),wing);
  // Bare white skin above and below the eye.
  float cheek=max((1.-smoothstep(.012,.020,length((p.xz-vec2(.292,1.108))*vec2(.6,1.6)))),(1.-smoothstep(.014,.022,length((p.xz-vec2(.300,1.060))*vec2(.7,1.3)))));
  return mix(c,vec3(.93,.93,.88),cheek*step(.012,abs(p.y)));
}
vec3 frogSkin(vec3 p, int who) {
  float under=(1.-smoothstep(.08,.20,p.z+.12*abs(p.y))), mask=(1.-smoothstep(.015,.035,abs(p.z-.36+.25*(.30-p.x))))*step(.12,abs(p.y))*step(p.x,.44);
  vec3 c=mix(who==1 ? vec3(.46,.54,.20) : vec3(.26,.66,.16),vec3(.93,.90,.72),under);
  c*=.80+.34*noise(p.xy*17.+float(who)*9.);
  return mix(c,vec3(.16,.09,.05),mask*.9);
}
// Pale green, a maroon edge to the fore wing, a soft eye on each wing, and scales that fade to the tails.
vec3 moonWing(vec2 p, out float thin1) {
  vec3 c=mix(vec3(.62,.92,.66),vec3(.86,.98,.80),smoothstep(.1,.9,length(p)));
  float vein=(1.-smoothstep(.03,.10,abs(fract(atan(p.x+.05,p.y+.02)*3.4)-.5)));
  c*=1.-.13*vein;
  c=mix(c,vec3(.95,.85,.60),.6*(1.-smoothstep(-1.2,-.7,p.x)));
  // The leading edge runs from the shoulder to the wing tip.
  c=mix(c,vec3(.42,.10,.22),(1.-smoothstep(.03,.055,abs(p.x-(.20+.42*p.y-.10*p.y*p.y))))*step(.0,p.x)*step(p.y,.95));
  for (int k=0;k<2;k++) {
    float d=length(p-(k==0 ? vec2(.22,.52) : vec2(-.24,.34)));
    c=mix(c,vec3(.30,.08,.16),(1.-smoothstep(.06,.075,d))); c=mix(c,vec3(.98,.86,.40),(1.-smoothstep(.042,.055,d))); c=mix(c,vec3(.75,.95,.95),(1.-smoothstep(.014,.024,d)));
  }
  thin1=.55;
  return c;
}`;
