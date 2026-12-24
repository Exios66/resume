// The skeletons that hang in the aquarium's halls, bone for bone where a visitor could count them.
//   A Bryde's whale over the south hall, diving past the great window: 54 vertebrae (7 in the neck, 13 that carry
//   ribs, 13 lumbar, 21 in the tail), 13 pairs of ribs, baleen in the jaw, the arm inside each flipper, and the
//   two small bones that are all a whale keeps of its hips.
//   A finless porpoise and her calf in the north gallery, and an oarfish along the east one.
// Each hangs on fine steel lines. 18 is bone, 35 horn, 29 steel (walk.js).
import { sub, cross, unit } from "./mesh.js?v=04fea6fb95";
const { sin, cos, PI, min, max, abs, sign } = Math;

// How each one is posed: where its spine is, s metres from the back of the skull toward the tail.
const whale = { reach:8.3, line:s => { const k = s/8.3; return [2.62-s*.972,-1.62-.62*k*k,4.86+1.42*sin(PI/2*max(-.4,k))]; } };
const mother = { size:1.25, line:s => [-.62+s,19.35+.10*sin(s*1.7),3.92-.16*(s-.55)**2+.10*sin(s*2.6)] };
const calf = { size:.70, line:s => [-.05+s,19.78-.08*s,3.44-.10*(s-.5)**2+.05*sin(s*3)] };
const oarfish = { reach:7.6, line:s => [16.1+.24*sin(s*1.02+.4),3.1+s,3.74+.09*sin(s*.8+1)] };
// What a visitor is told of each, the points of it that a tap or Identify finds, and how near to one a tap must be.
export const hung = [
  ["Bryde’s whale", "Balaenoptera edeni", [...[-2.1,-1.1,0,1.1,2.2,3.4,4.7,6,7.3].map(s => [s]),
    // Down each side: the jaw, the ends of the ribs, and the flipper from its elbow to its fingers.
    ...[-1,1].flatMap(e => [[0,.79*e,-.32,-.8],[0,.76*e,-.43,-1.65],[0,.38*e,-.54,-2.5],[.8,.8*e,-.75,.2],[1.6,.85*e,-.85,.3],[2.3,.6*e,-.65,.25],[1.42,1.06*e,-1,.3],[1.42,1.14*e,-1.35,.95]])
  ].map(at => along(whale.line)(...at)), .62,
    "The arm bones in its flippers and the two small hip bones under its tail are left from ancestors that walked on land."],
  ["Finless porpoises", "Neophocaena asiaeorientalis", [...[0,.5,1,1.5].map(mother.line),...[0,.4,.8].map(calf.line)], .26,
    "A mother and her calf. This small porpoise has a low ridge along its back in place of a fin."],
  ["Oarfish", "Regalecus russelii", [0,1,2,3,4,5,6,7].map(oarfish.line), .42,
    "A silver ribbon from the deep sea, seldom seen alive. In Japan it is the messenger from the sea god’s palace."]
];

const sides = [-1,1], tau = 2*PI;
// Where a point of the body lies: s metres from the back of the skull toward the tail, then across, up and along.
function along(centre) {
  return (s,v=0,u=0,t=0) => {
    const p = centre(s), T = unit(sub(centre(s+.05),centre(s-.05))), V = unit(cross(T,[0,0,1])), U = cross(V,T);
    return p.map((c,i) => c+V[i]*v+U[i]*u+T[i]*t);
  };
}

export function skeletons(kit) {
  const bones = bonework(kit), spine = whaleSpine();
  vertebrae(bones,spine);
  ribcage(bones,spine);
  whaleSkull(bones);
  for (const e of sides) { whaleMouth(bones,e); flipper(bones,e); hipBones(bones,spine,e); }
  whaleLines(bones);
  porpoise(bones,mother,5.18);
  porpoise(bones,calf,5.18);
  oarfishBones(bones);
}
// The workshop's kit (rooms.js) with what bones need added to it.
function bonework(kit) {
  const { rod, quad, tri } = kit;
  // A closed skin over rings of points; its ends are filled.
  function skin(rows,m) {
    const n = rows[0].length;
    for (let i=1;i<rows.length;i++) for (let j=0;j<n;j++) quad(rows[i-1][j],rows[i-1][(j+1)%n],rows[i][(j+1)%n],rows[i][j],m);
    for (const row of [rows[0],rows.at(-1)]) for (let j=2;j<n;j++) tri(row[0],row[j-1],row[j],m);
  }
  // A thin blade of bone: stations of a middle, half its breadth and half its thickness, each a point of the body.
  const blade = (P,stations,m=18) => skin(stations.map(([s,v,u,b,h,flat]) => flat
    ? [P(s,v,u+h,-b),P(s,v,u+h,b),P(s,v,u-h,b),P(s,v,u-h,-b)]
    : [P(s,v+h,u,-b),P(s,v+h,u,b),P(s,v-h,u,b),P(s,v-h,u,-b)]),m);
  const line = (a,b,r=.0045) => rod(a,b,r,29);
  return { ...kit, skin, blade, line };
}

// --- The whale ---
// P is a point of its body. K is one of its skull, which points along the dive: f is how far forward of the neck.
const P = along(whale.line), K = (f,v,u) => P(0,v,u,-f);
// Every vertebra: where it lies, its length and radius, how high its spine stands and how wide its wings are.
function whaleSpine() {
  const spine = [];
  for (let i=0;i<54;i++) {
    if (i<7) spine.push({ l:.055, r:.135, h:.09, w:.15 });
    else if (i<20) { const k = (i-7)/12; spine.push({ l:.13+.085*k, r:.125+.035*k, h:.24+.24*k, w:.19+.10*k }); }
    else if (i<33) { const k = (i-20)/12; spine.push({ l:.215+.03*sin(PI*k), r:.162+.02*sin(PI*k), h:.49-.05*k, w:.42-.06*k }); }
    else { const k = (i-33)/20; spine.push({ l:.225*(1-.80*k), r:.160*(1-k)**.75+.018, h:.42*max(0,1-1.6*k), w:.34*max(0,1-2.1*k) }); }
  }
  const scale = whale.reach/spine.reduce((sum,{l}) => sum+l,0);
  let s = 0;
  for (const v of spine) { v.l *= scale; v.s = s+v.l/2; s += v.l; }
  return spine;
}
function vertebrae({ limb, blade },spine) {
  spine.forEach(({ s,l,r,h,w },i) => {
    // The body of the bone is a spool; the discs between them are left as gaps.
    limb([-.45,-.36,0,.36,.45].map(k => P(s,0,0,k*l)),[r*.95,r*1.04,r*.80,r*1.04,r*.95],18,i<44 ? 12 : 8);
    if (h>.03) blade(P,[[s+.02,0,r*.6,l*.30,r*.34],[s+.06*h,0,r+h*.35,l*.24,r*.13],[s+.26*h,0,r+h*.85,l*.31,r*.11],[s+.30*h,0,r+h,l*.29,r*.08]]);
    if (w>.03) for (const e of sides) blade(P,[[s,e*r*.7,.02,l*.24,r*.20,1],[s+.02,e*(r+w*.45),.01,l*.22,r*.12,1],[s+.05,e*(r+w),-.02,l*(i>19 ? .34 : .20),r*.09,1]]);
    // Chevrons guard the great vessels under the tail.
    if (i>32 && i<47) { const d = .30*(1-(i-33)/15)+.03; for (const e of sides) blade(P,[[s+l*.5,e*r*.55,-r*.85,l*.14,.018],[s+l*.55,e*.02,-r-d*.55,l*.16,.016],[s+l*.62,0,-r-d,l*.22,.012]]); }
  });
}
// Thirteen pairs of ribs: out from the spine, round the chest, and free at their ends.
function ribcage({ limb, blade },spine) {
  const deep = [.62,1.0,1.24,1.38,1.45,1.45,1.41,1.34,1.25,1.14,1.02,.88,.68], wide = [.46,.66,.79,.87,.91,.91,.89,.85,.80,.73,.65,.57,.46];
  deep.forEach((d,j) => {
    const { s:at, r } = spine[7+j], w = wide[j];
    for (const e of sides) {
      const path = [[0,r*.8,.06]];
      for (let k=0;k<=11;k++) { const a = (74-138*k/11)*PI/180; path.push([.26*d*(k/11)**1.5,w*cos(a),-.49*d+.55*d*sin(a)]); }
      const thick = .62+.38*d/1.45, broad = j ? 1 : 1.5;
      limb(path.map(([t,v,u]) => P(at,e*v,u,t)),path.map((_,k) => { const q = k/12; return thick*broad*(.024+.026*sin(PI*min(1,q*1.5+.10))+.010*(1-q))*(q>.8 ? 1-(q-.8)*1.6 : 1); }),18,8);
    }
  });
  blade(P,[[.55,0,-.86,.05,.025],[.72,0,-.93,.16,.03],[.95,0,-.98,.06,.02]]);
}
// The beak: how far it bends down, half its width and the height of its ridge, from its root to its tip.
const bend = q => -.17*q*q, half = q => .455*(1-q**1.35)+.028, ridge = q => .17*(1-q)+.03;
function whaleSkull({ skin }) {
  const ring = (f,w,over,under,n=16) => Array.from({ length:n },(_,j) => {
    const a = j*tau/n, c = cos(a), q = sin(a);
    return K(f,w*sign(c)*abs(c)**.8,q>0 ? over*q**.9 : -under*abs(q)**.8);
  });
  skin([[-.06,.13,.11,.11],[.03,.20,.16,.15],[.12,.46,.22,.19],[.28,.63,.33,.22],[.46,.70,.41,.23],[.62,.66,.40,.19],[.80,.53,.30,.13],[.99,.45,.21,.10]].map(a => ring(...a)),18);
  // Brows: broad plates over the eyes.
  for (const e of sides) skin([[.40,.13,.06,.19],[.62,.09,.045,.17],[.80,-.02,.03,.13]].map(([v,u,h,b]) => [K(.86-b,e*v,u+h),K(.86+b,e*v,u+h),K(.86+b,e*v,u-h),K(.86-b,e*v,u-h)]),18);
  // The beak: two long bones that lean together, a keel beneath, and a groove for the blowholes between them.
  skin(Array.from({ length:15 },(_,i) => { const q = i/14, w = half(q), h = ridge(q), b = bend(q), f = .93+1.92*q;
    return [[.05,h],[w*.45,h*.55],[w*.85,.015],[w,-.03],[w*.72,-.06],[.05,-.10],[-.05,-.10],[-w*.72,-.06],[-w,-.03],[-w*.85,.015],[-w*.45,h*.55],[-.05,h]].map(([v,u]) => K(f,v,u+b)); }),18);
}
// One side of the mouth.
function whaleMouth({ limb, tri, skin },e) {
  limb(Array.from({ length:9 },(_,i) => { const q = i/8; return K(.88+1.94*q,e*(.095-.055*q),ridge(q)+.012+bend(q)); }),Array.from({ length:9 },(_,i) => .036-.018*i/8),18,8);
  // The jaw bows out wider than the skull and is not joined at the chin.
  limb([[.33,.62,-.20],[.52,.70,-.27],[.80,.79,-.32],[1.2,.83,-.37],[1.65,.76,-.43],[2.1,.59,-.49],[2.5,.38,-.54],[2.82,.17,-.57],[3.0,.05,-.57]].map(([f,v,u]) => K(f,e*v,u)),[.06,.10,.108,.10,.092,.084,.074,.058,.034],18,12);
  skin([[-.26,.10,.028],[-.13,.055,.02],[-.05,.02,.012]].map(([u,b,h]) => [K(.80-b,e*.785+h,u),K(.80+b,e*.785+h,u),K(.80+b,e*.785-h,u),K(.80-b,e*.785-h,u)]),18);
  // Baleen: a comb of horn plates down each side of the mouth, longest in the middle.
  for (let k=0;k<62;k++) {
    const q = .05+.86*k/61, w = half(q), f = .93+1.92*q, b = bend(q), long = .09+.25*sin(PI*min(1,q*1.05+.10));
    tri(K(f,e*w*.99,b-.03),K(f+.012,e*w*.60,b-.055),K(f+.03,e*(w+.005),b-.03-long),35);
  }
}
// The flipper: a fan of a shoulder blade over the ribs, one bone, then two, then a hand of four fingers.
function flipper({ limb, quad, tri },e) {
  const F = (t,v,u) => P(1.42,e*v,u,t), fan = Array.from({ length:11 },(_,i) => { const a = i/10; return [-.40+.86*a,.72-.03*sin(PI*a),.02+.13*sin(PI*a)]; }), root = [[-.12,.90,-.60],[.00,.90,-.60]];
  for (const h of [-.014,.014]) for (let i=0;i<10;i++) { const [a,b] = [fan[i],fan[i+1]], c = root[i<5 ? 0 : 1]; tri(F(a[0],a[1]+h,a[2]),F(b[0],b[1]+h,b[2]),F(c[0],c[1]+h*2,c[2]),18); }
  for (let i=0;i<10;i++) { const [a,b] = [fan[i],fan[i+1]]; quad(F(a[0],a[1]-.014,a[2]),F(b[0],b[1]-.014,b[2]),F(b[0],b[1]+.014,b[2]),F(a[0],a[1]+.014,a[2]),18); }
  for (const h of [-.014,.014]) tri(F(-.12,.90+h*2,-.60),F(0,.90+h*2,-.60),F(fan[5][0],fan[5][1]+h,fan[5][2]),18);
  const bone = (a,b,r,waist=.72,around=8) => limb([a,a.map((c,i) => c+(b[i]-c)*.16),a.map((c,i) => (c+b[i])/2),a.map((c,i) => c+(b[i]-c)*.84),b].map(p => F(...p)),[r*.82,r,r*waist,r,r*.82],18,around);
  bone([-.06,.93,-.64],[.12,1.01,-.86],.095,.86,10);
  bone([.07,1.03,-.90],[.52,1.12,-1.17],.056); bone([.17,1.00,-.86],[.60,1.08,-1.03],.044);
  for (const [t,v,u] of [[.58,1.13,-1.20],[.62,1.11,-1.12],[.66,1.10,-1.05],[.67,1.13,-1.17],[.71,1.11,-1.09]]) bone([t-.025,v,u+.01],[t+.025,v,u-.01],.036,1,6);
  [[4,.60,-1.245,.80,-.60,.135],[6,.70,-1.20,.86,-.50,.130],[5,.74,-1.13,.91,-.41,.115],[3,.74,-1.06,.95,-.30,.105]].forEach(([n,t,u,ct,cu,l]) => {
    let a = [t,1.13,u];
    for (let k=0;k<n;k++) { const m = l*(1-.10*k), d = a.map((c,i) => c+[ct,.03,cu][i]*m); bone(a,d,.027*(1-.09*k),.62,6); a = d.map((c,i) => c+[ct,.03,cu][i]*.016); }
  });
}
// The hips: two slim bones that touch nothing, each on two threads of its own.
function hipBones({ limb, line },spine,e) {
  const hip = spine[32].s;
  limb([[-.16,.17,-.76],[-.02,.19,-.80],[.15,.17,-.78]].map(([t,v,u]) => P(hip,e*v,u,t)),[.013,.024,.012],18,6);
  for (const t of [-.12,.11]) line(P(hip,e*.17,-.77,t),P(hip,e*.12,-.15,t),.0025);
}
function whaleLines({ line }) {
  const top = 7.2;
  for (const [at,u] of [[.35,.2],[2.55,.5],[4.6,.62],[6.6,.3],[7.9,.08]]) { const p = P(at,0,u); for (const e of sides) line(p,[p[0]+.05,p[1]+e*.42,top]); }
  for (const [f,u] of [[.45,.42],[2.35,-.04]]) { const p = K(f,0,u); for (const e of sides) line(p,[p[0]+.05,p[1]+e*.42,top]); }
}

// --- The porpoises: a round brow, a short beak, and a back without a fin ---
function porpoise({ limb, tri, skin, blade, line },{ line:centre, size:k },top) {
  const P = along(centre), n = 46, reach = 1.32*k;
  const size = i => { const q = i/(n-1); return { s:reach*(1-(1-q)**1.12), r:k*(.021*(1-q)**.8+.004), h:k*(.040+.055*sin(PI*min(1,q*1.35)))*max(0,1-1.15*q), w:k*(.022+.060*sin(PI*min(1,q*1.5)))*max(0,1-1.3*q) }; };
  for (let i=0;i<n;i++) {
    const { s,r,h,w } = size(i), l = size(min(n-1,i+1)).s-s || .008*k;
    limb([P(s,0,0,-l*.42),P(s),P(s,0,0,l*.42)],[r*1.04,r*.8,r*1.04],18,7);
    if (h>.008*k) blade(P,[[s,0,r*.7,l*.30,r*.30],[s+.4*h,0,r+h,l*.30,r*.10]]);
    if (w>.008*k) for (const e of sides) blade(P,[[s,e*r*.7,0,l*.28,r*.22,1],[s+.01*k,e*(r+w),-.004*k,l*.34,r*.10,1]]);
  }
  for (let j=0;j<12;j++) {
    const s = size(4+j).s, d = k*(.15+.09*sin(PI*(j+2)/13)), w = k*(.075+.040*sin(PI*(j+2)/13));
    for (const e of sides) limb(Array.from({ length:7 },(_,i) => { const a = (76-140*i/6)*PI/180; return P(s,e*w*cos(a),-.49*d+.55*d*sin(a),.30*d*(i/6)**1.4); }),Array.from({ length:7 },(_,i) => k*(.0062-.0032*i/6)),18,5);
  }
  const K = (f,v,u) => P(0,v*k,u*k,-f*k);
  skin([[-.01,.022,.02,.02],[.015,.062,.055,.045],[.05,.082,.085,.058],[.09,.082,.090,.055],[.125,.062,.062,.040],[.15,.044,.030,.026],[.20,.030,.018,.018],[.245,.016,.010,.012],[.262,.004,.004,.004]].map(([f,w,o,u]) => Array.from({ length:12 },(_,j) => { const a = j*tau/12; return K(f,w*cos(a),(sin(a)>0 ? o : u)*sin(a)); })),18);
  for (const e of sides) {
    limb([[.05,.076,-.050],[.11,.064,-.062],[.18,.036,-.052],[.255,.008,-.034]].map(([f,v,u]) => K(f,e*v,u)),[.010,.013,.009,.005].map(r => r*k),18,6);
    const F = (t,v,u) => P(.16*k,e*v*k,u*k,t*k), arm = [[0,.115,-.10],[.03,.128,-.145],[.075,.142,-.185]];
    tri(F(-.05,.082,-.01),F(.07,.080,-.005),F(0,.112,-.10),18); tri(F(-.05,.086,-.01),F(.07,.084,-.005),F(0,.118,-.10),18);
    limb(arm.map(p => F(...p)),[.013,.011,.012].map(r => r*k),18,6);
    for (let j=0;j<4;j++) limb([[.075,.142,-.185],[.115+.012*j,.150,-.225+.012*j],[.165+.016*j-.012*j*j,.155,-.262+.026*j]].map(p => F(...p)),[.006,.005,.002].map(r => r*k),18,5);
  }
  for (const s of [.12*k,.95*k]) { const p = P(s,0,.05*k); line(p,[p[0],p[1],top],.0028); }
}

// --- The oarfish: a ribbon of a hundred and thirty bones, with a ray over every one ---
function oarfishBones({ limb, rod, curve, skin, blade, line }) {
  const { reach } = oarfish, n = 130, P = along(oarfish.line);
  const deep = q => .155*(1-q)**.7+.012, spine = [], thick = [];
  for (let i=0;i<=n;i++) { const q = i/n, s = reach*q, r = .017*(1-q)**.6+.004; spine.push(P(s),P(s+reach/n*.5)); thick.push(r*1.15,r*.72); }
  limb(spine,thick,18,6);
  for (let i=0;i<n;i++) {
    const q = i/n, s = reach*(q+.2/n), d = deep(q);
    rod(P(s,0,.01),P(s,0,d,.03),.0036,18);
    rod(P(s,0,d+.008,.03),P(s,0,d+.075+.05*sin(PI*min(1,q*4+.2)),.075),.0024,18);
    if (i%2) rod(P(s,0,-.01),P(s,0,-d*(q<.35 ? .55 : .85),.035),.0030,18);
    else if (q<.35) for (const e of sides) rod(P(s,e*.01,-.01),P(s,e*.035,-d*.95,.04),.0026,18);
  }
  const K = (f,v,u) => P(0,v,u,-f);
  skin([[-.02,.018,.03,.03],[.05,.034,.075,.085],[.12,.036,.072,.10],[.19,.028,.040,.085],[.25,.018,.012,.055],[.285,.006,-.006,.028]].map(([f,w,o,u]) => Array.from({ length:10 },(_,j) => { const a = j*tau/10; return K(f,w*cos(a),sin(a)>0 ? o*sin(a) : u*sin(a)); })),18);
  for (const e of sides) limb([[.12,.03,-.10],[.20,.028,-.125],[.275,.012,-.075],[.30,.003,-.03]].map(([f,v,u]) => K(f,e*v,u)),[.008,.010,.008,.004],18,6);
  // The tall crest, and the two long rays with paddles at their ends that give the fish its name.
  for (let j=0;j<7;j++) curve(7,t => K(.14-.03*j-.42*t*t*(1+.12*j),0,.07+(.62-.05*j)*sin(t*1.45)),.0034,18);
  for (const e of sides) {
    const end = t => K(-.10-.95*t,e*(.02+.14*t),-.10-.52*t+.18*t*t);
    curve(12,end,.0036,18);
    blade(P,[[.98,e*.155,-.425,.02,.003],[1.06,e*.165,-.435,.035,.020,1],[1.15,e*.17,-.44,.01,.004,1]]);
  }
  for (const s of [.25,2.2,4.2,6.2,7.4]) { const p = P(s,0,.02); line(p,[p[0],p[1],4.98],.003); }
}
