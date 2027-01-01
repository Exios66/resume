// The stone of the lower level (undercroft.js). It is the ivory of the rooms above before it was dressed: rough-faced, with deep
// joints, over green marble and under bronze. Each hall has a portal, whose columns and the pattern in the floor before it
// belong to what the hall will show. Everything is modelled as cellar.js models a
// slice: y leads away from the lift, and the wall of the hall is at y = cellar.wall.
import { made } from "./materials.js";
import { joiner } from "./casework.js";
import { along, length } from "./inscription.js";
import { cellar, arch, sites, tiers } from "./undercroft.js";
import { chance, floors, mid, high } from "./inlays.js";
import { stuff as m } from "./worksites.js";
const { sin, cos, PI, asin } = Math;
const tau = PI*2, sides = [-1,1];
const { wall:A, pier, spring } = cellar;

// Rough-faced stone, by the turn of its grain. The library's own numbers (materials.js) are for stone that has been honed.
export const hewn = cut => 64+(cut%10+10)%10;
const ivory = cut => made("ivory",cut), verde = cut => made("verde",cut), bronze = made("bronze");

// --- The portal ---
// The arch is part of a circle: its middle, its radius and how far it turns to either side.
const radius = (arch.half**2+arch.rise**2)/(2*arch.rise), middle = arch.spring+arch.rise-radius, open = asin(arch.half/radius);
// Over the opening a honed band carries the name, and round that stand the rough stones. front: how far each comes out of the wall.
export const portal = { band:.185, stones:.225, front:.24, rough:.27, x:1.965, y:A-.15, foot:.30, name:.108 };
const on = (a, r, y) => [r*sin(a),y,middle+r*cos(a)];
// A stone with a broken face: four corners of its outline, seen from the front, and how far its edges and its middle stand out.
function boulder({ quad, tri }, corners, face, back, stand, cut, deep = .035) {
  const mid = corners[0].map((_,k) => corners.reduce((sum,p) => sum+p[k],0)/4), toward = (p, t) => p.map((v,k) => v+(mid[k]-v)*t), put = ([u,z], y) => [u,y,z], w = hewn(cut);
  const edge = corners.map(p => put(toward(p,.035),face+deep)), rim = corners.map(p => put(toward(p,.16),face)), crown = put(mid,face-stand);
  for (let i=0;i<4;i++) {
    const j = (i+1)%4;
    tri(rim[i],rim[j],crown,w); quad(edge[i],edge[j],rim[j],rim[i],w);
    quad(edge[i],edge[j],put(toward(corners[j],.035),back),put(toward(corners[i],.035),back),w);
  }
}
export function gateway(kit, k) {
  const { quad } = kit, own = joiner(kit), { band, stones, front, rough, x, y, foot } = portal, F = A-front, n = 24, step = 2*open/n, throws = chance(97+k);
  // The honed band, its underside, and the bronze beads along both its edges.
  for (let i=0;i<n;i++) {
    const a = -open+i*step, b = a+step;
    quad(on(a,radius,F),on(b,radius,F),on(b,radius+band,F),on(a,radius+band,F),ivory(1));
    quad(on(a,radius,F),on(b,radius,F),on(b,radius,A),on(a,radius,A),ivory(1));
  }
  const bead = (r, w, out) => own.limb(Array.from({ length:n+1 },(_,i) => on(-open+i*step,r,out)),Array(n+1).fill(w),bronze,4);
  bead(radius+.006,.011,F-.002); bead(radius+band-.002,.009,F-.002);
  // The stones of the arch. Every other one is longer, and the middle one is the key.
  const many = 15, turn = 2*open/many;
  for (let i=0;i<many;i++) {
    const a = -open+i*turn, b = a+turn, key = i===(many-1)/2, high = stones+(key ? .06 : i%2 ? 0 : -.045), flat = ([u,,z]) => [u,z];
    boulder(kit,[on(a,radius+band,0),on(b,radius+band,0),on(b,radius+band+high,0),on(a,radius+band+high,0)].map(flat),A-rough-(key ? .03 : 0),A,.018+.022*throws(),i*3+k);
  }
  for (const s of sides) {
    // What the arch springs from: a stone cut to its slope, on the slab over the column.
    const out = on(open,radius+band+stones,0), corners = [[arch.half,arch.spring],[2.125,arch.spring],[2.125,out[2]],[out[0],out[2]]].map(([u,z]) => [s*u,z]);
    quad(...corners.map(([u,z]) => [u,F-.02,z]),ivory(9)); corners.forEach((p,i) => { const q = corners[(i+1)%4]; quad([p[0],F-.02,p[1]],[q[0],F-.02,q[1]],[q[0],A,q[1]],[p[0],A,p[1]],ivory(9)); });
    own.block(s*x,y,arch.spring-.045,foot+.03,foot+.02,.09,ivory(0),.012);
    own.block(s*x,y,arch.spring-.115,foot-.05,foot-.05,.05,bronze,.010);
    own.block(s*x,y,.10,foot,foot,.20,verde(k+(s>0 ? 3 : 0)),.014); own.block(s*x,y,.225,foot-.04,foot-.04,.05,bronze,.012);
    // The jamb behind the column.
    quad([s*arch.half,A-.05,0],[s*2.1,A-.05,0],[s*2.1,A-.05,arch.spring],[s*arch.half,A-.05,arch.spring],ivory(s>0 ? 1 : 9));
    shafts[k](kit,s*x,y,s);
  }
  // The name, cut in the band and again in the bronze of the sill.
  const name = sites[k].name.toUpperCase(), tall = portal.name;
  along(name,{ at:(u,v) => on(u/(radius+band/2),radius+(band-tall)/2+v,F-.003), tall, bold:.019, material:verde(0) },kit);
  own.block(0,A-.10,.009,2*arch.half,.36,.018,bronze,.006);
  own.block(0,A+.08+(arch.thick-.06)/2,.006,2*arch.half,arch.thick-.06,.014,ivory(9),.004);
  // A little to the left, clear of the label that stands at the right.
  along(name,{ at:(u,v) => [u-.34,A-.235+v,.0195], tall:.15, bold:.022, material:ivory(0) },kit);
  floors[k](kit);
}
// How wide a name is on its band, and how much room there is.
export const nameOn = k => [(length(sites[k].name.toUpperCase())-.22)*portal.name,2*open*(radius+portal.band/2)];

// --- The columns: what each hall is about, from the top of the foot to the slab under the arch ---
const low = .25, top = arch.spring-.14, tallness = top-low;
// Loss Ledger: a pile of discs. What has been paid is solid, and what is still to come is an outline. The left one is an older
// year than the right.
export const paidDiscs = { "-1":9, "1":5 }, discs = 12;
function ledgerColumn(kit, x, y, s) {
  const own = joiner(kit), h = tallness/discs;
  own.turned(x,y,[[.090,low],[.090,low+paidDiscs[s]*h],[0,low+paidDiscs[s]*h]],m.steel,12); own.turned(x,y,[[.016,low],[.016,top]],bronze,8);
  for (let i=0;i<discs;i++) {
    const z = low+i*h, r = .118;
    if (i<paidDiscs[s]) { own.turned(x,y,[[r-.03,z+.010],[r,z+.014],[r,z+h-.014],[r-.03,z+h-.004]],m.teal,14); }
    else own.ring([x,y,z+h*.5],(a,b) => [a,b,0],[0,0,1],r,.007,m.wire,14,3);
  }
}
// Telematics Risk Model: a steel shaft with a ring for each fifth of the drivers, as wide as what they pay.
export const collar = i => .105*Number(tiers[i].slice(1));
function steelColumn(kit, x, y) {
  const own = joiner(kit);
  own.turned(x,y,[[.072,low],[.066,(low+top)/2],[.060,top]],m.chrome,20);
  tiers.forEach((_,i) => {
    const z = low+tallness*(i+.5)/tiers.length, r = collar(i)+.012, dear = collar(i)>.105;
    own.turned(x,y,[[.062,z-.046],[r-.008,z-.042],[r,z-.030],[r,z+.030],[r-.008,z+.042],[.062,z+.046]],dear ? m.red : m.teal,18);
  });
}
// LLM Island: a mooring post of harbour timber, roped, with a lantern on the side of the opening.
function harbourColumn(kit, x, y, s) {
  const own = joiner(kit), { limb } = kit;
  own.turned(x,y,[[.108,low],[.112,low+.5],[.104,top-.1],[.098,top]],m.walnut,14);
  for (const z of [low+.05,top-.06]) own.turned(x,y,[[.112,z-.03],[.120,z-.024],[.120,z+.024],[.112,z+.03]],m.brass,16);
  limb(Array.from({ length:37 },(_,i) => { const t = i/36; return [x+.119*cos(s*t*tau*4),y+.119*sin(s*t*tau*4),low+.62+.18*t]; }),Array(37).fill(.021),m.cream,4);
  const u = x-s*.02, v = y-.20, z = low+1.18;
  limb([[x,y-.10,z+.20],[u,v+.03,z+.23],[u,v,z+.17]],[.010,.009,.007],m.brass,6);
  own.turned(u,v,[[0,z+.17],[.020,z+.165],[.056,z+.115],[.058,z+.105],[.044,z+.10]],m.brass,16);
  own.turned(u,v,[[.040,z+.10],[.045,z+.05],[.040,z]],m.glow,14); own.turned(u,v,[[.046,z],[.050,z-.012],[.030,z-.03],[0,z-.034]],m.brass,16);
  for (let i=0;i<4;i++) { const a = i*PI/2+PI/4; own.limb([[u+.048*cos(a),v+.048*sin(a),z-.005],[u+.050*cos(a),v+.050*sin(a),z+.105]],[.004,.004],m.brass,4); }
}
// The Mandalay Bay: red lacquer between brass, with rows of bulbs that climb round it.
export const bulbs = { rows:3, each:11 };
function lacquerColumn(kit, x, y, s) {
  const own = joiner(kit), r = .110;
  own.turned(x,y,[[r,low],[r,top]],m.red,22);
  for (const t of [0,.5,1]) { const z = low+.03+(tallness-.06)*t; own.turned(x,y,[[r,z-.03],[r+.012,z-.022],[r+.012,z+.022],[r,z+.03]],m.brass,22); }
  for (let j=0;j<bulbs.rows;j++) for (let i=0;i<bulbs.each;i++) {
    const t = (i+.5)/bulbs.each, a = s*(t*PI*1.5)+j*tau/bulbs.rows, z = low+.07+(tallness-.14)*t, q = r+.006;
    own.limb([[x+(q-.006)*cos(a),y+(q-.006)*sin(a),z],[x+(q+.012)*cos(a),y+(q+.012)*sin(a),z],[x+(q+.022)*cos(a),y+(q+.022)*sin(a),z]],[.018,.017,.004],m.bulb,4);
  }
}
export const shafts = [ledgerColumn,steelColumn,harbourColumn,lacquerColumn];

// --- What the halls share ---
// A pier of rough courses on a foot of green marble.
export function courses({ quad, tri }, w) {
  const own = joiner({ quad, tri }), r = pier, n = 6, from = .42, high = (spring-.24-from)/n, throws = chance(11);
  quad([-w,r,0],[w,r,0],[w,r,spring],[-w,r,spring],hewn(0));
  own.block(0,r-.02,.18,2*w+.04,.13,.36,verde(2),.018); own.block(0,r-.015,.39,2*w+.01,.10,.06,ivory(0),.014);
  for (let i=0;i<n;i++) {
    // One long stone, and then two.
    const cuts = i%2 ? [-w,(throws()-.5)*.3,w] : [-w,w], z = from+i*high;
    cuts.slice(1).forEach((v,j) => { const u = cuts[j]; boulder({ quad, tri },[[u+.005,z+.006],[v-.005,z+.006],[v-.005,z+high-.006],[u+.005,z+high-.006]],r-.035,r,.010+.012*throws(),i*3+j,.030); });
  }
}
// Green marble between bronze lines, in the floor round the lift.
export const ring = { from:1.06, to:1.52 };
export function collarRound({ quad }, n = 64) {
  const lay = (r, q, z, w) => { for (let i=0;i<n;i++) { const at = (j, s) => [s*sin(j*tau/n),s*cos(j*tau/n),z]; quad(at(i,r),at(i+1,r),at(i+1,q),at(i,q),typeof w==="function" ? w(i) : w); } };
  lay(ring.from,ring.to,mid,i => verde(i>>3)); lay(ring.from,ring.from+.03,high,bronze); lay(ring.to-.03,ring.to,high,bronze);
}
