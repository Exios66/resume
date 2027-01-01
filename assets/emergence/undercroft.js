// The lower level, under the hall and by the same lift: a brick undercroft with four halls that are still being built, one to
// a project. This file is its plan and its words: where things are, where a visitor can walk, and what each site says. The
// drawing is in cellar.js, the pieces in worksites.js, what is printed there in siteboards.js, and what a visitor does in
// lowerroom.js. The lift stands in the middle and opens north. x is east, y north and z up, in metres.
const { sin, cos, PI, hypot, abs, sqrt, max } = Math;

// wall: how far the wall of each site is from the lift. eighth: half the turn from one site to the next. south: the wall
// behind the lift. spring and crown: where the vault starts on the wall and how high it is round the lift. well: how far
// the shaft's own walls are from its middle.
export const cellar = { wall:6.6, eighth:PI/8, south:-1.3, spring:3.3, crown:4.75, well:1.0, pier:6.894 };
// The opening of a site: half its width, where its arch starts and how much it rises. thick: the wall it is cut through.
export const arch = { half:1.8, spring:2.0, rise:.78, thick:.35 };
export const bay = { half:2.15, deep:3.75, spring:2.12, rise:.86 };
// The vault rises over the way from the wall to the lift as a quarter of an ellipse does.
export const vaultAt = d => cellar.spring+(cellar.crown-cellar.spring)*sqrt(max(0,1-(max(0,d-cellar.well)/(cellar.wall-cellar.well))**2));

// The four sites, from the left as one steps out of the lift. slug: its case study. said: what the placard tells of it.
export const sites = [
  { slug:"loss-ledger", name:"Loss Ledger", sort:"Being built: Loss Ledger",
    note:"Insurers’ 95% ranges for what they still owed caught the real cost 76% of the time. This hall will show why. Solid columns are money already paid. The wire ones are the forecast." },
  { slug:"telematics-risk", name:"Telematics Risk Model", sort:"Being built: Telematics Risk Model",
    note:"How much should the way you drive change what you pay? Five price tiers hang over a car that is still under its sheet. The drivers are made up." },
  { slug:"llm-island", name:"LLM Island", sort:"Being built: LLM Island",
    note:"A town for simulated people, built to watch how groups hold together or fall out. The houses are going up. No islander has moved in, so there are no findings yet." },
  { slug:"degen-llms", name:"The Mandalay Bay", sort:"Being built: The Mandalay Bay",
    note:"A satirical casino where every chip is make-believe. The first of its 37 slot machines has arrived, and half the sign is lit. Not affiliated with the real Mandalay Bay." }
].map((site,k) => ({ ...site, turn:(2*k-3)*cellar.eighth }));

// A place in a site: so far to the right of its middle and so far in from the face of its wall.
export const inSite = ({ turn }, across, deep) => {
  const far = cellar.wall+deep;
  return [far*sin(turn)+across*cos(turn),far*cos(turn)-across*sin(turn)];
};
// Where a visitor stands to look into one, and where they step out of the lift to.
export const lookout = site => inSite(site,0,-1.75);
export const landing = { x:0, y:2.05 };

const onWay = (x, y) => abs(x)<.34 && y>-.2 && y<2;
export function cellarPath(x, y) {
  if (onWay(x,y)) return true;
  if (y<cellar.south+.5 || hypot(x,y)<1.28) return false;
  return Array.from({ length:8 },(_,k) => (2*k-3)*cellar.eighth).every(a => x*sin(a)+y*cos(a) < cellar.wall-.95);
}
const side = across => across>0 ? 1 : -1;
// Whether the straight way from one place to another comes too close to the lift.
function pastLift(x, y, u, v) {
  const [dx,dy] = [u-x,v-y], long = hypot(dx,dy) || 1, t = max(0,-(x*dx+y*dy)/long);
  return t<long && abs(x*dy-y*dx)/long < 1.4;
}
// From a place to the floor before the lift's doors, by the side of the lift it is on.
const toDoors = (x, y) => y<1.6 ? [[side(x)*1.5,1.6],[0,2.1]] : [[0,2.1]];
// The way from one place to another, round the lift and not through it.
export function cellarWay(x, y, u, v) {
  const [leaving,boarding] = [onWay(x,y),onWay(u,v)], end = [u,v];
  if (leaving && boarding) return [end];
  if (leaving) return [...toDoors(u,v).reverse(),end];
  if (boarding) return [...toDoors(x,y),end];
  if (!pastLift(x,y,u,v)) return [end];
  // Past the lift on the side its doors are, up one side of it and down the other.
  const [from,to] = [side(x || u),side(u || x)];
  return [[from*1.5,1.5],...(to===from ? [] : [[to*1.5,1.5]]),end];
}

// The site a visitor stands before, or -1.
export function siteBefore(x, y, angle) {
  return sites.findIndex(site => {
    const [u,v] = inSite(site,0,.4), far = hypot(u-x,v-y);
    return far<4.1 && ((u-x)*sin(angle)+(v-y)*cos(angle))/far > .88;
  });
}

// The worked example from Thomas Mack's paper of 1993, which the Loss Ledger runs through the same SQL as its real books:
// what had been paid on each year's accidents, by how many years had passed. The oldest year comes first.
export const paid = [
  [357848,1124788,1735330,2218270,2745596,3319994,3466336,3606286,3833515,3901463],
  [352118,1236139,2170033,3353322,3799067,4120063,4647867,4914039,5339085],
  [290507,1292306,2218525,3235179,3985995,4132918,4628910,4909315],
  [310608,1418858,2195047,3757447,4029929,4381982,4588268],
  [443160,1136350,2128333,2897821,3402672,3873311],
  [396132,1333217,2180715,2985752,3691712],
  [440832,1288463,2419861,3483130],
  [359480,1421128,2864498],
  [376686,1363294],
  [344014]
];
// Chain-ladder: how much older years grew from one age to the next, all together, tells how much a younger one will.
export function filled(triangle) {
  const n = triangle.length, sum = list => list.reduce((a,b) => a+b,0);
  const growth = Array.from({ length:n-1 },(_,j) => sum(triangle.slice(0,n-1-j).map(row => row[j+1]))/sum(triangle.slice(0,n-1-j).map(row => row[j])));
  return triangle.map(row => { const all = [...row]; while (all.length<n) all.push(all.at(-1)*growth[all.length-1]); return all; });
}
// The price for each fifth of drivers, from the safest, in the plan an insurer would file.
export const tiers = ["×0.70","×0.70","×0.75","×1.20","×1.25"];
// How high the opening of a site is at a place across it. Beyond its sides there is none.
export const openingAt = across => {
  const { half, spring, rise } = arch, R = (half*half+rise*rise)/(2*rise);
  return abs(across)<half ? spring+rise-R+sqrt(R*R-across*across) : 0;
};
export const archAt = ({ half, spring, rise }, n = 24, grow = 0) => {
  const R = (half*half+rise*rise)/(2*rise), middle = spring+rise-R, turn = Math.asin(half/R);
  return Array.from({ length:n+1 },(_,i) => { const a = -turn+2*turn*i/n; return [(R+grow)*sin(a),middle+(R+grow)*cos(a)]; });
};
