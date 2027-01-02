// The chandelier before the museum's doors: gilt, green marble and cut crystal under the portico's middle beam. Five candles stand
// over ten, as the floors inside turn by fives. It is made by two rules that nobody steers: every garland hangs as a chain does,
// and each crystal of its bowl turns from the last by the golden angle, as a sunflower sets its seeds. The spirals that show from
// underneath are nobody's drawing. facade.js draws it, and portico.js says where it hangs and what it lights.
import { jeweller } from "./jeweller.js";
import { lustre } from "./portico.js";
const { cos, sin, PI, sqrt, abs, min, cosh, hypot } = Math, tau = 2*PI;
const gilt = 0, crystal = 1, flame = 2, wax = 3, marble = 4;

// Heights count down from the beam. r: how far out the candles stand. z: the dish under each.
export const tiers = [{ count:5, r:.52, z:-1.70, turn:PI/2 }, { count:10, r:.97, z:-2.44, turn:PI/2+PI/10 }];
const crown = { r:.29, z:-.94 }, hoop = { r:.62, z:-2.74 };
export const bowl = { r:.60, z:hoop.z-.05, deep:.44 };
const round = (r, a, z) => [r*cos(a),r*sin(a),z];
const arms = tiers.flatMap(({ count, r, z, turn }) => Array.from({ length:count },(_,k) => ({ r, z, a:turn+k*tau/count })));
const wick = .235;
export const candles = () => arms.map(({ r, z, a }) => round(r,a,z+wick));

// How far a chain hangs below the line between its ends, which lie so far apart, at a share t of the way. sag: how far in the middle.
export function hanging(wide, sag) {
  // A chain's shape is a hyperbolic cosine. How tight it is pulled is found by halving.
  let low = 1e-3, high = 60;
  for (let i=0;i<80;i++) { const k = (low+high)/2; if ((cosh(k)-1)/(2*k)*wide < sag) low = k; else high = k; }
  const k = low, a = wide/(2*k);
  return t => a*(cosh(k*(2*t-1))-cosh(k));
}
// The crystals of the bowl, from its middle outward: each has the same share of its breadth.
export function seeds(count = 233) {
  const golden = PI*(3-sqrt(5));
  return Array.from({ length:count },(_,i) => { const r = bowl.r*sqrt((i+.5)/count); return round(r,i*golden,bowl.z-bowl.deep*sqrt(1-(r/bowl.r)**2*.97)); });
}

// Whoever stands out in the court or on the stairs sees a plainer one.
export const plainFrom = (x, y) => hypot(x-lustre.x,y-lustre.y) > 8.5;
export function lustreMesh(plain = false) {
  const kit = jeweller([lustre.x,lustre.y,lustre.top],crystal,lustre.size,plain), { data, stone, tube, turned, strand } = kit;
  // The rose on the beam, and the chain.
  turned([0,0],[[.135,0],[.135,-.03],[.115,-.045],[.10,-.075],[.045,-.10],[.03,-.13],[0,-.135]],24,gilt);
  for (let i=0;i<11;i++) {
    const z = -.165-i*.064, turn = i*PI/2;
    tube(Array.from({ length:12 },(_,j) => { const a = j*tau/12, w = .026*cos(a); return [w*cos(turn),w*sin(turn),z+.046*sin(a)]; }),.0085,5,gilt,true);
  }
  stem(kit);
  // The crown: a gilded band, and ten plumes that curl out from it, each with a drop.
  banded(kit,crown.r,crown.z-.055,crown.z+.035,20);
  for (let k=0;k<20;k++) leaf(kit,k*tau/20,crown.r+.012,crown.z+.03,k%2 ? .15 : .25,k%2 ? .036 : .050);
  for (let k=0;k<10;k++) {
    const a = k*tau/10;
    tube([round(.05,a,crown.z-.02),round(crown.r-.01,a,crown.z-.015)],.008,5,gilt);
    const [x,y] = round(crown.r+.14,a,0);
    stone([x,y,crown.z+.13],.015,.085,6,.25,k);
  }
  for (const arm of arms) branch(kit,arm);
  // The hoop that the bowl hangs from, with a band of gilt between two wires and a fringe of prisms.
  banded(kit,hoop.r,hoop.z-.050,hoop.z+.050,40);
  for (let k=0;k<30;k++) leaf(kit,k*tau/30,hoop.r+.010,hoop.z+.05,k%3 ? .075 : .13,k%3 ? .030 : .042);
  for (let k=0;k<55;k++) {
    const [x,y] = round(hoop.r+.016,(k+.5)*tau/55,0), long = k%2 ? .085 : .125;
    stone([x,y,hoop.z-.066-long*.22],.0125,long,6,.22,k);
  }
  // Strings of crystal fall from the crown to the hoop, close at first and then wide, like a tent.
  for (let k=0;k<40;k++) {
    const a = (k+.5)*tau/40, from = crown.z-.045, drop = from-hoop.z-.04;
    strand(t => round(crown.r-.01+(hoop.r-crown.r)*t**2.3,a,from-drop*(1-(1-t)**1.25)),23,t => .0155+.0090*t);
  }
  garlands(kit);
  // The bowl.
  seeds().forEach(([x,y,z],i) => { const t = hypot(x,y)/bowl.r; stone([x,y,z],.032-.005*t,.085+.02*(1-t),6,.36,i*.7); });
  // Under it a gilded cone, and the last drop.
  const foot = bowl.z-bowl.deep;
  turned([0,0],[[0,foot-.145],[.030,foot-.135],[.045,foot-.110],[.030,foot-.085],[.060,foot-.065],[.080,foot-.035],[.050,foot-.010],[0,foot]],16,gilt);
  const end = (lustre.tip-lustre.top)/lustre.size, high = foot-.14-end;
  stone([0,0,end+high*.66],.058,high,10,.34);
  return new Float32Array(data);
}
// A band of green marble between two gilded mouldings, set with a row of gilded studs, as the front of the museum is.
function banded({ turned, tube }, r, low, high, studs) {
  const rim = z => tube(Array.from({ length:60 },(_,j) => round(r+.008,j*tau/60,z)),.011,7,gilt,true);
  turned([0,0],[[r,low],[r,high]],60,marble); turned([0,0],[[r-.012,high],[r-.012,low]],60,gilt); rim(low); rim(high);
  for (let k=0;k<studs;k++) { const [x,y] = round(r+.002,(k+.5)*tau/studs,0), size = (high-low)*.17; turned([x,y],[[0,(low+high)/2-size*1.5],[size,(low+high)/2-size*.6],[size,(low+high)/2+size*.6],[0,(low+high)/2+size*1.5]],6,gilt); }
}
// The stem: gilded collars, two vases of green marble and a great cut crystal between them.
function stem({ turned, stone }) {
  const collar = (z, r) => turned([0,0],[[.018,z-.05],[r*.55,z-.045],[r,z-.018],[r,z+.018],[r*.55,z+.045],[.018,z+.05]],18,gilt);
  turned([0,0],[[.018,-2.92],[.018,-.84]],8,gilt);
  for (const [z,r] of [[-.88,.060],[-1.36,.085],[-1.86,.100],[-2.34,.085],[-2.62,.13],[-2.86,.07]]) collar(z,r);
  for (const turn of [0,PI/10]) stone([0,0,-1.62],.115,.40,10,.5,turn);
  turned([0,0],[[.03,-1.31],[.05,-1.27],[.085,-1.16],[.080,-1.06],[.045,-.98],[.03,-.93]],20,marble);
  turned([0,0],[[.03,-2.29],[.065,-2.24],[.115,-2.12],[.105,-2.00],[.055,-1.92],[.03,-1.91]],20,marble);
}
// An arm: out of the stem, down and up again like a swan's neck, with a curl on its back. At its end a dish of crystal, hung
// with prisms, holds a candle.
function branch({ turned, tube, stone }, { r, z, a }) {
  const big = r>.7, k = big ? 1 : .8, c = cos(a), s = sin(a), out = (u, h) => [u*c,u*s,h], [x,y] = out(r,0);
  const P = [[.06,z-.02],[r*.34,z-.44*k],[r*1.06,z-.50*k],[r,z-.05]], at = t => { const q = 1-t, w = [q*q*q,3*q*q*t,3*q*t*t,t*t*t]; return [0,1].map(i => P.reduce((sum,p,j) => sum+w[j]*p[i],0)); };
  tube(Array.from({ length:15 },(_,i) => out(...at(i/14))),t => (.020-.009*t)*(big ? 1 : .85),7,gilt);
  const curl = (from, size, way) => { const [u,h] = at(from); tube(Array.from({ length:18 },(_,i) => { const t = i/17, b = t*6.6, q = size*(1-.82*t); return out(u+way*(size-q*cos(b)),h+q*sin(b)+size*.3*t); }),t => .0115-.006*t,5,gilt); };
  curl(.30,.085*k,1); curl(.62,.060*k,-1);
  // Leaves of gilt where it leaves the stem and where it turns.
  for (const t of [.12,.46,.80]) { const [u,h] = at(t); turned(out(u,h),[[0,h-.022],[.024*k,h-.008],[.024*k,h+.008],[0,h+.022]],8,gilt); }
  turned([x,y],[[.012,z-.065],[.030,z-.055],[.018,z-.035],[.034,z-.015]],10,gilt);
  for (let j=0;j<12;j++) {
    // The dish is cut in facets, as its stones are.
    const b = j*tau/12, rim = .098*k, [u,v] = [x+rim*cos(b),y+rim*sin(b)];
    stone([x+rim*.55*cos(b),y+rim*.55*sin(b),z-.004],.030*k,.030,5,.5,b);
    stone([u,v,z-.030],.0125,j%2 ? .070 : .100,6,.24,b);
  }
  turned([x,y],[[.020,z],[.034,z+.008],[.022,z+.025],[.026,z+.055],[.030,z+.060]],12,gilt);
  turned([x,y],[[.019,z+.055],[.019,z+wick-.030],[0,z+wick-.026]],10,wax);
  turned([x,y],[[0,z+wick-.030],[.016,z+wick-.012],[.0195,z+wick+.008],[.0145,z+wick+.038],[.006,z+wick+.066],[0,z+wick+.082]],10,flame);
}
// Strings of crystal from dish to dish: round the lower ring, round the upper one, and down from each upper dish to the two below it.
function garlands({ strand, stone }) {
  const place = ({ r, z, a }, off) => [...round(r-off,a,0).slice(0,2),z-.03], ends = [];
  const swing = (p, q, sag, count, size) => {
    const wide = hypot(q[0]-p[0],q[1]-p[1]), down = hanging(wide,sag), at = t => [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t+down(t)];
    strand(at,count,t => size*(.72+.5*(1-abs(2*t-1))));
    ends.push(at(.5));
  };
  let first = 0;
  for (const { count } of tiers) {
    const own = arms.slice(first,first+count);
    own.forEach((arm,i) => swing(place(arm,-.06),place(own[(i+1)%count],-.06),count>5 ? .17 : .20,count>5 ? 17 : 17,.0155));
    first += count;
  }
  // A drop hangs from the middle of each.
  for (const [x,y,z] of ends) stone([x,y,z-.055],.019,.11,6,.26);
  const [upper,lower] = [arms.slice(0,5),arms.slice(5)];
  for (const arm of upper) for (const other of lower) {
    const p = place(arm,0), q = place(other,.05);
    if (abs(Math.atan2(sin(arm.a-other.a),cos(arm.a-other.a))) < .4) swing(p,q,.13,20,.0125);
  }
}

// A gilded acanthus leaf: it stands on its foot and rolls outward to its tip, with a groove down its middle and notches along its
// edges. a: the way it faces. r, z: where its foot is. high, wide: its size.
function leaf({ sheet }, a, r, z, high, wide) {
  const steps = 8, across = [-1,-.5,0,.5,1];
  const rows = Array.from({ length:steps+1 },(_,i) => {
    const t = i/steps, b = t*t*3.4, u = r+high*(.06*t+.17*(1-cos(b))), h = z+high*(.80*t+.17*sin(b)), w = wide*(.55+.45*sin(PI*min(1,.15+.95*t)))*(1-.9*t**6)*(i%2 ? 1.14 : .88);
    return across.map(s => { const out = u+wide*(.55*s*s-.16*(1-abs(s))); return [out*cos(a)-w*s*sin(a),out*sin(a)+w*s*cos(a),h-wide*.5*s*s*t]; });
  });
  sheet(rows,gilt,[0,0,z-high]);
}

// --- Its light and its look ---
// shared and lens: what every program of the entrance begins with, and how it turns a place into a point of the picture (facade.js).
export const lustreSources = (shared, lens) => [`${shared}
layout(location=0) in vec4 point;
layout(location=1) in vec3 normal;
out vec3 world, facing;
flat out vec3 cut;
flat out int kind;
${lens}
void main() { world=point.xyz; facing=cut=normal; kind=int(point.w+.5); gl_Position=lensed(world); }`,`${shared}
in vec3 world, facing;
flat in vec3 cut;
flat in int kind;
out vec4 color;
const vec3 middle=vec3(${[lustre.x,lustre.y,lustre.top+lustre.size*tiers[1].z].map(v => v.toFixed(3)).join(",")});
// What stands in a direction from it: coffers overhead, pale stone and the lit doors to the north, the night beyond the columns to the
// south, and the floor.
vec3 about(vec3 d) {
  vec3 wall=mix(vec3(.030,.042,.095),vec3(.60,.42,.26),smoothstep(-.25,.45,d.y));
  wall*=.72+.28*step(.30,abs(fract(atan(d.x,d.y)*1.9099)-.5));
  vec2 q=abs(fract(d.xy/max(.2,d.z)*.62)-.5);
  vec3 over=mix(vec3(.74,.55,.35),vec3(.05,.07,.17),step(max(q.x,q.y),.30));
  return mix(mix(vec3(.15,.105,.070),wall,smoothstep(-.55,-.05,d.z)),over,smoothstep(.35,.62,d.z));
}
// Its own candles as a facet catches them: two rings of them.
float candles(vec3 d) {
  float a=atan(d.y,d.x)*.1591549, low=abs(fract(a*10.+.5)-.5), high=abs(fract(a*5.+.25)-.5), u=(d.z-.10)*4.2, v=(d.z-.52)*4.2;
  return exp(-low*low*46.-u*u)+.8*exp(-high*high*70.-v*v);
}
void main() {
  vec3 V=normalize(vec3(eye.xy,stature)-world), N=normalize(kind==1 ? cut : facing);
  if (dot(N,V)<0.) N=-N;
  float edge=1.-clamp(dot(N,V),0.,1.), glow=0.;
  vec3 R=reflect(-V,N), rgb;
  // How near the candles are, all round: the light it stands in.
  float near=.55+.45*exp(-3.*abs(world.z-middle.z));
  if (kind==0) {
    vec3 gold=vec3(1.,.735,.36);
    rgb=gold*(about(R)*1.10+vec3(1.,.86,.64)*candles(R)*.90+vec3(.40,.35,.30)*near)+vec3(1.,.90,.70)*.20*pow(edge,4.);
    glow=.05+.16*candles(R);
  } else if (kind==1) {
    // A ray bends in at this facet and out at another, whose tilt is guessed from this one's. Blue bends more than red.
    vec3 back=normalize(N*.35+vec3(N.y,-N.x,.55*sign(N.z))), into=refract(-V,N,.66), away=reflect(into,back), split=back*.045;
    vec3 seen=vec3(about(normalize(into-split)).r,about(into).g,about(normalize(into+split)).b);
    float inner=max(candles(away),candles(into)), fresnel=.06+.94*pow(edge,5.);
    vec3 fire=vec3(pow(max(0.,dot(away,normalize(vec3(.30,.42,.86)))),18.),pow(max(0.,dot(away,normalize(vec3(.34,.40,.85)))),18.),pow(max(0.,dot(away,normalize(vec3(.38,.38,.84)))),18.));
    rgb=mix(vec3(dot(seen,vec3(.32,.48,.20))),seen,.55)*.70+vec3(.30,.268,.225)*near+mix(vec3(1.),about(R),.5)*fresnel*.8+vec3(1.,.90,.72)*inner*.95+fire*1.5;
    glow=.04+.40*min(1.,inner*.6+fire.g);
  } else if (kind==4) {
    // Green marble, polished: dark cloud, and a pale vein where two of them meet.
    vec3 p=(world-middle)*9.;
    float cloud=.5+.25*sin(p.x*1.7+2.*sin(p.z*1.3+p.y))+.25*sin(p.y*2.3+1.7*sin(p.x*1.1-p.z*1.9)), vein=1.-smoothstep(.0,.09,abs(cloud-.46));
    rgb=mix(vec3(.030,.150,.105)*(.7+.9*cloud),vec3(.50,.68,.55),vein*.45)*(.55+.75*near)+about(R)*(.10+.55*pow(edge,4.))+vec3(1.,.86,.64)*candles(R)*.45;
  } else if (kind==2) {
    float own=floor(atan(world.y-middle.y,world.x-middle.x)*3.2), flick=1.+.07*sin(clockTime*7.3+own*2.1)*sin(clockTime*4.1+own*5.3);
    rgb=mix(vec3(1.,.95,.80),vec3(1.,.66,.28),edge)*flick*1.05; glow=.95;
  } else { rgb=vec3(.97,.86,.68)*(.66+.34*smoothstep(-.1,.10,world.z-middle.z)); glow=.22; }
  color=vec4(rgb,glow);
}`];
