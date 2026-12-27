// What a visitor does in the planetarium: the dial and levers of its console, a tap on a star, and what is said and
// written of it. The plan and the words are in planetarium.js, the drawing in dome.js. The walk (walk.js) loads this
// the first time somebody goes in, with the sky and the recorded stories.
import { charted, guide, starAt, onDome, nearest, controlAt, neurons, room } from "./planetarium.js?v=86a6894576";

const written = ["atlas/ring-0.json?v=6b4c8c32ac","atlas/ring-1.json?v=a9f82088a2","atlas/ring-2.json?v=adac6e4ce4","atlas/ring-3.json?v=94af04a714","atlas/ring-4.json?v=4ec967cd3e","atlas/ring-5.json?v=9d671e35ec","atlas/ring-6.json?v=096606c1a9","atlas/ring-7.json?v=09b007bc1c"];
const fetched = async (name, kind) => {
  const answer = await fetch(new URL(name,import.meta.url),{ signal:AbortSignal.timeout(30000) });
  if (!answer.ok) throw Error("The atlas did not load");
  return answer[kind]();
};

// How far the visitor looks up to read, as the walk counts it.
const upward = .56;
// draw: the walk's renderer. visitor: where they stand, the clock, and how to say, sound and show something.
export async function starroom(draw, visitor) {
  const [{ domePass }, bytes, stories] = await Promise.all([import("./dome.js?v=f266205cb4"),fetched("atlas/sky.bin?v=d56d2dee2a","arrayBuffer"),fetched("atlas/stories.json?v=1b004e2565","json")]);
  draw.openSky({ domePass });
  const sky = draw.sky, words = guide(stories), rings = [];
  const stars = charted(new Uint8Array(bytes));
  sky.fill(stars);
  // What was written in each layer comes down the line when one of its stars is first chosen, and that of the first star,
  // which the lever pushes until another is chosen, on the way in.
  const ring = layer => rings[layer] ??= fetched(written[layer],"json").catch(error => { rings[layer] = undefined; throw error; });
  let turned = -1, last = words.dial[0], asked = 0;
  // Where the visitor is looking: a page is written there, in the middle of what the buttons leave free, and always as large.
  function place() {
    // As wide as reads well, and never wider than the picture: a tall screen is narrow, and the dome bends the upper lines outward.
    const v = draw.view, wide = Math.min(1.3,2.1*Math.atan(.74/v.sx)), rise = (upward+(v.sx > v.sy ? -.02 : .13))/v.sy, eye = [v.x,v.y,v.eye], at = onDome(eye,[Math.sin(v.angle),Math.cos(v.angle),rise]);
    return [Math.atan2(at[0],at[1]),Math.asin(Math.min(1,(at[2]-room.spring)/room.r)),wide*Math.hypot(...at.map((c,i) => c-eye[i]))/room.r];
  }
  function show({ name, note, page }) {
    if (page) sky.write(page,visitor.time(),...place());
    visitor.say(name,note,page && page.lead+" "+page.story);
    if (page) visitor.lookUp(-upward);
    if (visitor.still()) sky.finish(visitor.time());
    visitor.paint();
  }
  function choose(k) {
    asked++;
    last = k;
    sky.choose(k);
    ring(Math.floor(k/neurons)).catch(() => {});
    visitor.sing("star"+Math.floor(k/neurons));
    show(words.chosen(k));
  }
  // Both kinds of push need their layer's stories, and are dropped if the visitor has gone on to something else meanwhile.
  async function pushed(act) {
    const own = ++asked, mine = () => own === asked && visitor.here();
    const slow = setTimeout(() => { if (mine()) show({ name:"One moment", note:"The stories of this layer are on their way." }); },400);
    try {
      const told = await ring(Math.floor(last/neurons));
      if (mine()) act(told);
    } catch {
      if (mine()) show({ name:"The stories did not load", note:"Check the connection, then pull the lever again." });
    } finally {
      clearTimeout(slow);
    }
  }
  const bearing = ([x,y,z]) => [x,y,z-room.spring].map(c => c/(room.r-.03));
  const actions = {
    star() { turned = (turned+1)%words.dial.length; choose(words.dial[turned]); },
    push:() => pushed(told => {
      if (sky.state.chosen !== last) sky.choose(last);
      sky.push(visitor.time(),bearing(starAt(stars,last,visitor.time())),1,1);
      visitor.sing("push");
      show(words.pushed(last,Math.round(stars[4*last+2]*100),told));
    }),
    random:() => pushed(told => {
      const pick = Math.random()*told.random.length|0, a = Math.random()*2*Math.PI, up = .25+.5*Math.random(), out = Math.sqrt(1-up*up);
      sky.choose(-1);
      sky.push(visitor.time(),[out*Math.sin(a),out*Math.cos(a),up],.75,2);
      visitor.sing("push");
      show(words.random(last,pick,told));
    }),
    sift() {
      asked++;
      const to = (sky.state.wanted+1)%words.sifted.length;
      sky.quiet(visitor.time());
      sky.sift(to);
      visitor.sing("sift");
      show(words.sifted[to]);
    }
  };
  return {
    ...actions,
    enter(calm) {
      asked++;
      turned = -1;
      last = words.dial[0];
      ring(Math.floor(last/neurons)).catch(() => {});
      sky.clear();
      sky.enter(calm);
    },
    // A tap: on a control of the console, or on a star. project gives where a place is on the picture. Says whether it was.
    tap(px, py, eye, way, project) {
      const control = controlAt(eye,way);
      if (control) { actions[control](); return true; }
      if (way[2] < 0) return false;
      const k = nearest(stars,visitor.time(),sky.state.wanted,project,px,py,24);
      if (k >= 0) choose(k);
      return k >= 0;
    }
  };
}
