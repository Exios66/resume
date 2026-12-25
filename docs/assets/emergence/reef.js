// Aquarium inhabitants. Animal space runs from tail (-X) to snout (+X), with +Y
// to the animal's left and +Z up. Every vertex carries a smooth normal so the
// walk shader can light skins with caustics, wet highlights and countershading.
// Markings live in the shader, keyed to these rest coordinates, so they travel
// with each body as it bends.
import { compile, waterLight, castShadow, casterCount } from "./render-passes.js?v=4d27c73d2b";
import { tank, tunnel, dome, columns } from "./aquarium.js?v=f7f5fc8444";
import { sea } from "./water.js?v=5c0b291db3";
import { moonJelly, seaNettle, jellyPass } from "./jellies.js?v=60d3cf4155";
import { add, sub, mul, unit, builder, stations, spine, weld, flat, sheet } from "./mesh.js?v=e566d5f341";
const { sin, cos, PI, hypot, atan2, sqrt, min, max, abs } = Math;
const tau = 2*PI;

function whaleShark() {
  const b = builder();
  const rows = stations([[-2.66,.012,.03,.03],[-2.6,.055,.085,.02],[-2.45,.085,.12,.015],
    [-2.2,.12,.16,.01],[-1.9,.17,.21,0],[-1.5,.24,.28,0],[-1,.33,.36,0],[-.4,.43,.44,0],
    [.2,.5,.49,-.005],[.8,.535,.5,-.015],[1.3,.545,.45,-.03],[1.7,.53,.37,-.05],
    [1.95,.5,.29,-.07],[2.1,.45,.2,-.085],[2.18,.36,.13,-.095],[2.22,.22,.07,-.1],[2.235,.02,.02,-.1]], 62);
  // A broad, flat head, a flatter belly, three longitudinal ridges and the
  // lateral keels on the tail stock are all modelled, not painted.
  b.loft(spine(rows), 52, 16, (a,i) => {
    const x = rows[i][0], c = cos(a), s = sin(a);
    const e = 2+.5*Math.min(1,Math.max(0,(x-.6)/1.4));
    let u = Math.sign(c)*abs(c)**(2/e), v = Math.sign(s)*abs(s)**(2/e);
    if (s<0) v *= .8;
    const body = Math.max(0,Math.min(1,(1.2-x)/.5))*Math.max(0,Math.min(1,(x+2.3)/.4));
    let ridge = 0;
    for (const k of [PI/2, PI/2-.62, PI/2+.62, PI/2-1.06, PI/2+1.06]) ridge += Math.exp(-(wrap(a-k)**2)/.005);
    const keel = Math.max(0,(-1.9-x)/.5)*(Math.exp(-(wrap(a)**2)/.01)+Math.exp(-(wrap(a-PI)**2)/.01));
    const r = 1+.05*ridge*body+.28*keel;
    return [u*r, v*r];
  });
  for (const s of [-1,1]) {
    b.fin([[.74,s*.4,-.2],[.32,s*1.02,-.36],[-.8,s*1.38,-.62]],
      [[.04,s*.42,-.27],[-.36,s*.78,-.4],[-.8,s*1.38,-.62]], .075, 16, 12, 10);
    b.fin([[-1,s*.17,-.26],[-1.24,s*.27,-.34],[-1.52,s*.35,-.44]],
      [[-1.32,s*.12,-.22],[-1.42,s*.22,-.3],[-1.52,s*.35,-.44]], .03, 16, 6, 8);
    // Raised orbital rim and nostril at the corner of the upper lip.
    b.ellipsoid([1.9,s*.465,-.03],[.086,.045,.067],16);
    b.ellipsoid([2.118,s*.414,-.065],[.044,.019,.019],18,5,8);
    b.ellipsoid([1.9,s*.499,-.03],[.055,.032,.045],18,6,10);
  }
  b.fin([[-.04,0,.44],[-.44,0,.86],[-.98,0,.99]],[[-.86,0,.35],[-.82,0,.56],[-.98,0,.99]], .065, 16, 11, 10);
  b.fin([[-1.5,0,.2],[-1.68,0,.38],[-1.93,0,.45]],[[-1.83,0,.15],[-1.84,0,.26],[-1.93,0,.45]], .032, 16, 6, 8);
  b.fin([[-1.74,0,-.12],[-1.86,0,-.24],[-2.06,0,-.31]],[[-1.98,0,-.09],[-2,0,-.17],[-2.06,0,-.31]], .026, 16, 6, 8);
  // The heterocercal tail: a tall upper lobe and a shorter lower one.
  b.fin([[-2.48,0,.07],[-2.94,0,.76],[-3.3,0,1.12]],[[-2.66,0,.01],[-3.02,0,.46],[-3.3,0,1.12]], .05, 16, 12, 8);
  b.fin([[-2.47,0,-.04],[-2.76,0,-.42],[-3.02,0,-.63]],[[-2.65,0,-.01],[-2.86,0,-.22],[-3.02,0,-.63]], .04, 16, 9, 8);
  return b.mesh();
}

// Leading edge from the head to a swept wingtip, trailing edge back to the tail root.
export function mantaSpan(x) {
  if (x < -.8 || x > .62) return 0;
  if (x <= -.3) return .25+1.65*((x+.8)/.5)**1.6;
  if (x <= .55) return .45+1.45*((.55-x)/.85)**.75;
  return .45*(1-((x-.55)/.07)**2)**.5;
}
function manta() {
  const b = builder();
  const rows = [];
  for (let i=0;i<=56;i++) {
    const x = -.8+1.42*i/56;
    const thick = .19*Math.max(.12,sin(PI*Math.min(1,(x+.8)/1.35))**.6)*(x>.55?.6:1);
    rows.push({c:[x,0,.02], u:[0,Math.max(.008,mantaSpan(x)),0], v:[0,0,thick]});
  }
  // Thick across the body, thinning into the wings, a little flatter beneath.
  b.loft(rows, 44, 17, a => {
    const c = cos(a), s = sin(a);
    return [c, s*(.26+.74*Math.exp(-c*c*14))*(s<0?.72:1)];
  });
  for (const s of [-1,1]) {
    b.ellipsoid([.497,s*.398,.016],[.079,.052,.049],17);
    b.ellipsoid([.522,s*.431,.021],[.037,.025,.028],18);
    const lobe = [];
    for (let i=0;i<=8;i++) {
      const t = i/8;
      lobe.push({c:[.5+.36*t, s*(.3+.05*sin(PI*t)), -.02-.12*t*t], u:[0,.055*(1-.6*t),0], v:[0,0,.022*(1-.5*t)]});
    }
    b.loft(lobe, 8, 17);
  }
  b.fin([[-.47,0,.09],[-.61,0,.27],[-.76,0,.26]],[[-.78,0,.025],[-.72,0,.12],[-.76,0,.26]],.028,17);
  const tail = [];
  for (let i=0;i<=8;i++) {
    const t = i/8;
    tail.push({c:[-.76-1.14*t,0,.02-.02*t], u:[0,.028*(1-t)+.003,0], v:[0,0,.024*(1-t)+.003]});
  }
  b.loft(tail, 6, 17);
  return b.mesh();
}

function turtle() {
  const b = builder();
  const shell = stations([[-.62,.02,.02,0],[-.56,.24,.1,0],[-.38,.41,.2,0],[-.08,.48,.26,0],
    [.22,.45,.25,0],[.42,.36,.19,0],[.54,.22,.11,0],[.58,.03,.03,0]], 24);
  b.loft(spine(shell), 28, 22, a => {
    const c = cos(a), s = sin(a);
    return [c*(1+.04*cos(9*a)), s>0 ? s**.8 : s*.3];
  });
  const head = stations([[.44,.09,.07,-.01],[.6,.11,.095,0],[.74,.1,.09,0],[.86,.075,.065,-.01],[.93,.02,.02,-.03]], 10);
  b.loft(spine(head), 22, 23);
  b.ellipsoid([.897,0,-.027],[.053,.052,.044],23);
  b.ellipsoid([-.62,0,-.028],[.1,.038,.033],23);
  for (const s of [-1,1]) {
    b.fin([[.42,s*.3,-.02],[.42,s*.76,-.02],[-.06,s*1.06,-.06]],
      [[.22,s*.33,-.04],[.06,s*.6,-.05],[-.06,s*1.06,-.06]], .045, 23, 9, 8);
    b.fin([[-.44,s*.24,-.03],[-.52,s*.36,-.04],[-.8,s*.43,-.05]],
      [[-.6,s*.18,-.03],[-.68,s*.27,-.04],[-.8,s*.43,-.05]], .03, 23, 6, 8);
    b.ellipsoid([.806,s*.077,.032],[.042,.024,.033],23);
    b.ellipsoid([.82,s*.095,.033],[.022,.012,.017],18,4,8);
  }
  return b.mesh();
}

// Scalloped hammerhead: a slender body, a sickle of a dorsal fin and the wide, notched head whose ends
// carry the eyes.
function hammerhead() {
  const b = builder(), m = 60;
  b.loft(spine(stations([[-1.24,.008,.018,.02],[-1.14,.026,.036,.015],[-.92,.05,.07,.01],[-.5,.105,.135,0],
    [-.05,.155,.185,0],[.32,.165,.185,-.005],[.62,.135,.14,-.01],[.84,.1,.082,-.015],[.97,.07,.045,-.018],[1.0,.012,.012,-.018]], 34)), 22, m);
  const head = [];
  for (let i=0;i<=26;i++) {
    const v = -1+2*i/26, q = abs(v), end = sqrt(max(0,1-q**8));
    // The leading edge bows forward and dips in the middle and before each eye.
    const front = 1.10-.17*q*q-.028*Math.exp(-((q/.09)**2))-.022*Math.exp(-(((q-.5)/.1)**2))-.02*Math.exp(-(((q-.82)/.06)**2)), back = .84+.045*q;
    head.push({c:[(front+back)/2,v*.47,-.016], u:[-(front-back)/2*(.1+.9*end),0,0], v:[0,0,(.046-.014*q)*(.12+.88*end)]});
  }
  b.loft(head, 14, m);
  for (const s of [-1,1]) {
    b.ellipsoid([.945,s*.468,-.014],[.036,.02,.032],18,6,10);
    b.fin([[.46,s*.13,-.075],[.26,s*.36,-.15],[.0,s*.47,-.2]],[[.2,s*.13,-.09],[.1,s*.26,-.14],[.0,s*.47,-.2]],.02,m,9,8);
    b.fin([[-.44,s*.06,-.1],[-.53,s*.12,-.15],[-.62,s*.14,-.17]],[[-.56,s*.05,-.08],[-.58,s*.09,-.12],[-.62,s*.14,-.17]],.01,m,5,6);
  }
  b.fin([[.28,0,.17],[.1,0,.5],[-.14,0,.6]],[[-.06,0,.16],[-.05,0,.32],[-.14,0,.6]],.02,m,11,8);
  b.fin([[-.72,0,.08],[-.8,0,.15],[-.95,0,.15]],[[-.84,0,.07],[-.88,0,.1],[-.95,0,.15]],.008,m,5,6);
  b.fin([[-.68,0,-.09],[-.77,0,-.18],[-.92,0,-.19]],[[-.84,0,-.06],[-.86,0,-.11],[-.92,0,-.19]],.008,m,5,6);
  b.fin([[-1.12,0,.04],[-1.3,0,.36],[-1.54,0,.52]],[[-1.2,0,.0],[-1.34,0,.2],[-1.54,0,.52]],.018,m,10,8);
  b.fin([[-1.12,0,-.02],[-1.22,0,-.17],[-1.33,0,-.25]],[[-1.2,0,-.0],[-1.26,0,-.09],[-1.33,0,-.25]],.014,m,7,8);
  return b.mesh();
}

// Half the width of an eagle ray at x: a duckbill, a head, then pointed wings swept back.
export function raySpan(x) {
  if (x > .5) return .115*sqrt(max(0,1-((x-.5)/.24)**2));
  if (x > .3) return .115+.075*((.5-x)/.2)**1.4;
  if (x > -.12) return .19+.96*((.3-x)/.42)**1.12;
  return x < -.46 ? 0 : .07+1.08*((x+.46)/.34)**1.9;
}
function eagleRay() {
  const b = builder(), rows = [];
  for (let i=0;i<=54;i++) {
    const x = -.46+1.2*i/54;
    rows.push({c:[x,0,.01+.035*Math.exp(-(((x-.3)/.16)**2))], u:[0,max(.006,raySpan(x)),0], v:[0,0,.135*max(.1,sin(PI*min(1,(x+.46)/1.16))**.7)*(x>.5?.5:1)]});
  }
  b.loft(rows, 40, 61, a => { const c = cos(a), s = sin(a); return [c, s*(.10+.90*Math.exp(-c*c*(16)))*(s<0?.72:1)]; });
  for (const s of [-1,1]) {
    b.ellipsoid([.42,s*.15,.03],[.03,.02,.026],18,5,9);
    b.fin([[-.36,s*.05,-.01],[-.46,s*.13,-.015],[-.58,s*.15,-.02]],[[-.46,s*.03,-.01],[-.52,s*.07,-.015],[-.58,s*.15,-.02]],.008,61,4,6);
  }
  b.fin([[-.4,0,.03],[-.46,0,.09],[-.53,0,.1]],[[-.48,0,.02],[-.5,0,.05],[-.53,0,.1]],.007,61,4,6);
  const tail = [];
  for (let i=0;i<=16;i++) { const t = i/16; tail.push({c:[-.44-1.75*t,0,.01-.03*t], u:[0,-.017*(1-t)-.0025,0], v:[0,0,.015*(1-t)+.0025]}); }
  b.loft(tail, 6, 61);
  return b.mesh();
}

// Unit-length fish: each kind is a table of stations, a fork and fins on one recipe.
// far asks for the model seen from a distance, with a quarter of the triangles.
function fish(kind, far = false) {
  const b = builder(), n = far ? 2 : 4, m1 = far ? 4 : 8;
  const tables = {
    sardine: [[-.5,.005,.012,0],[-.43,.02,.035,0],[-.3,.04,.075,.005],[-.1,.06,.105,.01],
      [.1,.064,.11,.005],[.28,.058,.094,0],[.4,.044,.07,-.005],[.47,.024,.04,-.01],[.5,.004,.008,-.012]],
    fusilier: [[-.5,.005,.014,0],[-.43,.022,.04,0],[-.3,.045,.095,.01],[-.1,.065,.14,.015],
      [.1,.068,.14,.01],[.28,.06,.11,0],[.4,.045,.08,-.01],[.47,.025,.045,-.015],[.5,.004,.01,-.018]],
    remora: [[-.5,.006,.01,0],[-.42,.025,.03,0],[-.25,.05,.05,0],[0,.065,.06,0],
      [.2,.07,.055,.005],[.36,.065,.045,.01],[.46,.04,.028,0],[.5,.006,.006,-.005]],
    anthias: [[-.5,.005,.014,0],[-.43,.022,.045,0],[-.3,.045,.1,.005],[-.1,.066,.15,.01],
      [.1,.07,.155,.01],[.28,.062,.125,0],[.4,.045,.085,-.01],[.47,.025,.045,-.015],[.5,.004,.01,-.018]]
  };
  const m = {sardine:19, fusilier:20, remora:21, anthias:64}[kind];
  const rows = stations(tables[kind], far ? 7 : 11);
  b.loft(spine(rows), far ? 6 : 9, m);
  // Paired swept pectorals. The smaller schooling species retain a low
  // vertex budget since a single instanced draw can contain 180 fish.
  for (const s of [-1,1]) {
    b.fin([[.24,s*.054,0],[.13,s*.12,-.018],[-.012,s*.14,-.065]],
      [[.18,s*.054,-.024],[.065,s*.094,-.065],[-.012,s*.14,-.065]],.004,m,n,m1);
  }
  if (kind==="remora") b.ellipsoid([.29,0,.055],[.163,.046,.016],21,8,10);
  // An anthias trails a lyre from its tail; a remora's is nearly square.
  const fork = {remora:.07,anthias:.2}[kind] ?? .14, trail = kind==="anthias" ? .82 : .63;
  b.fin([[-.45,0,.01],[-.53,0,fork*.5],[-trail,0,fork]],[[-.5,0,0],[-.55,0,fork*.3],[-trail,0,fork]], .006, m, n, m1);
  b.fin([[-.45,0,-.01],[-.53,0,-fork*.5],[-trail,0,-fork]],[[-.5,0,0],[-.55,0,-fork*.3],[-trail,0,-fork]], .006, m, n, m1);
  b.fin([[-.14,0,-.05],[-.21,0,-.118],[-.35,0,-.111]],
    [[-.32,0,-.035],[-.31,0,-.08],[-.35,0,-.111]],.004,m,n,m1);
  const top = {fusilier:.14,remora:.05,anthias:.155}[kind] ?? .105;
  b.fin([[.1,0,top-.01],[.02,0,top+.07],[-.06,0,top+.06]],[[-.12,0,top-.02],[-.1,0,top+.02],[-.06,0,top+.06]], .006, m, n, m1);
  // One long ray stands up from its back.
  if (kind==="anthias") b.fin([[.17,0,.14],[.13,0,.24],[.05,0,.31]],[[.13,0,.14],[.1,0,.2],[.05,0,.31]],.004,m,n,4);
  return b.mesh();
}

// Deep, flat reef fish whose dorsal and anal fins carry the body's outline back to the tail.
function discFish(kind, far = false) {
  const n = far ? .5 : 1, k1 = far ? 4 : 8, skin = far ? sheet : flat;
  const b = builder(), angel = kind==="angelfish", m = angel ? 62 : 63;
  b.loft(spine(stations(angel
    ? [[-.44,.006,.06,0],[-.4,.022,.08,0],[-.28,.05,.19,0],[-.06,.075,.275,.005],[.14,.08,.265,.005],[.3,.068,.19,-.005],[.4,.048,.11,-.02],[.47,.028,.05,-.035],[.5,.006,.014,-.04]]
    : [[-.44,.006,.036,0],[-.4,.018,.045,0],[-.26,.045,.13,0],[-.04,.068,.205,.01],[.16,.072,.2,.01],[.32,.06,.14,0],[.42,.042,.08,-.015],[.48,.024,.038,-.025],[.5,.005,.01,-.028]],far ? 12 : 22)), far ? 9 : 16, m);
  const h = angel ? .265 : .195;
  b.fin([[.2,0,h-.05],[-.1,0,h+.17],[-.5,0,h+(angel ? .1 : -.03)]],[[-.37,0,.07],[-.4,0,.12],[-.5,0,h+(angel ? .1 : -.03)]],.006,m,Math.ceil(n*9),k1,skin);
  b.fin([[.02,0,-h+.03],[-.16,0,-h-.13],[-.49,0,-h-(angel ? .05 : -.05)]],[[-.37,0,-.07],[-.4,0,-.12],[-.49,0,-h-(angel ? .05 : -.05)]],.006,m,Math.ceil(n*8),k1,skin);
  for (const e of [-1,1]) {
    b.fin([[-.42,0,0],[-.5,0,e*.09],[-.64,0,e*(angel ? .115 : .15)]],[[-.43,0,-e*.03],[-.55,0,0],[-.64,0,e*(angel ? .115 : .15)]],.005,m,Math.ceil(n*5),k1,skin);
    b.fin([[.2,e*.07,-.03],[.12,e*.17,.0],[-.02,e*.2,-.02]],[[.16,e*.07,-.08],[.06,e*.13,-.09],[-.02,e*.2,-.02]],.004,m,Math.ceil(n*5),k1,skin);
    b.fin([[.12,e*.03,-h+.03],[.05,e*.05,-h-.08],[-.08,e*.05,-h-.13]],[[.04,e*.03,-h+.02],[.0,e*.04,-h-.05],[-.08,e*.05,-h-.13]],.004,m,Math.ceil(n*4),4);
  }
  return b.mesh();
}

// A tube carried along a line in the animal's own upright plane.
function tube(b, points, radii, m, around = 10, squash = 1) {
  b.loft(points.map(([x,z],i) => {
    const p = points[max(0,i-1)], q = points[min(points.length-1,i+1)], d = hypot(q[0]-p[0],q[1]-p[1])||1;
    return {c:[x,0,z], u:[0,radii[i]*squash,0], v:[-(q[1]-p[1])/d*radii[i],0,(q[0]-p[0])/d*radii[i]]};
  }), around, m);
}

// Cuttlefish: a broad mantle hemmed by one long fin, a wide head and eight arms held together.
function cuttlefish() {
  const b = builder();
  b.loft(spine(stations([[-.5,.02,.012,.0],[-.46,.075,.035,.0],[-.34,.14,.07,.005],[-.14,.175,.09,.01],[.08,.17,.09,.012],[.22,.13,.078,.012],
    [.27,.105,.07,.01],[.35,.12,.075,.012],[.43,.1,.06,.004],[.48,.05,.03,-.004]],30)), 22, 65);
  for (const s of [-1,1]) {
    const hem = [];
    for (let i=0;i<=30;i++) {
      const t = i/30, x = -.51+.76*t, w = .175*sin(PI*min(1,(x+.56)/.98))**.55;
      hem.push({c:[x,s*(w+.012),.0], u:[0,.052*sin(PI*(.08+.86*t))**.4,0], v:[0,0,.0035]});
    }
    b.loft(hem, 4, 66, sheet);
    b.ellipsoid([.355,s*.102,.032],[.042,.026,.036],67,7,12);
    for (let k=0;k<4;k++) {
      const y = s*(.018+.024*k), arm = [];
      for (let i=0;i<=8;i++) { const t = i/8; arm.push({c:[.44+.29*t-.02*k*t,y*(1+.7*sin(PI*t))-s*.012*t,-.004-.05*t*t+.022*(k%2)*(1-t)], u:[0,.017*(1-t)**.7+.0015,0], v:[0,0,.017*(1-t)**.7+.0015]}); }
      b.loft(arm, 6, 65);
    }
  }
  return b.mesh();
}

// Leafy sea dragon: a horse's head on a bent neck, a deep belly, a hanging tail, and leaves on all of it.
function seaDragon() {
  const b = builder();
  const line = [[.52,.18],[.42,.185],[.32,.19],[.24,.205],[.17,.215],[.1,.19],[.06,.13],[.03,.05],[-.02,-.02],[-.1,-.06],[-.19,-.07],[-.28,-.06],[-.36,-.07],[-.44,-.11],[-.52,-.17],[-.6,-.25],[-.66,-.34],[-.7,-.44],[-.71,-.54]];
  tube(b,line,[.014,.012,.013,.022,.04,.042,.032,.034,.055,.072,.07,.055,.034,.027,.022,.018,.014,.01,.004],68,12,.72);
  for (const s of [-1,1]) b.ellipsoid([.17,s*.028,.228],[.013,.008,.013],18,5,8);
  // Spines, then leaves on stalks: each leaf splits once near its tip.
  const leaf = (x,z,a,length,lean) => {
    const c = cos(a), v = sin(a), at = (t,w) => [x+c*length*t-v*w,lean*t*t*length,z+v*length*t+c*w];
    b.fin([at(0,.004),at(.4,.012),at(.55,.004)],[at(0,-.004),at(.4,-.006),at(.55,.004)],.002,69,3,4);
    for (const e of [-1,1]) b.fin([at(.42,.01),at(.72,.05*e+.035),at(1,.055*e)],[at(.42,-.01),at(.72,.05*e-.03),at(1,.055*e)],.002,69,4,4);
  };
  for (const [x,z,a,l,y] of [[.12,.25,1.9,.2,.3],[.2,.25,1.2,.13,-.2],[.27,.17,-1.3,.15,.2],[.03,.1,2.7,.2,-.3],[-.06,.01,1.75,.32,.25],[-.18,.0,1.6,.3,-.25],[-.3,-.01,1.75,.27,.3],
    [-.08,-.12,-1.4,.24,-.2],[-.2,-.13,-1.7,.27,.25],[-.42,-.08,1.9,.26,-.3],[-.5,-.18,-2.0,.2,.2],[-.58,-.21,2.3,.25,.25],[-.66,-.36,2.9,.2,-.2],[-.67,-.38,-.6,.17,.25],[-.71,-.52,-1.9,.2,.1]]) leaf(x,z,a,l,y);
  for (let k=0;k<9;k++) b.fin([[.0-k*.055,0,.03-(k>5?.02:0)],[-.01-k*.055,0,.05],[-.03-k*.055,0,.065]],[[-.02-k*.055,0,.02],[-.025-k*.055,0,.04],[-.03-k*.055,0,.065]],.003,68,2,4);
  return b.mesh();
}

// Chambered nautilus: every whorl is the last one, larger by the same factor. It swims shell first.
const whorl = .158;
function nautilus() {
  const b = builder(), rows = [], turns = 2.5*tau, n = 78;
  for (let i=0;i<=n;i++) {
    const a = turns*i/n, r = .43*Math.exp(whorl*(a-turns)), out = -2.45+a-turns, c = cos(out), s = sin(out);
    // The tube reaches in as far as the whorl inside it.
    const half = r*(1-Math.exp(-whorl*tau)*.86)/2, mid = r-half;
    rows.push({c:[-mid*c,0,mid*s], u:[0,half*(1.0+.12*i/n),0], v:[-half*c,0,half*s]});
  }
  b.loft(rows, 18, 70);
  // The hood and the arms come out of the mouth, at the lower back.
  const m = turns, hub = .43*(1-(1-Math.exp(-whorl*tau)*.86)/2), out = -2.45, at = [-hub*cos(out),hub*sin(out)];
  b.ellipsoid([at[0]-.02,0,at[1]-.02],[.1,.115,.11],71,8,14);
  for (const s of [-1,1]) b.ellipsoid([at[0]-.02,s*.105,at[1]-.02],[.034,.014,.034],18,5,10);
  for (let k=0;k<22;k++) {
    const a = k*2.4, r = .075*sqrt((k+.5)/22), y = r*cos(a), z = at[1]-.05+r*sin(a), arm = [], l = .17+.11*H(k,31);
    for (let i=0;i<=5;i++) { const t = i/5; arm.push({c:[at[0]-.07-l*t,y*(1+1.5*t),z+(z-at[1]+.05)*1.3*t-.05*t*t], u:[0,-.010*(1-t*.7),0], v:[0,0,.010*(1-t*.7)]}); }
    b.loft(arm, 5, 71);
  }
  return b.mesh();
}

// A closed curve resampled by arc length, so speed along it stays even.
function loop(curve, samples = 4096) {
  const points = [], length = [0];
  for (let i=0;i<=samples;i++) points.push(curve(i/samples*tau));
  for (let i=1;i<=samples;i++) length.push(length[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total = length[samples];
  return { total, at(s) {
    s = ((s%total)+total)%total;
    let lo = 0, hi = samples;
    while (hi-lo>1) { const mid = (lo+hi)>>1; if (length[mid]<=s) lo = mid; else hi = mid; }
    const f = (s-length[lo])/((length[hi]-length[lo])||1);
    return [points[lo][0]+(points[hi][0]-points[lo][0])*f, points[lo][1]+(points[hi][1]-points[lo][1])*f];
  }};
}
const squircle = (cx,cy,ax,ay,dir=1) => loop(b => { const a = dir*b; return [cx+ax*Math.sign(cos(a))*sqrt(abs(cos(a))), cy+ay*Math.sign(sin(a))*sqrt(abs(sin(a)))]; });
const oval = (cx,cy,ax,ay,dir=1) => loop(a => [cx+ax*cos(dir*a), cy+ay*sin(dir*a)]);
const wrap = a => ((a+PI)%tau+tau)%tau-PI;
const H = (i,k) => { const v = sin(i*127.1+k*311.7)*43758.5453; return v-Math.floor(v); };

// Giant kelp: a slender stipe with alternating blades, each buoyed at its base
// by a gas bladder. The stipe is built one unit tall and the shader stretches
// it to each plant's height; a blade keeps its size and rides its anchor.
const kelpFirst = .16, kelpStep = .07;
export const kelpBlades = Array.from({length:12}, (_,k) => ({
  at: kelpFirst+kelpStep*k, turn: k*2.4, length: .36+.18*H(k,21), rise: .8+.35*H(k,22)
}));
// A light plant, for devices that cannot keep the frame rate, keeps every
// other blade and drops the bladders. A far one keeps every blade, with fewer triangles in each.
function kelp(light = false, far = false) {
  const b = builder();
  const rows = light ? 4 : far ? 5 : 10;
  b.loft(Array.from({length:rows}, (_,i) => {
    const t = i/(rows-1), r = .015-.007*t;
    return {c:[0,0,t], u:[r,0,0], v:[0,r,0]};
  }), light ? 5 : far ? 4 : 6, 24);
  kelpBlades.forEach(({at,turn,length,rise},k) => {
    if (light && k%2 === 0) return;
    const out = [cos(turn),sin(turn),0], side = [-sin(turn),cos(turn),0];
    const dir = add(mul(out,cos(rise)),[0,0,sin(rise)]);
    // The bladder joins a blade to the stipe; the light bed has none, so its blades root inside the stipe.
    const base = add([0,0,at],mul(out,light ? 0 : .04)), tip = add(base,mul(dir,length));
    // The blade widens past its bladder, then narrows to a point; it droops a little.
    const mid = add(add(base,mul(dir,length*.5)),[0,0,-.03]);
    b.fin([add(base,mul(side,.012)),add(mid,mul(side,.12)),tip],
      [add(base,mul(side,-.012)),add(mid,mul(side,-.12)),tip], .004, 32+2*k, far ? 4 : 6, far ? 4 : 6, far ? undefined : flat);
    if (!light && !far) b.ellipsoid(add([0,0,at],mul(out,.024)), [.022,.017,.017], 33+2*k, 3, 5);
  });
  return b.mesh();
}

// Rest-pose kelp for the static sun shadow, in the rooms' format (millimetres
// and a material). Material 16 casts a shadow but is never drawn to the screen.
export function kelpShadow(strands) {
  const data = [];
  const put = p => data.push(p[0]*1000, p[1]*1000, p[2]*1000, 16);
  const quad = (a,b,c,d) => { put(a); put(b); put(c); put(a); put(c); put(d); };
  for (const [x,y,z,height,heading] of strands) {
    const turn = v => [x+v[0]*cos(heading)-v[1]*sin(heading), y+v[0]*sin(heading)+v[1]*cos(heading), z+v[2]];
    for (let i=0;i<6;i++) {
      const lo = [0,0,height*i/6], hi = [0,0,height*(i+1)/6];
      quad(turn(add(lo,[-.012,0,0])), turn(add(hi,[-.012,0,0])), turn(add(hi,[.012,0,0])), turn(add(lo,[.012,0,0])));
      quad(turn(add(lo,[0,-.012,0])), turn(add(hi,[0,-.012,0])), turn(add(hi,[0,.012,0])), turn(add(lo,[0,.012,0])));
    }
    for (const {at,turn:a,length,rise} of kelpBlades) {
      const out = [cos(a),sin(a),0], side = mul([-sin(a),cos(a),0],.065);
      const base = add([0,0,at*height],mul(out,.04));
      const mid = add(base,add(mul(out,cos(rise)*length*.5),[0,0,sin(rise)*length*.5-.03]));
      const tip = add(base,add(mul(out,cos(rise)*length),[0,0,sin(rise)*length]));
      quad(turn(base), turn(add(mid,side)), turn(tip), turn(sub(mid,side)));
    }
  }
  return new Float32Array(data);
}

// Plants on the reef: holdfast x, y, z, height, heading and sway phase. A swell
// runs across the bed, so neighbours move together and far plants lag behind.
// Heights are compressed so every crown stays below the lowest whale shark
// and turtle passes, whichever way the swell bends it.
export function kelpBed(strands) {
  return strands.map(([x,y,height,k]) => [x, y, -.8, .8+(height-.8)*.55, tau*H(x*13+k,23), -.42*x-.25*y+1.3*H(y*7+k,24)]);
}

// Tank interior: x ±13.9, y 0.05 to 15.95, z −1.2 to 8.55, less the tunnel and the dome (aquarium.js).
// Each large animal keeps a height band or a region of its own, so paths never cross bodies; schools
// part around everything bigger than them, and round the glass.
const middle = dome.y;
// The lower shark climbs to cross over the tunnel, then sinks back to the reef.
const over = x => 1.45*Math.exp(-((x/4.6)**2));
const paths = {
  sharks: [{path:squircle(0,middle,8.3,4.4), speed:.62, z:2.55, rise:over, lift:.08, size:1.14},
           {path:squircle(0,middle,10.3,5.3), speed:.55, z:6.36, lift:.08, size:.97}],
  mantas: [{path:oval(-5.3,middle,3.3,2.6), speed:.5, z:7.76, size:.8},
           {path:oval(5.4,middle-.1,3.1,2.5,-1), speed:.46, z:7.76, size:.76}],
  turtles: [{path:oval(-6.75,middle,1.7,2.6), speed:.32, z:4.92, size:.9},
            {path:oval(6.75,middle+.1,1.7,2.4,-1), speed:.29, z:4.9, size:.82}],
  hammers: {path:oval(0,middle,2.7,2.7), speed:.66, z:5.0},
  rays: {path:oval(0,middle,11.3,6.5,-1), speed:.72, z:4.85},
  stream: loop(a => [6.8*cos(a), middle+3.8*sin(a)*(1+.12*cos(2*a))]),
  tangs: oval(6.6,middle-4.65,3.15,1.6),
  angels: [[2.85,2.7,.5,1.25],[-2.85,3,.5,1.2],[2.95,13.3,.5,1.2],[-2.9,13.1,.55,1.15],[12.35,5.4,.5,1.7],[12.4,10.9,.5,1.6]].map(([x,y,a,b],k) => oval(x,y,a,b,k%2 ? -1 : 1))
};

// Name, Latin name, how many, a note, and how far from its middle a tap still finds it, in metres.
export const species = [
  ["Whale shark", "Rhincodon typus", 2, "The largest fish alive. It filters plankton through gill pads and cruises at walking pace.", 2.6],
  ["Shark sucker", "Echeneis naucrates", 4, "Remoras ride under the sharks on a suction disc that evolved from a dorsal fin.", .55],
  ["Reef manta", "Mobula alfredi", 2, "Mantas fly with a wave that runs out along each wing. The spots on the belly are unique to each animal.", 1.7],
  ["Hawksbill turtle", "Eretmochelys imbricata", 2, "Overlapping amber scutes and a narrow beak for reaching into the reef.", .9],
  ["Japanese sardine", "Sardinops melanostictus", 180, "The shoal mills round the dome in one direction and opens for anything larger. No fish leads it.", .55],
  ["Yellowtail fusilier", "Caesio cuning", 44, "A plankton-feeding stream that rides the upper current of the tank.", .55],
  ["Scalloped hammerhead", "Sphyrna lewini", 5, "The wide head spreads its senses: it reads the faint electric fields of prey hidden in sand.", 1.2],
  ["Spotted eagle ray", "Aetobatus ocellatus", 3, "It digs for shellfish with its bill and crushes them between plates of teeth.", 1.1],
  ["Emperor angelfish", "Pomacanthus imperator", 6, "Its stripes move and split as it grows, as Alan Turing’s model predicts. These were grown by a rule of the same kind when you came in.", .5],
  ["Blue tang", "Paracanthurus hepatus", 14, "A blade as sharp as a scalpel folds into each side of its tail.", .4],
  ["Sea goldie", "Pseudanthias squamipinnis", 36, "Every one is born female. When the male of a harem dies, the largest female takes his place.", .4],
  ["Broadclub cuttlefish", "Sepia latimanus", 3, "Dark bands run over its skin like passing clouds. Each cell of colour is opened by its own muscles.", .55],
  ["Leafy sea dragon", "Phycodurus eques", 3, "The leaves are only for show. It moves on two small fins that beat too fast to see.", .5],
  ["Chambered nautilus", "Nautilus pompilius", 3, "It adds rooms to its shell as it grows, each a little larger, always in the same proportion.", .5],
  ["Moon jelly", "Aurelia aurita", 9, "No heart, no brain and no blood, only a net of nerves that keeps the bell in time.", .4],
  ["Pacific sea nettle", "Chrysaora fuscescens", 4, "It trails its tentacles and lets the current bring dinner to them.", .7]
];
export const counts = species.map(s => s[2]);
export const total = counts.reduce((a,b) => a+b);
export const reach = species.map(s => s[4]);
// The radius of a ball that holds the whole animal and its stroke, for an animal of size one.
const girth = [3.6,.8,2.2,1.25,.8,.8,1.75,2.5,.8,.75,.95,.75,.95,.75,1.3,2.6];
// Where each species begins in draw order.
export const firsts = counts.map((_,k) => counts.slice(0,k).reduce((a,b) => a+b,0));
const [,,mantasAt,turtlesAt,sardinesAt,,hammersAt,raysAt,,,goldiesAt] = firsts;
// Those before the sea goldies swim somewhere and face the way they go; the rest hold their place.
export const swimmers = goldiesAt;

function along(p, t, z, ahead = 0) {
  const a = p.path.at(p.speed*t+ahead), b = p.path.at(p.speed*t+ahead+.2);
  return {at:[a[0],a[1],z], dir:unit([b[0]-a[0],b[1]-a[1],0])};
}
function shark(i,t,ahead = 0) {
  const p = paths.sharks[i], q = along(p,t,0,ahead);
  // Averaged over the body's length, so a six metre animal climbs in one long curve.
  let climb = 0;
  if (p.rise) for (const k of [-1.6,-.8,0,.8,1.6]) climb += p.rise(p.path.at(p.speed*t+ahead+k)[0])/5;
  q.at[2] = p.z+climb+p.lift*sin(tau*2*p.speed*t/p.path.total+i*1.7);
  return q;
}
// The shoal keeps off the glass: over the tunnel, and out from the dome whatever else pushes it.
function offGlass([x,y,z]) {
  const near = 1-ease(max(0,min(1,(abs(x)-1.55)/1.9))), low = tunnel.crown+.42;
  if (z < low) z += (low-z)*near;
  const h = max(0,z-dome.spring), dy = y-middle, wall = dome.r+.3, m = .7, d = sqrt(x*x+dy*dy+h*h);
  if (d < wall+m) {
    const out = wall+m*(d/(wall+m))**((wall+m)/m), k = sqrt(max(0,out*out-h*h))/(hypot(x,dy)||1e-6);
    if (k > 1) { x *= k; y = middle+dy*k; }
  }
  return [x,y,z];
}
function obstacles(t) {
  const out = [];
  paths.sharks.forEach((p,i) => {
    const {at, dir} = shark(i,t);
    for (const [k,r] of [[1.4,.8],[.3,.95],[-1,.75],[-2.2,.55]]) out.push([add(at,mul(dir,k*p.size)), (r+.25)*p.size]);
  });
  for (const p of paths.mantas) out.push([[...p.path.at(p.speed*t), p.z], 1.1*p.size]);
  for (const p of paths.turtles) out.push([[...p.path.at(p.speed*t), p.z], .95*p.size]);
  for (let i=0;i<counts[7];i++) out.push([ray(i,t),.8]);
  return out;
}
const ease = v => v*v*(3-2*v);
// Smoothly carry a point out to the edge of each sphere it enters.
function part([x,y,z], spheres) {
  const m = .7;
  for (const [c,r] of spheres) {
    const dx = x-c[0], dy = y-c[1], dz = z-c[2], near = dx*dx+dy*dy+dz*dz;
    // Most fish are clear of most animals: settle that before any root.
    if (near >= (r+m)*(r+m) || near < 1e-12) continue;
    const d = sqrt(near), out = (r+m*(d/(r+m))**((r+m)/m))/d;
    x = c[0]+dx*out; y = c[1]+dy*out; z = c[2]+dz*out;
  }
  return [x,y,z];
}
function ray(i,t) {
  const p = paths.rays, at = p.path.at(p.speed*t-i*4.6);
  return [...at, p.z+.13*sin(t*.19+i*1.9)];
}

// Positions at time t for every animal that is going somewhere, in draw order.
function place(t, crowd) {
  const out = [];
  paths.sharks.forEach((_,i) => out.push(shark(i,t).at));
  // Remoras ride just under the sharks' bellies, three on one and one on the other.
  // Each sits on the stretch of path the host's body occupies, so it turns
  // exactly where that part of the shark turns.
  [[0,.35,.2,-.5],[0,-.6,-.22,-.45],[0,-1.4,.16,-.32],[1,.1,-.18,-.5]].forEach(([i,ahead,side,below],k) => {
    const p = paths.sharks[i], {at, dir} = shark(i,t,ahead*p.size);
    const left = [-dir[1],dir[0],0];
    const sway = .03*sin(t*.9+k*2);
    out.push(add(at, add(mul(left,(side+sway)*p.size), [0,0,below*p.size])));
  });
  paths.mantas.forEach((p,i) => out.push([...p.path.at(p.speed*t), p.z+.1*sin(t*.21+i*2)]));
  paths.turtles.forEach((p,i) => out.push([...p.path.at(p.speed*t), p.z+.15*sin(t*.13+i*2.4)]));
  // The shoal mills round the dome, close to the glass, and lifts over the tunnel on both sides.
  for (let i=0;i<counts[4];i++) {
    const z = 1.9+2.4*H(i,4)+.12*sin(t*.41+i*1.3), wall = sqrt(max(.4,(dome.r+.3)**2-max(0,z-dome.spring)**2));
    const r = wall+.32+1.15*H(i,1)**1.7+.14*sin(t*.37+i*2.1), v = .62+.14*H(i,2);
    const a = H(i,3)*tau+v/(dome.r+.9)*t+.16*sin(t*.11+i);
    out.push(offGlass(part([r*cos(a), middle+r*sin(a), z], crowd)));
  }
  for (let i=0;i<counts[5];i++) {
    const s = t*.95+H(i,5)*7;
    const a = paths.stream.at(s), b = paths.stream.at(s+.05);
    const d = unit([b[0]-a[0],b[1]-a[1],0]);
    const side = (H(i,6)*2-1)*.7+.12*sin(t*.8+i);
    out.push(part([a[0]-d[1]*side, a[1]+d[0]*side, 5.7+(H(i,7)*2-1)*.32+.1*sin(t*.6+i*2)], crowd));
  }
  // Hammerheads circle over the dome, each at its own radius.
  for (let i=0;i<counts[6];i++) {
    const p = paths.hammers, at = p.path.at(p.speed*t+i*p.path.total/counts[6]), k = 1+.10*sin(i*2.4+t*.05);
    out.push([at[0]*k, middle+(at[1]-middle)*k, p.z+.5*(i%3)/2+.12*sin(t*.23+i*1.7)]);
  }
  for (let i=0;i<counts[7];i++) out.push(ray(i,t));
  for (let i=0;i<counts[8];i++) out.push([...paths.angels[i].at(.19*t+i), [1.3,1.2,1.35,1.2,1.8,2.1][i]+.18*sin(t*.17+i*2.1)]);
  for (let i=0;i<counts[9];i++) {
    const s = t*.48+H(i,12)*4.4, a = paths.tangs.at(s), b = paths.tangs.at(s+.05), d = unit([b[0]-a[0],b[1]-a[1],0]);
    const side = (H(i,13)*2-1)*.42+.08*sin(t*.6+i*1.9);
    out.push([a[0]-d[1]*side, a[1]+d[0]*side, 1.78+(H(i,14)*2-1)*.35+.08*sin(t*.5+i)]);
  }
  return out;
}

// Those that hold their place: position, heading, pitch and bank at time t.
const coralHeads = [[-3.05,4.0,.65],[3.1,12.1,.88],[12.2,8.2,1.78],[-3.3,12.5,.68]];
const drifters = [
  // Sea goldies hang over a coral head and all face the current as it swings.
  (i,t) => {
    const [x,y,z] = coralHeads[i%4], r = .3+.62*sqrt(H(i,15)), a = H(i,16)*tau;
    const flow = .5*sin(t*.09+i%4)+(i%4)*1.7;
    return [x+r*cos(a)+.10*sin(t*.7+i*2.3), y+r*sin(a)+.10*sin(t*.53+i*1.1), z+.75*H(i,17)+.08*sin(t*.9+i), flow+.28*sin(t*.6+i*1.7), .12*sin(t*.8+i), .1*sin(t*.7+i*3)];
  },
  (i,t) => {
    const [x,y,z,h] = [[3.5,1.15,.62,-2.2],[-2.75,14.55,.75,.7],[12.75,13.4,1.3,-.6]][i], s = t*.11+i*2;
    return [x+.42*sin(s), y+.22*sin(s*1.7+1), z+.12*sin(s*2.3), h+.5*sin(s*.8+i), .1*sin(s*1.9), .08*sin(s*1.3)];
  },
  (i,t) => {
    const s = t*.09+i*2.2;
    return [8.75+1.55*i+.32*sin(s), -2.42+.16*sin(s*1.6), 1.72+.16*sin(s*1.25+i), (i===1 ? 0 : PI)+.45*sin(s*.7+i), .10*sin(s*1.4), 0];
  },
  (i,t) => {
    // It jets, glides and rocks as its shell swings under its float.
    const s = t*.13+i*2.4, jet = (t*.42+i*.37)%1;
    return [8.9+1.5*i+.36*sin(s), 18.4+.13*cos(s*1.3), 1.62+.2*sin(s*.9+i)+.03*ease(1-jet), (i===1 ? PI : 0)+.4*sin(s*.6), .16*sin(jet*tau)*Math.exp(-jet*2.4), .06*sin(s*2)];
  },
  ...[0,1].map(k => (i,t) => {
    // Each jelly climbs on its beat and sinks again, circling its column.
    const n = k ? 4 : 9, a = i*2.4+t*.05*(i%2 ? 1 : -1), r = (k ? .34 : .5)*sqrt((i+.5)/n), s = t*(.052+.02*H(i,24+k))+H(i,26+k)*tau;
    return [columns[k][0]+r*cos(a), columns[k][1]+r*sin(a), (k ? 2.95 : 2.35)+(k ? .82 : 1.42)*sin(s), a*1.7, .16*sin(s*2.1+i), .14*cos(s*1.7+i)];
  })
];

const each = (n,f) => Array.from({length:n},(_,i) => f(i));
const sizes = [1.14,.97, .55,.55,.55,.5, .86,.8, .9,.82,
  ...each(counts[4],i=>.2+.06*H(i,8)), ...each(counts[5],i=>.29+.06*H(i,9)), ...each(counts[6],i=>.92+.2*H(i,18)), ...each(counts[7],i=>1.04-.09*i),
  ...each(counts[8],i=>.42+.05*H(i,19)), ...each(counts[9],i=>.27+.05*H(i,20)), ...each(counts[10],i=>.145+.05*H(i,21)),
  ...each(counts[11],i=>.62-.05*i), ...each(counts[12],i=>.62-.05*i), ...each(counts[13],i=>.52-.05*i), ...each(counts[14],i=>.38+.16*H(i,22)), ...each(counts[15],i=>.56+.12*H(i,23))];
const beats = [t=>t*1.25, t=>t*1.25+2, ...[0,1,2,3].map(k=>t=>t*3.1+k*1.7), t=>t*1.05, t=>t*1.05+1.7,
  t=>t*1.1+4.6*sin(t*.13), t=>t*1.1+1+4.6*sin(t*.13+2.4),
  ...each(counts[4],i=>t=>t*(12+3*H(i,10))+i*.7), ...each(counts[5],i=>t=>t*(10+2*H(i,11))+i), ...each(counts[6],i=>t=>t*3+i*1.3), ...each(counts[7],i=>t=>t*1.75+i*1.1),
  ...each(counts[8],i=>t=>t*3.6+i), ...each(counts[9],i=>t=>t*6.5+i*1.3), ...each(counts[10],i=>t=>t*8+i*2), ...each(counts[11],i=>t=>t*2.2+i*2), ...each(counts[12],i=>t=>t*1.3+i*2),
  ...each(counts[13],i=>t=>t*1.7+i*2), ...each(counts[14],i=>t=>t*(2.1+.5*H(i,28))+i*1.9), ...each(counts[15],i=>t=>t*(1.9+.4*H(i,29))+i*1.7)];
const lean = i => i<mantasAt ? .8 : i<turtlesAt ? 1.5 : i<sardinesAt ? .9 : i<hammersAt ? .45 : i<raysAt ? .9 : i<firsts[8] ? 1.6 : .5;

// Heading and pitch follow the motion between neighbouring moments. Banking
// leans each animal into its turn, most for mantas, least for small fish.
export function aquarium(clock) {
  // Start the story with the nearer whale shark entering from the left, close to the glass.
  const t = clock+46, h = .12;
  const [a,b,c] = [t-h,t,t+h].map(time => place(time, obstacles(time)));
  const poses = new Float32Array(total*8);
  for (let i=0;i<swimmers;i++) {
    // Plain numbers here: this runs for every animal on every frame.
    const p = a[i], q = b[i], r = c[i], x = r[0]-p[0], y = r[1]-p[1];
    const pitch = atan2(r[2]-p[2],hypot(x,y));
    let turn = atan2(r[1]-q[1],r[0]-q[0])-atan2(q[1]-p[1],q[0]-p[0]);
    turn = ((turn+PI)%tau+tau)%tau-PI;
    const bank = -lean(i)*turn/(2*h)*(i<sardinesAt || i>=hammersAt && i<firsts[8]?1:.25), k = i*8;
    poses[k] = q[0]; poses[k+1] = q[1]; poses[k+2] = q[2];
    poses[k+3] = sizes[i];
    poses[k+4] = atan2(y,x);
    poses[k+5] = beats[i](clock);
    poses[k+6] = max(-.8,min(.8,pitch));
    poses[k+7] = max(-.6,min(.6,bank));
  }
  drifters.forEach((at,kind) => {
    for (let i=0;i<counts[10+kind];i++) {
      const k = (firsts[10+kind]+i)*8, [x,y,z,heading,pitch,bank] = at(i,t);
      poses.set([x,y,z,sizes[k/8],heading,beats[k/8](clock),pitch,bank],k);
    }
  });
  return poses;
}


const faunaVertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
layout(location=4) in float who;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform int chosen;
uniform float clockTime, lift;
out vec3 world, local, turn, rest;
flat out int material, picked, which;
// Bank about the body axis, pitch the nose, then turn to the heading.
vec3 attitude(vec3 v, vec4 m) {
  float cb=cos(m.w), sb=sin(m.w), cp=cos(m.z), sp=sin(m.z), cy=cos(m.x), sy=sin(m.x);
  v = vec3(v.x, v.y*cb-v.z*sb, v.y*sb+v.z*cb);
  v = vec3(v.x*cp-v.z*sp, v.y, v.x*sp+v.z*cp);
  return vec3(v.x*cy-v.y*sy, v.x*sy+v.y*cy, v.z);
}
void main() {
  local = point.xyz;
  rest = surface;
  material = int(point.w);
  vec3 p = local, n = surface;
  float beat = motion.y;
  which = int(who);
  picked = which == chosen ? 1 : 0;
  if (material >= 24 && material < 60) {
    // Kelp. pose: holdfast and height; motion: heading and the swell's phase.
    float height = pose.w, anchor = material >= 32 ? ${kelpFirst}+${kelpStep}*float((material-32)/2) : 0.;
    p.z += (height-1.)*(material >= 32 ? anchor : p.z);
    vec4 yaw = vec4(motion.x,0.,0.,0.);
    vec3 at = attitude(p,yaw);
    // Two slow swells bend each plant from its holdfast, more toward the crown.
    float u = clamp(at.z/height,0.,1.2), g = pow(u,1.6);
    float a = clockTime*.55+motion.y-1.8*u, b = clockTime*.31+1.7*motion.y+.9-1.1*u;
    vec2 c = vec2(.11,.05)*sin(a)+vec2(-.03,.07)*sin(b);
    vec2 dc = -1.8*vec2(.11,.05)*cos(a)-1.1*vec2(-.03,.07)*cos(b);
    vec2 shift = height*g*c, slope = 1.6*pow(u,.6)*c+g*dc;
    // Blades also flutter about their bladders.
    if (material >= 32) {
      float reach = length(at.xy), f = float(material);
      shift += .05*reach*vec2(sin(clockTime*1.1+motion.y*2.+f), cos(clockTime*.83+motion.y+f*1.3));
    }
    world = pose.xyz+at+vec3(shift,0.);
    vec3 m = attitude(n,yaw);
    // The bend shears x and y with height; its inverse transpose tilts the normal.
    turn = vec3(m.xy, m.z-dot(slope,m.xy));
  } else {
  if (material == 17 || material == 61) {
    // A wave runs out along each wing and back toward the tail. An eagle ray's wings are shorter and beat harder.
    float wide = material == 17 ? 1.9 : 1.15;
    float q = abs(p.y)/wide, side = sign(p.y);
    float ph = beat-2.6*q+1.1*p.x;
    // A delayed trailing edge follows the power stroke.
    p.z += .087*q*q*sin(ph-1.35)*smoothstep(.1,.65,-p.x);
    p.y += .042*sin(beat*.62+3.*p.x)*smoothstep(wide*.41,wide*.97,-p.x);
    float height = material == 17 ? .34 : .30, raised = height*pow(q,1.6);
    float slope = side*(height*1.6*pow(q,.6)*sin(ph)-raised*2.6*cos(ph))/wide;
    p.z += raised*sin(ph);
    float c = inversesqrt(1.+slope*slope), s = slope*c;
    n = vec3(n.x, n.y*c-n.z*s, n.y*s+n.z*c);
  } else if (material == 23) {
    // Turtle flippers hinge at the shell and feather on the return stroke.
    bool front = p.x > -.15, rear = p.x < -.38;
    float hinge = front ? .27 : .17;
    if ((front || rear) && abs(p.y) > hinge) {
      float side = sign(p.y);
      float a = side*(front ? .55*sin(beat) : .28*sin(beat+1.6));
      float c = cos(a), s = sin(a);
      vec2 yz = vec2(p.y-side*hinge, p.z);
      if (front) p.x -= .18*abs(yz.x)*cos(beat);
      p.yz = vec2(side*hinge+yz.x*c-yz.y*s, yz.x*s+yz.y*c);
      n.yz = vec2(n.y*c-n.z*s, n.y*s+n.z*c);
    }
  } else if (material == 66) {
    // The hem of a cuttlefish ripples from head to tail, more toward its edge.
    float edge = smoothstep(.0,.05,abs(p.y)-.175*pow(max(0.,sin(3.14159*min(1.,(p.x+.56)/.98))),.55)+.04);
    p.z += .034*edge*sin(beat*2.4+p.x*17.);
    n.x -= .5*edge*cos(beat*2.4+p.x*17.)*n.z;
  } else if (material == 65) {
    // Its arms sway together below the eyes.
    float t = max(0.,p.x-.44);
    p.z += .16*t*sin(beat*.7+t*5.); p.y += .10*t*sin(beat*.53+2.);
  } else if (material == 69) {
    // Leaves follow the water; the body under them hardly moves.
    float loose = length(p.xz-vec2(-.1,.02));
    p.y += .05*loose*sin(beat+p.x*7.+p.z*5.); p.z += .02*loose*sin(beat*.8+p.x*9.);
  } else if (material == 71) {
    float t = max(0.,-.32-p.x);
    p.y += t*.22*sin(beat*1.3+p.z*40.); p.z += t*.18*sin(beat*1.1+p.y*50.);
  } else if (material != 18 && material != 22 && material != 67 && material != 68 && material != 70) {
    // Fish bend behind a stiff head. x: head, y: body length, z: amplitude, w: wavenumber.
    vec4 k = material == 16 ? vec4(1.,3.7,.21,1.15) : material == 60 ? vec4(.45,1.7,.17,2.7) : material == 21 ? vec4(.2,.8,.05,6.) : material == 62 || material == 63 ? vec4(.12,.75,.05,5.) : vec4(.22,.82,.085,6.3);
    // Fin tips feather without opening seams at the shoulder.
    float gain = material==16 ? 1. : material==60 ? .4 : 3.;
    float span = gain*max(0.,abs(p.y)-(material==16 ? .54 : material==60 ? .5 : material>=62 ? .085 : .071));
    float frequency = material==16 ? 1. : 5.;
    float phase = beat*(material==16 ? .76 : .61)+p.x*frequency;
    float amplitude = material==16 ? .114 : .09;
    float feather = amplitude*sin(phase);
    p.z += span*feather;
    // Inverse transpose of the feather displacement in both surface axes.
    n.x -= span*frequency*amplitude*cos(phase)*n.z;
    if(span>0.) n.y -= sign(p.y)*gain*feather*n.z;
    float d = max(0.,k.x-p.x)/k.y;
    float sway = k.z*d*d, ph = beat+k.w*p.x;
    float slope = -2.*k.z*d/k.y*sin(ph)+sway*k.w*cos(ph);
    p.y += sway*sin(ph);
    float c = inversesqrt(1.+slope*slope), s = slope*c;
    n.xy = vec2(n.x*c-n.y*s, n.x*s+n.y*c);
  }
  world = pose.xyz+pose.w*attitude(p,motion);
  turn = attitude(n,motion);
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`;
const faunaFragment = `#version 300 es
precision highp float;
in vec3 world, local, turn, rest;
flat in int material, picked, which;
uniform float clockTime;
uniform vec4 eye;
uniform float stature;
out vec4 color;
${waterLight}
${castShadow}
${sea}
// Whale shark: pale stripes and rows of spots behind the gills, dense spots on
// the head, a white belly, five gill slits and a wide terminal mouth.
vec3 sharkSkin(vec3 p, vec3 b) {
  float ang = atan(p.z+.04, abs(p.y));
  float back = smoothstep(-.42,-.05,b.z);
  vec3 dark = vec3(.1,.17,.23)+.04*noise(p.xy*3.1+p.z);
  vec3 pale = vec3(.8,.84,.82);
  float mark = 0.;
  if (p.x < 1.02) {
    vec2 g = vec2(p.x*4.6, ang*2.6), f = fract(g), cell = floor(g);
    // Hand-drawn irregularity: stripes wander a little and fade toward the belly.
    float wobble = .07*(noise(vec2(cell.x*1.7, g.y*.9))-.5);
    float stripe = .63*smoothstep(.448,.484,abs(fract(g.x+wobble)-.5));
    float band = step(.475,abs(f.y-.5))*.45;
    vec2 spot = vec2(.5,.5)+(vec2(hash(cell),hash(cell+7.))-.5)*.28;
    float radius=.15+.076*hash(cell+3.);
    float dotMark = 1.-smoothstep(radius-.025,radius+.025,length((f-spot)*vec2(1.,.8)));
    mark = max(max(stripe,band*.85),dotMark);
    if (p.x < -2.5) mark *= .4;
  } else {
    vec2 g = vec2(p.x*12., ang*7.), f = fract(g), cell = floor(g);
    vec2 spot = .5+(vec2(hash(cell),hash(cell+3.))-.5)*.5;
    mark = step(.25,hash(cell+11.))*step(length(f-spot),.21);
  }
  vec3 c = mix(pale, mix(dark,vec3(.86,.93,.9),mark), back);
  if(abs(p.y)>.56) {
    vec2 uv=p.xy*7.5;
    float speck=1.-smoothstep(.1,.2,length(fract(uv)-.5));
    c=mix(c,vec3(.73,.87,.9),speck*.8);
  }
  float slit = fract((p.x-.72)/.105);
  if (p.x>.72 && p.x<1.2 && slit<.16 && ang>-.55 && ang<.45) c *= .36;
  if (p.x>2. && abs(p.y)<.42 && abs(p.z+.1+.08*p.y*p.y)<.016) c = vec3(.035,.04,.05);
  return c;
}
vec3 mantaSkin(vec3 p, vec3 b) {
  float top = smoothstep(-.15,.15,b.z);
  float q = abs(p.y);
  vec3 dorsal = vec3(.02,.024,.031);
  float shoulder = p.x+.5*q;
  float marks = step(.38,shoulder)*step(shoulder,.68)*step(.3,q)*step(q,1.18)*step(p.x,.38);
  marks *= step(.45,noise(p.xy*8.)+.32);
  dorsal = mix(dorsal, vec3(.6,.64,.64), marks*.9);
  dorsal += vec3(.04,.05,.06)*smoothstep(.4,1.,noise(p.xy*20.));
  vec3 belly = vec3(.86,.88,.87);
  if (p.x>.02 && p.x<.35 && q>.2 && q<.34 && abs(fract((p.x-.02)/.066)-.5)>.38) belly = vec3(.18,.18,.2);
  vec2 g = floor(p.xy*16.);
  if (p.x>-.45 && p.x<0. && q<.45 && hash(g)>.8 && length(fract(p.xy*16.)-.5)<.32) belly = vec3(.1,.1,.12);
  float edge = -.8+.5*pow(max(0.,(q-.25)/1.65),1./1.6);
  if (p.x < -.3 && p.x < edge+.07) belly *= .4;
  if (p.x > .5) belly = q < .3 ? vec3(.05) : vec3(.03);
  if (p.x > .55 || p.x < -.76) dorsal = vec3(.025,.028,.034);
  dorsal+=vec3(.055,.12,.15)*smoothstep(.62,1.9,q);
  return mix(belly, dorsal, top);
}
uniform sampler2D grown;
// Emperor angelfish: gold stripes on blue, a black mask edged in pale blue, a dark shoulder and a gold tail.
vec3 emperorSkin(vec3 p) {
  // Each fish wears its own part of the pattern.
  vec2 at = vec2(p.x*.62+float(which)*.37, p.z*.86+float(which)*.23);
  float stripe = smoothstep(.36,.62,texture(grown,at).r);
  vec3 c = mix(vec3(.05,.13,.62), vec3(1.,.80,.16), stripe);
  c = mix(c, vec3(.02,.03,.10), (1.-smoothstep(.0,.03,abs(p.x-.16+.25*p.z*p.z)-.035))*.92);
  if (p.x > .2) c = mix(vec3(.20,.42,.86), vec3(.90,.93,.96), smoothstep(.36,.43,p.x));
  float mask = abs(p.x-.315-.35*(p.z-.05));
  c = mix(c, vec3(.35,.72,1.), (1.-smoothstep(.05,.062,mask))); c = mix(c, vec3(.02,.02,.07), (1.-smoothstep(.036,.045,mask)));
  if (p.x < -.44) c = vec3(1.,.74,.10);
  if (p.z < -.29) c = mix(c, vec3(.10,.30,.95), .8);
  return c;
}
vec3 tangSkin(vec3 p) {
  vec3 blue = vec3(.03,.16,.98), c = blue;
  // A painter's palette in black, with a thumb hole of blue behind the head.
  float d = length((p.xz-vec2(-.08,.055))*vec2(1.,1.75)), hole = length((p.xz-vec2(-.10,.02))*vec2(1.,1.5));
  c = mix(c, vec3(.012,.014,.05), (1.-smoothstep(.28,.30,d))*smoothstep(.115,.135,hole)*step(p.x,.40));
  if (abs(p.z-.05-.1*(p.x-.2)) < .024 && p.x > .1 && p.x < .37) c = vec3(.012,.014,.05);
  float tail = (-p.x-.41)-abs(p.z)*.9;
  if (tail > -.03) c = mix(vec3(.012,.014,.05), vec3(1.,.84,.08), smoothstep(-.01,.0,tail));
  return c;
}
// Cuttlefish: bars and marbling that travel over the skin, and a pale ring along the hem.
vec3 cuttleSkin(vec3 p, float up, out float shine) {
  float t = clockTime+float(which)*9.;
  float maze = texture(grown,p.xy*1.5+float(which)*.31).b, blot = texture(grown,p.xy*.62+.2).a;
  float cloud = smoothstep(.25,.95,sin(p.x*13.-t*2.6+2.*blot)*.5+.5)*(.5+.5*sin(t*.23+float(which)*2.));
  vec3 rest = mix(vec3(.80,.66,.46), vec3(.42,.20,.10), smoothstep(.30,.70,maze*.6+blot*.4));
  vec3 c = mix(rest, vec3(.16,.05,.045), cloud*.85);
  float mood = smoothstep(.55,.95,sin(t*.11+float(which)*2.1));
  c = mix(c, mix(vec3(.95,.90,.80), vec3(.55,.16,.30), maze), mood*.55);
  shine = .5;
  return mix(vec3(.86,.80,.72), c, smoothstep(-.5,.1,up));
}
vec3 eyeOf(vec3 p, vec3 c, float x, float z, float r) {
  float d = length(vec2(p.x-x, p.z-z));
  if (d < r) return d < r*.55 ? vec3(.01) : vec3(.78,.72,.55);
  return c;
}
vec3 skin(vec3 p, vec3 b, out float gloss, out float silver) {
  gloss = .35;
  silver = 0.;
  if (material >= 24 && material < 60) {
    // Giant kelp: an olive stipe, glossy bladders and golden, corrugated blades.
    gloss = .3;
    if (material == 24) return vec3(.3,.21,.07)*(.8+.4*noise(vec2(p.z*40.,p.x*90.)));
    if (material % 2 == 1) { gloss = .9; return vec3(.62,.46,.14); }
    float ridge = .5+.5*sin(dot(p,vec3(1.,1.,1.4))*150.+3.*noise(p.xy*30.));
    vec3 c = mix(vec3(.5,.34,.08), vec3(.78,.6,.2), noise(p.xy*21.+p.z*13.));
    return c*(.84+.2*ridge);
  }
  if (material == 16) return sharkSkin(p,b);
  if (material == 17) { gloss = .3; return mantaSkin(p,b); }
  if (material == 60) {
    // Bronze above, white below, with dusky tips.
    vec3 c = mix(vec3(.86,.87,.84), mix(vec3(.30,.31,.29),vec3(.40,.38,.32),noise(p.xy*4.)), smoothstep(-.35,.25,b.z+.25*step(.9,p.x)));
    float slit = fract((p.x-.36)/.055);
    if (p.x > .36 && p.x < .62 && slit < .18 && abs(p.z+.01) < .075 && abs(p.y) > .1) c *= .4;
    if (abs(p.y) > .38 && p.x < .3) c *= .55;
    return c;
  }
  if (material == 61) {
    // White rings and spots, grown by the same rule as the angelfish's stripes with the balance tipped.
    gloss = .45;
    float spot = smoothstep(.45,.75,texture(grown,p.xy*.92+float(which)*.29).g), near = (1.-smoothstep(.2,.5,abs(p.y)));
    vec3 top = mix(vec3(.035,.055,.10), vec3(.90,.95,.94), spot*(1.-smoothstep(.42,.66,p.x)));
    if (p.x < -.5) top = vec3(.03,.035,.05);
    return mix(vec3(.90,.92,.90)*(p.x > .1 && p.x < .3 && abs(p.y) < .16 && fract(p.x*22.) < .2 ? .5 : 1.), top, smoothstep(-.12,.2,b.z));
  }
  if (material == 62) { gloss = .5; return eyeOf(p,emperorSkin(p),.335,.045,.020); }
  if (material == 63) { gloss = .5; return eyeOf(p,tangSkin(p),.38,.055,.020); }
  if (material == 64) {
    gloss = .5; silver = .12;
    vec3 c = mix(vec3(1.,.72,.42), vec3(1.,.34,.10), smoothstep(-.6,.3,b.z));
    c = mix(c, vec3(.78,.30,.86), (1.-smoothstep(.0,.02,abs(p.z-.02-.28*(p.x-.36))-.010))*step(.18,p.x));
    if (p.x < -.5 || p.z > .17) c = mix(c, vec3(.95,.38,.62), .7);
    return eyeOf(p,c,.385,.02,.028);
  }
  if (material == 65) return cuttleSkin(p,b.z,gloss);
  if (material == 66) {
    // The hem is clear skin with a blue-green line where it joins.
    float t = noise(p.xy*60.);
    gloss = .7;
    return mix(vec3(.72,.62,.52), vec3(.10,.75,.80), step(.6,t))*1.05;
  }
  if (material == 67) {
    // A W-shaped pupil in a gold eye.
    vec2 q = vec2(p.x-.355,p.z-.034)*46.;
    float w = abs(q.y+.35-.55*abs(abs(q.x)-.55));
    gloss = 1.;
    return w < .19 && abs(q.x) < 1.15 ? vec3(.01) : mix(vec3(.62,.44,.16),vec3(.90,.76,.42),noise(q*3.));
  }
  if (material == 68 || material == 69) {
    // Gold and olive, barred with pale blue across the belly; the leaves thin to amber.
    vec3 c = mix(vec3(.62,.46,.12), vec3(.36,.38,.10), noise(p.xz*18.));
    if (material == 69) return mix(vec3(.72,.56,.12), vec3(.34,.48,.14), noise(p.xz*9.+3.))*1.1;
    float bar = smoothstep(.40,.46,abs(fract(p.x*17.)-.5));
    c = mix(c, vec3(.55,.66,.86), bar*step(p.x,.06)*step(-.4,p.x)*.9);
    if (p.x > .24) c = mix(c, vec3(.74,.60,.30), .6);
    return c;
  }
  if (material == 70) {
    // Rust stripes follow the whorls and stop before the mouth, where new shell is still plain.
    float r = length(p.xz)+1e-4, a = atan(p.z,-p.x), s = log(r/.43)/${whorl.toFixed(3)};
    float band = sin((a-s*.0)*9.+2.2*noise(vec2(a*2.,abs(p.y)*9.))+abs(p.y)*16.);
    float old = smoothstep(-.35,.55,p.z+.55*p.x+.16)*(1.-smoothstep(.18,.46,abs(p.y)*2.2));
    gloss = .85;
    vec3 c = mix(vec3(.95,.90,.80), vec3(.66,.22,.10), smoothstep(-.05,.35,band)*old);
    return r < .06 ? vec3(.10,.07,.06) : c;
  }
  if (material == 71) return mix(vec3(.90,.78,.66), vec3(.62,.26,.16), smoothstep(.35,.65,noise(vec2(p.x*30.,p.y*40.))));
  if (material == 18) { gloss = 1.; return vec3(.008,.01,.014); }
  float ang = atan(p.z, abs(p.y));
  float back = smoothstep(.3,.72,b.z);
  if (material == 19) {
    vec3 c = mix(vec3(.64,.69,.72), vec3(.05,.24,.32), back);
    if (p.x>-.22 && p.x<.28 && abs(ang-.42)<.1 && length(vec2(fract((p.x+.22)/.072)-.5,(ang-.42)*4.))<.3) c = vec3(.03,.04,.05);
    c+=vec3(.19,.26,.24)*(1.-smoothstep(.002,.01,abs(p.z+.009)))*step(p.x,.28);
    c = eyeOf(p,c,.385,.012,.022);
    if (p.x < -.5) c = mix(c, vec3(.32,.42,.48), .6);
    silver = (1.-back)*.85;
    gloss = .65;
    return c;
  }
  if (material == 20) {
    vec3 c = mix(vec3(.88,.82,.86), vec3(.22,.45,.9), smoothstep(-.45,-.05,b.z));
    if ((ang > .62 && p.x < .3) || p.x < -.47) c = vec3(.98,.78,.12);
    c=mix(c,vec3(.06,.71,.88),.68*(1.-smoothstep(.004,.014,abs(p.z-.031+.044*p.x))));
    c = eyeOf(p,c,.385,.02,.026);
    silver = .3;
    gloss = .5;
    return c;
  }
  if (material == 21) {
    vec3 c = vec3(.15,.16,.18);
    if (abs(ang) < .31) c = vec3(.053,.062,.072);
    if (abs(abs(ang)-.36)<.081) c = vec3(.85,.84,.76);
    if (p.x > .12 && b.z > .6 && fract(p.x*58.) < .4) c *= .55;
    if (p.x < -.5 || p.z > .06) c = mix(c, vec3(.85), .35);
    return eyeOf(p,c,.43,.015,.016);
  }
  if (material == 22) {
    gloss = .55;
    if (b.z < -.2) return mix(vec3(.8,.7,.44), vec3(.48,.38,.22), step(.45,abs(fract(p.x*4.)-.5))+step(abs(p.y),.008));
    // Overlapping scutes, each with tortoiseshell flames radiating from its centre.
    vec2 g = p.xy*vec2(4.,4.6), cell = floor(g);
    float near = 9., second = 9.;
    vec2 centre;
    for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
      vec2 k = cell+vec2(i,j), at = k+.5+(vec2(hash(k),hash(k+5.))-.5)*.5;
      float d = length(g-at);
      if (d < near) { second = near; near = d; centre = at; }
      else if (d < second) second = d;
    }
    vec2 rel = g-centre;
    float flame = noise(vec2(atan(rel.y,rel.x)*2.3+hash(centre)*20., length(rel)*5.));
    vec3 c = mix(vec3(.5,.28,.08), vec3(.12,.06,.03), smoothstep(.42,.62,flame));
    c = mix(c, vec3(.78,.5,.17), (1.-smoothstep(.12,.3,flame))*.8);
    c*=.88+.12*cos(length(rel)*29.+flame*4.);
    if (second-near < .07) c = vec3(.07,.045,.025);
    return c;
  }
  // Turtle skin: dark scales outlined in pale cream, a horn-coloured beak.
  vec2 g = vec2(p.x, p.y+p.z)*17., cell = floor(g);
  float near = 9., second = 9.;
  for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
    vec2 k = cell+vec2(i,j);
    float d = length(g-k-.5-(vec2(hash(k),hash(k+2.))-.5)*.6);
    if (d < near) { second = near; near = d; } else if (d < second) second = d;
  }
  vec3 c = mix(vec3(.2,.16,.1), vec3(.5,.45,.34), (1.-smoothstep(-.5,-.1,b.z)));
  if (second-near < .12) c = vec3(.68,.62,.47);
  if (p.x > .86) c = vec3(.38,.32,.22);
  gloss = .25;
  return c;
}
vec3 creature() {
  vec3 viewer = vec3(eye.xy,stature);
  vec3 V = normalize(viewer-world);
  vec3 N = normalize(turn);
  float gloss, silver;
  vec3 albedo = skin(local, normalize(rest), gloss, silver);
  vec3 L = normalize(vec3(.12,.3,1.));
  float depth = max(0.,${tank.top.toFixed(2)}-world.z);
  // The small tanks in the passages have a lamp of their own.
  bool sea1 = submerged(world);
  if (!sea1) depth = 2.;
  float sun = sea1 ? occlusion(world+N*.06) : .85;
  float wrap = clamp((dot(N,L)+.45)/1.45,0.,1.);
  // The net of light slides over a back as the animal swims through it.
  float ca = caustic(world.xy-vec2(.0994,.2982)*(world.z-${tank.top.toFixed(2)}),clockTime)*smoothstep(-.1,.75,N.z);
  // Open water lights a body from every side; the sun adds shape and caustics.
  vec3 tint = sea1 ? vec3(1.05,1.05,.98)*daylight(world.z) : vec3(.85,.95,1.);
  vec3 ambient = mix(vec3(.055,.15,.21), vec3(.16,.40,.50), smoothstep(-.7,.9,N.z));
  vec3 rgb = albedo*(ambient+tint*sun*(wrap*.95+ca*2.1));
  rgb += tint*sun*gloss*pow(max(dot(N,normalize(L+V)),0.),gloss>.9?90.:36.)*.9;
  if (silver > 0.) {
    vec3 R = reflect(-V,N);
    vec3 sky = mix(vec3(.02,.1,.18), vec3(.45,.88,1.), smoothstep(-.25,.85,R.z));
    // Mirror-like scales flash as a fish turns its flank toward the light.
    rgb = mix(rgb, sky*(.75+.35*sun+ca), silver*(.5+.5*pow(1.-clamp(dot(N,V),0.,1.),2.)));
  }
  // Leaves, hems and arms let light through.
  if (material == 66 || material == 69) rgb += albedo*tint*.35;
  // A thin blade glows gold where the sun shines through it from behind.
  if (material >= 32 && material < 60 && material % 2 == 0) rgb += albedo*tint*sun*vec3(1.,.82,.36)*max(0.,-dot(N,L))*1.2;
  float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
  rgb += rim*vec3(.02,.14,.2)*.7;
  // The guide's chosen animal: a warm rim and a slow, gentle glow.
  if (picked == 1) rgb += (rim*1.4+.06+.04*sin(clockTime*2.))*vec3(1.,.8,.45);
  return through(rgb,viewer,world);
}
void main() {
  color = vec4(pixelate(creature()),1.);
}`;

export const reefSources = [faunaVertex, faunaFragment];
export function shoal(gl, scene) {
  const program = compile(gl, faunaVertex, faunaFragment), film = jellyPass(gl, scene), jellies = 14;
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,"grown"),12);
  const [eye, scale, chosen, clock, raise, shade, stature] = ["eye","scale","chosen","clockTime","lift","casters","stature"].map(name => gl.getUniformLocation(program,name));
  // Each model gets its own vertex array, so the scene's attribute and index
  // state is untouched. Shared vertices are welded into an index buffer, which
  // lets the GPU shade each one once instead of up to six times.
  // An instance is nine numbers: pose, motion and which one of its kind it is. A frame packs only those in
  // view, into a stretch of the buffer that belongs to their model.
  const wide = 9, ready = (mesh, buffer, first) => {
    const {vertices, index} = weld(mesh);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3,3,gl.FLOAT,false,28,16);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for (const [loc,size,at] of [[1,4,0],[2,4,4],[4,1,8]]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,wide*4,(first*wide+at)*4);
      gl.vertexAttribDivisor(loc,1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {vao, count:index.length, type:index instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, first, n:0};
  };
  // Small animals have a second, coarser model for when they are a few dozen pixels long.
  const herd = gl.createBuffer(), coarse = {4:() => fish("sardine",true), 5:() => fish("fusilier",true), 8:() => discFish("angelfish",true), 9:() => discFish("tang",true), 10:() => fish("anthias",true)};
  let room1 = total;
  const swimmingModels = [whaleShark(), fish("remora"), manta(), turtle(), fish("sardine"), fish("fusilier"), hammerhead(), eagleRay(),
    discFish("angelfish"), discFish("tang"), fish("anthias"), cuttlefish(), seaDragon(), nautilus(), moonJelly(), seaNettle()];
  const models = swimmingModels.map((mesh,k) => {
    const near = ready(mesh,herd,firsts[k]), far = coarse[k] && ready(coarse[k](),herd,room1);
    if (far) room1 += counts[k];
    return {near, far};
  });
  const packed = new Float32Array(room1*wide);
  // Kelp keeps its poses here and is sorted the same way: near, far and the light bed of a slow device.
  const beds = gl.createBuffer(), most = 220;
  const forest = [ready(kelp(),beds,0), ready(kelp(false,true),beds,most), ready(kelp(true),beds,2*most)];
  const planted = new Float32Array(3*most*wide);
  let bed = [];
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  let poses, uploaded;
  // Shadows and the draw use the same moment; compute it once.
  const at = t => {
    if (t !== uploaded) {
      poses = aquarium(t);
      uploaded = t;
    }
    return poses;
  };
  // How far ahead a ball of radius r is, or -1 when it is out of the picture.
  function ahead([x,y,s,c], zoom, u, v, r) {
    const z = (u-x)*s+(v-y)*c, side = abs((u-x)*c-(v-y)*s);
    return z > -r && side*zoom < z+r*sqrt(1+zoom*zoom) ? max(0,z) : -1;
  }
  function muster(view, zoom) {
    models.forEach(({near, far},k) => {
      near.n = 0;
      if (far) far.n = 0;
      for (let i=0;i<counts[k];i++) {
        const o = (firsts[k]+i)*8, size = poses[o+3], z = ahead(view,zoom,poses[o],poses[o+1],size*girth[k]);
        if (z < 0) continue;
        const to = far && z > 17*size*zoom ? far : near, at = (to.first+to.n++)*wide;
        for (let q=0;q<8;q++) packed[at+q] = poses[o+q];
        packed[at+8] = i;
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER,herd);
    gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STREAM_DRAW);
  }
  const draw = (t, view, zoom, lift, pick, shadows, light = false) => {
    at(t);
    muster(view,zoom[0]);
    for (const plant of forest) plant.n = 0;
    bed.forEach((plant,i) => {
      if (light && i%2) return;
      const z = ahead(view,zoom[0],plant[0],plant[1],.8);
      if (z < 0) return;
      const to = forest[light ? 2 : z > 6.5*zoom[0] ? 1 : 0];
      planted.set(plant,(to.first+to.n++)*wide);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER,beds);
    gl.bufferData(gl.ARRAY_BUFFER,planted,gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.useProgram(program);
    gl.uniform4f(eye,...view.slice(0,4));
    gl.uniform1f(stature,view[4]);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,t);
    gl.uniform1f(raise,lift);
    gl.uniform4fv(shade,shadows);
    const stamp = ({vao, count, type, n}) => {
      if (!n) return;
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES,count,type,0,n);
    };
    gl.uniform1i(chosen,-1);
    forest.forEach(stamp);
    models.slice(0,jellies).forEach(({near, far},k) => {
      gl.uniform1i(chosen, pick>=firsts[k] && pick<firsts[k]+counts[k] ? pick-firsts[k] : -1);
      stamp(near);
      if (far) stamp(far);
    });
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
  // Jellies are clear, so they are drawn after everything solid, with blending on.
  draw.film = (t, view, zoom, lift, pick) => film(t, view, zoom, lift, models.slice(jellies).filter(({near}) => near.n).map(({near}) => {
    const k = firsts.indexOf(near.first);
    return { ...near, picked:pick>=near.first && pick<near.first+counts[k] ? pick-near.first : -1 };
  }));
  // Plant the room's kelp; returns its rest pose for the static shadow map.
  draw.plant = strands => {
    const poses = kelpBed(strands);
    // Position, height, heading and phase, padded to an instance's nine numbers.
    bed = poses.slice(0,most).map(b => [...b,0,0,0]);
    return kelpShadow(poses);
  };
  draw.at = at;
  draw.poses = () => poses || aquarium(0);
  return draw;
}

// Shadow casters for the shader, two vec4 each: centre x, y, z and the
// heading's cosine, then the ellipse's half-length, half-width, strength and
// the heading's sine. The trigonometry is done once here, not per pixel.
export function casters(poses) {
  const out = new Float32Array(casterCount*8);
  let n = 0;
  const put = (i, back, below, rx, ry, k) => {
    const o = i*8, s = poses[o+3], h = poses[o+4];
    out.set([poses[o]-Math.cos(h)*back*s, poses[o+1]-Math.sin(h)*back*s, poses[o+2]-below*s, Math.cos(h), rx*s, ry*s, k, Math.sin(h)], 8*n++);
  };
  for (const i of [0,1]) { put(i,.4,0,2.5,.5,.55); put(i,.2,.35,.55,1.35,.4); }
  for (let i=mantasAt;i<turtlesAt;i++) put(i,.1,0,.72,1.75,.5);
  for (let i=turtlesAt;i<sardinesAt;i++) put(i,0,0,.62,.52,.5);
  for (let i=raysAt;i<firsts[8];i++) put(i,.05,0,.5,1.05,.5);
  return out;
}

export const models = { whaleShark, manta, turtle, fish, kelp, hammerhead, eagleRay, discFish, cuttlefish, seaDragon, nautilus, moonJelly, seaNettle };
