// The water of the wave room, worked out rather than drawn. Its surface is a sheet of cells, and each cell follows one rule:
// it is pulled toward the average of its four neighbours. Swells, rings from a fingertip, echoes off the walls and the
// places where they cross all come out of that rule, and nothing here knows about any of them.
import { pool, swellEvery, swellSpeed } from "./poolroom.js?v=616e312ac5";
const { max, min, round, sin, exp, PI, hypot, floor, ceil } = Math;

export const cell = .1, across = round((pool.x[1]-pool.x[0])/cell), along = round((pool.y[1]-pool.y[0])/cell);
const beat = 1/60, pull = (swellSpeed*beat/cell)**2;
// The whole sheet is drawn back to its level, slowly, so it neither fills nor drains.
const level = .5*beat*beat;

export function water() {
  const w = across+2, h = along+2;
  let now = new Float32Array(w*h), before = new Float32Array(w*h), time = 0, owed = 0;
  // Four numbers a cell for the picture: height, slope east, slope north, and how far it bulges, which gathers light below.
  const picture = new Float32Array(across*along*4);
  // How much of its motion a cell keeps each beat: nearly all, and less on the steps, where a swell spends itself.
  const keep = new Float32Array(h).map((_,j) => 1-beat*(.16+3.4*max(0,1-(j-1)*cell/1.5)**2));
  function step() {
    // The sheet has a border of one cell that copies its neighbour, so a wave meets a wall and comes back.
    for (let i=1;i<w-1;i++) { now[i] = now[i+w]; now[i+w*(h-1)] = now[i+w*(h-2)]; }
    for (let j=0;j<h;j++) { now[j*w] = now[j*w+1]; now[j*w+w-1] = now[j*w+w-2]; }
    for (let j=1;j<h-1;j++) {
      const kept = keep[j];
      for (let k=j*w+1,end=j*w+w-1;k<end;k++) {
        const v = now[k];
        before[k] = v+(v-before[k])*kept+pull*(now[k-1]+now[k+1]+now[k-w]+now[k+w]-4*v)-level*v;
      }
    }
    [now,before] = [before,now];
    time += beat;
    // The far wall breathes in and out, a little unevenly along its length, and sends the swells.
    const turn = 2*PI*time/swellEvery, j = h-2;
    for (let i=1;i<w-1;i++) now[j*w+i] += beat*(.030*sin(turn+.5*sin(i*.061))+.011*sin(turn*1.62+i*.05)-.35*now[j*w+i]);
  }
  // Presses the surface down in a round dimple, depth metres deep and wide metres across. While the room is paused nothing
  // evens out, so tap after tap in one place goes no further than two would. Otherwise it would dig a hole.
  function touch(x, y, depth = .035, wide = .20) {
    const a = (x-pool.x[0])/cell+.5, b = (y-pool.y[0])/cell+.5, r = 3*wide/cell;
    for (let j=max(1,floor(b-r));j<=min(h-2,ceil(b+r));j++) for (let i=max(1,floor(a-r));i<=min(w-2,ceil(a+r));i++) {
      const d = hypot(i-a,j-b)*cell/wide, push = depth*(1-d*d)*exp(-d*d);
      const k = j*w+i, down = push>0 ? min(push,max(0,now[k]+2*push)) : max(push,min(0,now[k]+2*push));
      now[k] -= down; before[k] -= down;
    }
  }
  function draw() {
    for (let j=1,o=0;j<h-1;j++) for (let k=j*w+1,end=j*w+w-1;k<end;k++,o+=4) {
      const l = now[k-1], r = now[k+1], s = now[k-w], n = now[k+w], v = now[k];
      picture[o] = v;
      picture[o+1] = (r-l)/(2*cell);
      picture[o+2] = (n-s)/(2*cell);
      picture[o+3] = (l+r+s+n-4*v)/(cell*cell);
    }
    return picture;
  }
  return {
    touch, draw,
    // Move on by so many seconds. A long gap is not made up for: the water waits with the visitor.
    run(dt) {
      owed = min(owed+dt,.2);
      while (owed >= beat) { step(); owed -= beat; }
    },
    // The swells are already under way when a visitor comes in.
    settle(seconds = 26) { for (let i=0;i<seconds/beat;i++) step(); },
    get time() { return time; },
    height: (x, y) => now[(1+max(0,min(along-1,floor((y-pool.y[0])/cell))))*w+1+max(0,min(across-1,floor((x-pool.x[0])/cell)))]
  };
}
