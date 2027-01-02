// The trees of the Glass Garden: where its cherries and maples stand, and how each grows. A tree has chance numbers of its own, so no two
// are alike. Its wood is part of the garden's mesh; its blossom and leaves are in orchard.js, which the garden fetches when it opens.
const { sin, cos, PI } = Math;
const tau = 2*PI;

// Where each stands, how high its crown is, which way its trunk leans, and how much of it grows: those on the walks are fullest.
export const trees = [
  ["cherry",-3.35,-1.5,3.95,.42,1],["cherry",3.35,-1.5,3.75,-.42,1],["cherry",-3.35,4.5,4.10,.42,1],["cherry",-7.99,6,3.9,.4,.72],["cherry",7.99,6,4.05,-.4,.72],
  ["maple",-4.45,18.9,3.55,.45,1],["cherry",0,27.1,4.1,.2,.72],["maple",-5.2,25.6,3.5,.4,.72],["cherry",5.1,25.7,3.8,-.35,.72]
].map(([kind,x,y,high,lean,full],i) => ({ kind, x, y, high, lean, full, seed:271+89*i }));

// Chance numbers that tell neighbouring seeds well apart.
export const chances = seed => () => { seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15,1|seed); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const mix = (a, b, t) => a.map((c,k) => c+(b[k]-c)*t);

// A tree's limbs, each a line that thins, and its clouds: the rounded places in the air that its twigs fill, [middle, half its size].
// A cherry spreads like an umbrella; a maple lays its leaves in level tiers.
export function grow({ kind, x, y, high, lean, seed }) {
  const chance = chances(seed), pick = (a, b) => a+(b-a)*chance(), maple = kind==="maple", limbs = [], clouds = [];
  const sway = pick(-.10,.10), fork = [x+lean,y+.14,high*pick(.44,.52)];
  limbs.push({ points:[[x,y,-.06],[x+lean*.10,y+sway*.3,high*.09],[x+lean*.38,y+sway+.05,high*.27],[x+lean*.80,y+sway*.6+.11,high*.40],fork],radii:[.27,.195,.165,.150,.135], sides:9 });
  // Roots grip the ground.
  for (let j=0;j<5;j++) {
    const a = j*tau/5+x+pick(-.25,.25), long = pick(.44,.66);
    limbs.push({ points:[[x,y,.16],[x+.24*cos(a),y+.24*sin(a),.085],[x+long*cos(a+.2),y+long*sin(a+.2),-.04]], radii:[.13,.075,.018], sides:5 });
  }
  const bough = (from, knee, end, thick, sides) => limbs.push({ points:[from,mix(from,knee,.55),knee,end], radii:[thick,thick*.78,thick*.56,thick*.17], sides });
  const twigs = (from, a, n, reach, thick, rise) => {
    for (let j=0;j<n;j++) {
      const b = a+(n>1 ? (j/(n-1)-.5)*pick(1.5,2.1) : 0), long = reach*pick(.75,1.15), up = maple ? pick(-.05,.12) : pick(-.22,.30)+rise, tip = [from[0]+long*cos(b),from[1]+long*sin(b),from[2]+up];
      bough(from,[from[0]+long*.5*cos(b+.2),from[1]+long*.5*sin(b+.2),from[2]+up*.5+(maple ? .03 : .10)],tip,thick,5);
      const r = pick(.52,.70);
      clouds.push({ at:mix(from,tip,.86), r:maple ? [r*1.25,r*1.25,r*.36] : [r,r,r*.66], limb:limbs.length-1 });
    }
  };
  const n = maple ? 7 : 6, turn = pick(0,tau);
  for (let i=0;i<n;i++) {
    // Each bough leaves the fork at its own height. Lower ones reach farther.
    const a = turn+i*2.39996+pick(-.25,.25), t = i/(n-1), reach = (maple ? 1.30 : 1.22)*(1-.45*t)*pick(.85,1.12), top = high-.42+(maple ? 1.0 : .72)*t;
    const end = [fork[0]+reach*cos(a),fork[1]+reach*sin(a),top], knee = [fork[0]+reach*.50*cos(a-.15),fork[1]+reach*.50*sin(a-.15),fork[2]+(top-fork[2])*.66];
    bough(fork,knee,end,.085-.02*t,6);
    twigs(end,a,3,.72,.019,.10*t);
    clouds.push({ at:[end[0],end[1],end[2]+(maple ? .06 : .16)], r:maple ? [.62,.62,.20] : [.60,.60,.42], limb:limbs.length-4 });
  }
  return { limbs, clouds };
}
// Their wood, for the garden's mason: limb(points, radii, material, sides).
export function wood(limb, bark) {
  for (const tree of trees) for (const { points, radii, sides } of grow(tree).limbs) limb(points,radii,bark,sides);
}
