// What a visitor does on the lower level (undercroft.js): walks round the lift, looks over the four barriers, and is told
// what each site will be. The walk (walk.js) loads this the first time somebody takes the lift down.
import { sites, landing, lookout, cellarPath, cellarWay, siteBefore, openingAt } from "./undercroft.js";
import { lift } from "./lift.js";
import { siteLabels } from "./siteboards.js";
import { cellarPass } from "./cellar.js";
const { sin, cos, hypot } = Math;

// draw: the walk's renderer. visitor: how to look round and take somebody somewhere.
export async function lowerroom(draw, visitor) {
  const room = draw.furnish(13,cellarPass);
  return {
    labels:siteLabels, stop:landing.y, buttons:{}, path:cellarPath, way:cellarWay,
    enter() {},
    halt() {},
    reshaped:() => false,
    // How the lift stands: how high its cab is over this floor, and how far its doors are open here.
    pose(high, doors) { room.state.cab = high; room.state.doors = doors; },
    // What the visitor stands before: the lift, a site, or nothing.
    before(x, y, angle) {
      const far = hypot(x,y);
      if (far<4.2 && -(x*sin(angle)+y*cos(angle))/far > .88) return "lift";
      const k = siteBefore(x,y,angle);
      return k<0 ? -1 : "site "+k;
    },
    site:k => sites[k],
    // A tap on the lift calls it, and one on a site goes up to its barrier. Says whether it was on either.
    tap(px, py, [x,y,z], way) {
      const [a,b,c] = way, over = hypot(a,b) || 1e-6, u = a/over, v = b/over;
      // The lift: how near the line of sight passes its middle.
      const along = -(x*u+y*v), beside = Math.abs(x*v-y*u);
      if (along>0 && beside<lift.shaft+.05) { visitor.ride(); return true; }
      // The sites: where the line of sight meets the wall of each, inside its arch.
      const k = sites.findIndex(({ turn }) => {
        const toward = a*sin(turn)+b*cos(turn), t = (6.55-x*sin(turn)-y*cos(turn))/toward, across = (x+a*t)*cos(turn)-(y+b*t)*sin(turn), high = z+c*t;
        return toward>1e-4 && t>0 && high>.15 && high<openingAt(across);
      });
      if (k<0) return false;
      const [p,q] = lookout(sites[k]);
      visitor.go({ x:p, y:q, face:sites[k].turn },cellarWay);
      return true;
    }
  };
}
