// Aquarium inhabitants. Animal space runs from tail (-X) to snout (+X), with +Y
// to the animal's left and +Z up. Every vertex carries a smooth normal so the
// walk shader can light skins with caustics, wet highlights and countershading.
// Markings live in the shader, keyed to these rest coordinates, so they travel
// with each body as it bends.
import { compile, waterLight, castShadow, casterCount } from "./render-passes.js?v=24725539e2";
const { sin, cos, PI, hypot, atan2, sqrt, min, max, abs } = Math;
const tau = 2*PI;

const add = (a,b) => a.map((v,i) => v+b[i]);
const sub = (a,b) => a.map((v,i) => v-b[i]);
const mul = (a,k) => a.map(v => v*k);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = a => mul(a,1/(hypot(...a)||1));
const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const bezier = (p,q,r,t) => lerp(lerp(p,q,t),lerp(q,r,t),t);

export function builder() {
  const data = [];
  // A closed loft. Each section has a center and two half-axes. shape(a,i)
  // returns the section's coefficients along those axes at angle a.
  function loft(sections, segments, material, shape = a => [cos(a),sin(a)]) {
    const grid = sections.map((s,i) => Array.from({length:segments}, (_,j) => {
      const [u,v] = shape(j*tau/segments, i);
      return add(s.c, add(mul(s.u,u), mul(s.v,v)));
    }));
    const rows = grid.length;
    const normal = (i,j) => {
      const along = sub(grid[min(rows-1,i+1)][j], grid[max(0,i-1)][j]);
      const around = sub(grid[i][(j+1)%segments], grid[i][(j+segments-1)%segments]);
      let n = unit(cross(around, along));
      // Point away from the section's spine, whichever way the axes turn.
      if (dot(n, sub(grid[i][j], sections[i].c)) < 0) n = mul(n,-1);
      return n;
    };
    const normals = grid.map((row,i) => row.map((_,j) => normal(i,j)));
    // A section that shrinks to a point borrows its neighbour's normal.
    for (const i of [0,rows-1]) normals[i] = normals[i].map((n,j) =>
      hypot(...n) > .5 ? n : normals[i ? i-1 : 1][j]);
    const put = (i,j) => data.push(...grid[i][j], material, ...normals[i][j]);
    for (let i=1;i<rows;i++) for (let j=0;j<segments;j++) {
      const k = (j+1)%segments;
      put(i-1,j); put(i,j); put(i,k);
      put(i-1,j); put(i,k); put(i-1,k);
    }
  }
  // A fin as a thin airfoil loft from a root chord to a tip. Its leading and
  // trailing edges follow quadratic curves that meet at the tip.
  function fin(le, te, thick, material, steps = 9, segments = 8, shape = a => [cos(a), sin(a)*(1+.35*cos(a))]) {
    const sections = [];
    for (let i=0;i<=steps;i++) {
      const t = i/steps;
      const a = bezier(...le,t), b = bezier(...te,t);
      const center = lerp(a,b,.5), chord = mul(sub(a,b),.5);
      const span = sub(bezier(...le,min(1,t+.02)), bezier(...le,max(0,t-.02)));
      const across = unit(cross(span,chord));
      const width = i===steps ? .002 : thick*(1-t)**.65+.003;
      sections.push({c:center, u:i===steps ? mul(chord,.05) : chord, v:mul(across,width)});
    }
    loft(sections, segments, material, shape);
  }
  function ellipsoid(center, radii, material, steps = 8, segments = 12) {
    const sections = [];
    for (let i=0;i<=steps;i++) {
      const a = -PI/2+PI*i/steps, r = cos(a);
      sections.push({c:add(center,[radii[0]*sin(a),0,0]), u:[0,radii[1]*max(r,.02),0], v:[0,0,radii[2]*max(r,.02)]});
    }
    loft(sections, segments, material);
  }
  return { loft, fin, ellipsoid, mesh: () => new Float32Array(data) };
}

// Catmull-Rom through a table of [x, halfWidth, halfHeight, centerZ] stations.
export function stations(table, count) {
  const out = [];
  for (let k=0;k<count;k++) {
    const f = k/(count-1)*(table.length-1), i = min(table.length-2, Math.floor(f)), t = f-i;
    const p0 = table[max(0,i-1)], p1 = table[i], p2 = table[i+1], p3 = table[min(table.length-1,i+2)];
    out.push(p1.map((_,c) => .5*((2*p1[c]) + (-p0[c]+p2[c])*t +
      (2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t + (-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t*t*t)));
  }
  return out;
}
export const spine = rows => rows.map(([x,w,h,z]) => ({c:[x,0,z], u:[0,w,0], v:[0,0,h]}));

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

// Unit-length fish: sardines, fusiliers and remoras share one recipe.
function fish(kind) {
  const b = builder();
  const tables = {
    sardine: [[-.5,.005,.012,0],[-.43,.02,.035,0],[-.3,.04,.075,.005],[-.1,.06,.105,.01],
      [.1,.064,.11,.005],[.28,.058,.094,0],[.4,.044,.07,-.005],[.47,.024,.04,-.01],[.5,.004,.008,-.012]],
    fusilier: [[-.5,.005,.014,0],[-.43,.022,.04,0],[-.3,.045,.095,.01],[-.1,.065,.14,.015],
      [.1,.068,.14,.01],[.28,.06,.11,0],[.4,.045,.08,-.01],[.47,.025,.045,-.015],[.5,.004,.01,-.018]],
    remora: [[-.5,.006,.01,0],[-.42,.025,.03,0],[-.25,.05,.05,0],[0,.065,.06,0],
      [.2,.07,.055,.005],[.36,.065,.045,.01],[.46,.04,.028,0],[.5,.006,.006,-.005]]
  };
  const rows = stations(tables[kind], 11);
  b.loft(spine(rows), 9, {sardine:19, fusilier:20, remora:21}[kind]);
  const m = {sardine:19, fusilier:20, remora:21}[kind];
  // Paired swept pectorals. The smaller schooling species retain a low
  // vertex budget since a single instanced draw can contain 140 fish.
  for (const s of [-1,1]) {
    b.fin([[.24,s*.054,0],[.13,s*.12,-.018],[-.012,s*.14,-.065]],
      [[.18,s*.054,-.024],[.065,s*.094,-.065],[-.012,s*.14,-.065]],.004,m,4,8);
  }
  if (kind==="remora") b.ellipsoid([.29,0,.055],[.163,.046,.016],21,8,10);
  const fork = kind==="remora" ? .07 : .14;
  b.fin([[-.45,0,.01],[-.53,0,fork*.5],[-.63,0,fork]],[[-.5,0,0],[-.55,0,fork*.3],[-.63,0,fork]], .006, m, 4, 8);
  b.fin([[-.45,0,-.01],[-.53,0,-fork*.5],[-.63,0,-fork]],[[-.5,0,0],[-.55,0,-fork*.3],[-.63,0,-fork]], .006, m, 4, 8);
  b.fin([[-.14,0,-.05],[-.21,0,-.118],[-.35,0,-.111]],
    [[-.32,0,-.035],[-.31,0,-.08],[-.35,0,-.111]],.004,m,4,8);
  const top = kind==="fusilier" ? .14 : kind==="remora" ? .05 : .105;
  b.fin([[.1,0,top-.01],[.02,0,top+.07],[-.06,0,top+.06]],[[-.12,0,top-.02],[-.1,0,top+.02],[-.06,0,top+.06]], .006, m, 4, 8);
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
const squircle = (cx,cy,ax,ay) => loop(a => [cx+ax*Math.sign(cos(a))*sqrt(abs(cos(a))), cy+ay*Math.sign(sin(a))*sqrt(abs(sin(a)))]);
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
// A blade's section crowds its points toward the edges, so its broad faces
// carry the blade's own normal instead of a rounded, tube-like gradient.
const flat = a => [Math.sign(cos(a))*abs(cos(a))**.2, sin(a)];
// A light plant, for devices that cannot keep the frame rate, keeps every
// other blade and drops the bladders.
function kelp(light = false) {
  const b = builder();
  const rows = light ? 4 : 10;
  b.loft(Array.from({length:rows}, (_,i) => {
    const t = i/(rows-1), r = .015-.007*t;
    return {c:[0,0,t], u:[r,0,0], v:[0,r,0]};
  }), light ? 5 : 6, 24);
  kelpBlades.forEach(({at,turn,length,rise},k) => {
    if (light && k%2 === 0) return;
    const out = [cos(turn),sin(turn),0], side = [-sin(turn),cos(turn),0];
    const dir = add(mul(out,cos(rise)),[0,0,sin(rise)]);
    // The bladder joins a blade to the stipe; the light bed has none, so its blades root inside the stipe.
    const base = add([0,0,at],mul(out,light ? 0 : .04)), tip = add(base,mul(dir,length));
    // The blade widens past its bladder, then narrows to a point; it droops a little.
    const mid = add(add(base,mul(dir,length*.5)),[0,0,-.03]);
    b.fin([add(base,mul(side,.012)),add(mid,mul(side,.12)),tip],
      [add(base,mul(side,-.012)),add(mid,mul(side,-.12)),tip], .004, 32+2*k, 6, 6, flat);
    if (!light) b.ellipsoid(add([0,0,at],mul(out,.024)), [.022,.017,.017], 33+2*k, 3, 5);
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

// Tank interior: x ±13.9, y 0.05 to 14.95, z −1.2 to 7.15. The viewing glass is y = 0.
// Each large animal keeps a height band or a region of its own, so paths never
// cross bodies; schools part around everything bigger than them.
const paths = {
  sharks: [{path:squircle(0,7.6,8.6,4.5), speed:.62, z:2.75, lift:.12, size:1.14},
           {path:squircle(0,8.1,10.6,5.1), speed:.55, z:5.3, lift:.1, size:.97}],
  mantas: [{path:oval(-5.4,8.2,3,2.4), speed:.5, z:6.25, size:.86},
           {path:oval(5.6,7.8,2.8,2.2,-1), speed:.46, z:6.2, size:.8}],
  turtles: [{path:oval(-3,7.6,2.4,1.5), speed:.32, z:3, size:.9},
            {path:oval(3.2,7.9,2.1,1.3,-1), speed:.29, z:4.4, size:.82}],
  stream: loop(a => [6.2*cos(a), 8+3*sin(a)*(1+.15*cos(2*a))])
};

export const species = [
  ["Whale shark", "Rhincodon typus", 2, "The largest fish alive. It filters plankton through gill pads and cruises at walking pace."],
  ["Shark sucker", "Echeneis naucrates", 4, "Remoras ride under the sharks on a suction disc that evolved from a dorsal fin."],
  ["Reef manta", "Mobula alfredi", 2, "Mantas fly with a wave that runs out along each wing. The shoulder marks are unique to each animal."],
  ["Hawksbill turtle", "Eretmochelys imbricata", 2, "Overlapping amber scutes and a narrow beak for reaching into the reef."],
  ["Japanese sardine", "Sardinops melanostictus", 140, "The bait ball mills in one direction and opens around larger animals."],
  ["Yellowtail fusilier", "Caesio cuning", 44, "A plankton-feeding stream that rides the upper current of the tank."]
];

function along(p, t, z, ahead = 0) {
  const a = p.path.at(p.speed*t+ahead), b = p.path.at(p.speed*t+ahead+.2);
  return {at:[a[0],a[1],z], dir:unit([b[0]-a[0],b[1]-a[1],0])};
}
const sharkDepth = (i,t) => { const p = paths.sharks[i]; return p.z+p.lift*sin(tau*2*p.speed*t/p.path.total+i*1.7); };
function shark(i,t,ahead = 0) {
  return along(paths.sharks[i],t,sharkDepth(i,t),ahead);
}
function obstacles(t) {
  const out = [];
  paths.sharks.forEach((p,i) => {
    const {at, dir} = shark(i,t);
    for (const [k,r] of [[1.4,.8],[.3,.95],[-1,.75],[-2.2,.55]]) out.push([add(at,mul(dir,k*p.size)), (r+.25)*p.size]);
  });
  for (const p of paths.mantas) out.push([[...p.path.at(p.speed*t), p.z], 1.1*p.size]);
  for (const p of paths.turtles) out.push([[...p.path.at(p.speed*t), p.z], .95*p.size]);
  return out;
}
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

// Positions at time t for every animal, in draw order.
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
  const ball = [2*cos(t*.035), 7.8+1.1*sin(t*.035), 2.95+.2*sin(t*.05)];
  for (let i=0;i<140;i++) {
    const r0 = .45+1.15*sqrt(H(i,1)), v = .5+.12*H(i,2);
    const a = H(i,3)*tau+v/r0*t, r = r0+.12*sin(t*.5+i);
    const reach = 1.3*sqrt(Math.max(0,1-(r0/1.75)**2))+.25;
    out.push(part([ball[0]+r*cos(a), ball[1]+.85*r*sin(a), ball[2]+(H(i,4)*2-1)*reach+.1*sin(t*.7+i*1.3)], crowd));
  }
  for (let i=0;i<44;i++) {
    const s = t*.95+H(i,5)*7;
    const a = paths.stream.at(s), b = paths.stream.at(s+.05);
    const d = unit([b[0]-a[0],b[1]-a[1],0]);
    const side = (H(i,6)*2-1)*.7+.12*sin(t*.8+i);
    out.push(part([a[0]-d[1]*side, a[1]+d[0]*side, 5.55+(H(i,7)*2-1)*.35+.1*sin(t*.6+i*2)], crowd));
  }
  return out;
}

const sizes = [1.14,.97, .55,.55,.55,.5, .86,.8, .9,.82,
  ...Array.from({length:140},(_,i)=>.2+.06*H(i,8)), ...Array.from({length:44},(_,i)=>.29+.06*H(i,9))];
const beats = [t=>t*1.25, t=>t*1.25+2, ...[0,1,2,3].map(k=>t=>t*3.1+k*1.7), t=>t*1.05, t=>t*1.05+1.7,
  t=>t*1.1+4.6*sin(t*.13), t=>t*1.1+1+4.6*sin(t*.13+2.4),
  ...Array.from({length:140},(_,i)=>t=>t*(12+3*H(i,10))+i*.7), ...Array.from({length:44},(_,i)=>t=>t*(10+2*H(i,11))+i)];
const lean = [.8,.8, .8,.8,.8,.8, 1.5,1.5, .9,.9, ...Array(184).fill(.45)];

export const counts = species.map(s => s[2]);
export const total = counts.reduce((a,b) => a+b);

// Heading and pitch follow the motion between neighbouring moments. Banking
// leans each animal into its turn, most for mantas, least for small fish.
export function aquarium(clock) {
  // Start the story with the nearer whale shark entering from the left, close to the glass.
  const t = clock+46, h = .12;
  const [a,b,c] = [t-h,t,t+h].map(time => place(time, obstacles(time)));
  const poses = new Float32Array(total*8);
  for (let i=0;i<total;i++) {
    // Plain numbers here: this runs for every animal on every frame.
    const p = a[i], q = b[i], r = c[i], x = r[0]-p[0], y = r[1]-p[1];
    const pitch = atan2(r[2]-p[2],hypot(x,y));
    let turn = atan2(r[1]-q[1],r[0]-q[0])-atan2(q[1]-p[1],q[0]-p[0]);
    turn = ((turn+PI)%tau+tau)%tau-PI;
    const bank = -lean[i]*turn/(2*h)*(i<10?1:.25), k = i*8;
    poses[k] = q[0]; poses[k+1] = q[1]; poses[k+2] = q[2];
    poses[k+3] = sizes[i];
    poses[k+4] = atan2(y,x);
    poses[k+5] = beats[i](clock);
    poses[k+6] = Math.max(-.5,Math.min(.5,pitch));
    poses[k+7] = Math.max(-.6,Math.min(.6,bank));
  }
  return poses;
}


const faunaVertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
uniform vec4 eye;
uniform vec2 scale;
uniform int chosen;
uniform float clockTime;
out vec3 world, local, turn, rest;
flat out int material, picked;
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
  picked = gl_InstanceID == chosen ? 1 : 0;
  if (material >= 24) {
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
  if (material == 17) {
    // A wave runs out along each wing and back toward the tail.
    float q = abs(p.y)/1.9, side = sign(p.y);
    float ph = beat-2.6*q+1.1*p.x;
    // A delayed trailing edge follows the power stroke.
    p.z += .087*q*q*sin(ph-1.35)*smoothstep(.1,.65,-p.x);
    p.y += .042*sin(beat*.62+3.*p.x)*smoothstep(.78,1.84,-p.x);
    float lift = .34*pow(q,1.6);
    float slope = side*(.34*1.6*pow(q,.6)*sin(ph)-lift*2.6*cos(ph))/1.9;
    p.z += lift*sin(ph);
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
  } else if (material != 18 && material != 22) {
    // Fish bend behind a stiff head. x: head, y: body length, z: amplitude, w: wavenumber.
    vec4 k = material == 16 ? vec4(1.,3.7,.21,1.15) : material == 21 ? vec4(.2,.8,.05,6.) : vec4(.22,.82,.085,6.3);
    // Fin tips feather without opening seams at the shoulder.
    float gain = material==16 ? 1. : 3.;
    float span = gain*max(0.,abs(p.y)-(material==16 ? .54 : .071));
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
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-1.8);
  gl_Position = vec4(view*scale + vec2(0.,.07*z), z*1.002-.1, z);
}`;
const faunaFragment = `#version 300 es
precision highp float;
in vec3 world, local, turn, rest;
flat in int material, picked;
uniform float clockTime;
uniform vec4 eye;
out vec4 color;
${waterLight}
${castShadow}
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
vec3 eyeOf(vec3 p, vec3 c, float x, float z, float r) {
  float d = length(vec2(p.x-x, p.z-z));
  if (d < r) return d < r*.55 ? vec3(.01) : vec3(.78,.72,.55);
  return c;
}
vec3 skin(vec3 p, vec3 b, out float gloss, out float silver) {
  gloss = .35;
  silver = 0.;
  if (material >= 24) {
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
  vec3 viewer = vec3(eye.xy,1.8);
  vec3 V = normalize(viewer-world);
  vec3 N = normalize(turn);
  float gloss, silver;
  vec3 albedo = skin(local, normalize(rest), gloss, silver);
  vec3 L = normalize(vec3(.12,.3,1.));
  float depth = max(0.,7.15-world.z);
  float sun = occlusion(world+N*.06);
  float wrap = clamp((dot(N,L)+.45)/1.45,0.,1.);
  float ca = caustic(world.xy,clockTime)*smoothstep(-.1,.75,N.z)*exp(-depth*.16);
  // Open water lights a body from every side; the sun adds shape and caustics.
  vec3 tint = vec3(.7,.95,1.)*exp(-depth*vec3(.1,.04,.025));
  vec3 ambient = mix(vec3(.13,.29,.36), vec3(.2,.46,.56), .5+.5*N.z);
  vec3 rgb = albedo*(ambient+tint*sun*(wrap*1.1+ca*1.5));
  rgb += tint*sun*gloss*pow(max(dot(N,normalize(L+V)),0.),gloss>.9?90.:36.)*.9;
  if (silver > 0.) {
    vec3 R = reflect(-V,N);
    vec3 sky = mix(vec3(.02,.1,.18), vec3(.45,.88,1.), smoothstep(-.25,.85,R.z));
    // Mirror-like scales flash as a fish turns its flank toward the light.
    rgb = mix(rgb, sky*(.75+.35*sun+ca), silver*(.5+.5*pow(1.-max(dot(N,V),0.),2.)));
  }
  // A thin blade glows gold where the sun shines through it from behind.
  if (material >= 32 && material % 2 == 0) rgb += albedo*tint*sun*vec3(1.,.82,.36)*max(0.,-dot(N,L))*1.2;
  float rim = pow(1.-clamp(dot(N,V),0.,1.),3.);
  rgb += rim*vec3(.02,.14,.2)*.7;
  // The guide's chosen animal: a warm rim and a slow, gentle glow.
  if (picked == 1) rgb += (rim*1.4+.06+.04*sin(clockTime*2.))*vec3(1.,.8,.45);
  // Water between the glass and the animal absorbs red first, then veils it.
  float path = length(world-viewer)*clamp(world.y/max(world.y-eye.y,.01),0.,1.);
  rgb *= exp(-path*vec3(.075,.03,.02));
  return mix(rgb, waterAt(world,clockTime), 1.-exp(-path*.062));
}
void main() {
  color = vec4(pixelate(creature()),1.);
}`;

// Merge identical vertices (position, material and normal) and index them.
export function weld(mesh) {
  const seen = new Map(), vertices = [], index = [];
  for (let i=0;i<mesh.length;i+=7) {
    const key = mesh.subarray(i,i+7).join();
    let k = seen.get(key);
    if (k === undefined) {
      k = vertices.length/7;
      seen.set(key,k);
      for (let j=0;j<7;j++) vertices.push(mesh[i+j]);
    }
    index.push(k);
  }
  return { vertices: new Float32Array(vertices), index: vertices.length/7 < 65536 ? new Uint16Array(index) : new Uint32Array(index) };
}

export function shoal(gl, scene) {
  const program = compile(gl, faunaVertex, faunaFragment);
  const [eye, scale, chosen, clock, shade] = ["eye","scale","chosen","clockTime","casters"].map(name => gl.getUniformLocation(program,name));
  // Each model gets its own vertex array, so the scene's attribute and index
  // state is untouched. Shared vertices are welded into an index buffer, which
  // lets the GPU shade each one once instead of up to six times.
  const instances = gl.createBuffer();
  let first = 0;
  const models = [whaleShark(), fish("remora"), manta(), turtle(), fish("sardine"), fish("fusilier")].map((mesh,k) => {
    const {vertices, index} = weld(mesh);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3,3,gl.FLOAT,false,28,16);
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    for (const loc of [1,2]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,first*32+(loc-1)*16);
      gl.vertexAttribDivisor(loc,1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const model = {vao, count:index.length, type:index instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, first};
    first += counts[k];
    return model;
  });
  // Kelp has its own instances: one per plant, fixed once the room is built.
  const beds = gl.createBuffer();
  const forest = [false,true].map(light => {
    const {vertices, index} = weld(kelp(light));
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3,3,gl.FLOAT,false,28,16);
    // The light bed reads every other plant: a doubled instance stride.
    gl.bindBuffer(gl.ARRAY_BUFFER,beds);
    for (const loc of [1,2]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,4,gl.FLOAT,false,light ? 64 : 32,(loc-1)*16);
      gl.vertexAttribDivisor(loc,1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {vao, count:index.length};
  });
  let plants = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  let poses, uploaded;
  // Shadows and the draw use the same moment; compute it once.
  const at = t => {
    if (t !== uploaded) {
      poses = aquarium(t);
      uploaded = t;
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      gl.bufferData(gl.ARRAY_BUFFER,poses,gl.STREAM_DRAW);
    }
    return poses;
  };
  const draw = (t, view, zoom, pick, shadows, light = false) => {
    at(t);
    gl.useProgram(program);
    gl.uniform4f(eye,...view);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,t);
    gl.uniform4fv(shade,shadows);
    if (plants) {
      const {vao, count} = forest[light ? 1 : 0];
      gl.uniform1i(chosen,-1);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,light ? Math.ceil(plants/2) : plants);
    }
    models.forEach(({vao, count, type, first},k) => {
      gl.uniform1i(chosen, pick>=first && pick<first+counts[k] ? pick-first : -1);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES,count,type,0,counts[k]);
    });
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
  // Plant the room's kelp; returns its rest pose for the static shadow map.
  draw.plant = strands => {
    const bed = kelpBed(strands);
    gl.bindBuffer(gl.ARRAY_BUFFER,beds);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(bed.flatMap(b => [...b,0,0])),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    plants = bed.length;
    return kelpShadow(bed);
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
  for (const i of [6,7]) put(i,.1,0,.72,1.75,.5);
  for (const i of [8,9]) put(i,0,0,.62,.52,.5);
  // The bait ball shades as one loose cloud.
  let x = 0, y = 0, z = 0;
  for (let i=10;i<150;i++) { x += poses[i*8]; y += poses[i*8+1]; z += poses[i*8+2]; }
  out.set([x/140, y/140, z/140, 1, 1.5, 1.3, .35, 0], 8*n);
  return out;
}

export const models = { whaleShark, manta, turtle, fish, kelp };
