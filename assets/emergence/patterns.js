// The pattern in the floor at a world's door, one for each room. Each is worked out from its rule, never drawn by eye. They are
// laid in the apron that threshold.js frames: half: how far it goes to either side. from, to: where it begins and ends.
import { made } from "./materials.js";
const { exp, min, max } = Math;

// What the Wave Laboratory shows in the Tide hall: waves on deep water travel in groups, and each crest runs through its
// group at twice the group's speed. It comes up at the back, is tallest in the middle and dies away at the front. Time runs
// across the floor from left to right, and the way the waves go runs along it.
//   length: from crest to crest. speed: the group's. reach: how long the group is. widest: half the breadth of its tallest crest.
export const waveGroup = { length:.15, speed:.22, reach:.36, widest:.052 };
// Where crest n is at time t, and half its breadth there.
export const crest = (n, t) => n*waveGroup.length+2*waveGroup.speed*t;
export const swelling = (n, t) => waveGroup.widest*exp(-(((crest(n,t)-waveGroup.speed*t)/waveGroup.reach)**2));

function waves({ quad }, { half, from, to }) {
  const middle = (from+to)/2, end = (to-from)/2, steps = 18, at = i => -half+2*half*i/steps, within = s => min(end,max(-end,s));
  const field = (x, u, v, w, z, m) => quad([x,v,z],[u,v,z],[u,w,z],[x,w,z],m);
  field(-half,half,from,to,.015,made("ivory",1));
  const many = Math.ceil((end+2*waveGroup.speed*half)/waveGroup.length);
  for (let n=-many;n<=many;n++) for (let i=0;i<steps;i++) {
    const [t,u] = [at(i),at(i+1)], [a,b] = [swelling(n,t),swelling(n,u)];
    // Too fine to cut in stone.
    if (max(a,b) < .002) continue;
    const [low,high,far,near] = [crest(n,t)-a,crest(n,t)+a,crest(n,u)+b,crest(n,u)-b].map(within);
    if (high-low+far-near > 1e-4) quad([t,middle+low,.0155],[u,middle+near,.0155],[u,middle+far,.0155],[t,middle+high,.0155],made("verde"));
  }
  // The way of the group itself.
  const way = t => middle+waveGroup.speed*t, broad = .007;
  quad([-half,way(-half)-broad,.016],[half,way(half)-broad,.016],[half,way(half)+broad,.016],[-half,way(-half)+broad,.016],made("bronze"));
}
export const patterns = { 3:waves };
