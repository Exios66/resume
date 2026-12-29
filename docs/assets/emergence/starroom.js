// What a visitor does in the planetarium: the dial and levers of its console, a tap on a star, and what is said and
// written of it. The plan and the words are in planetarium.js, the drawing in dome.js. The walk (walk.js) loads this
// the first time somebody goes in, with the sky and the recorded stories.
import { charted, guide, starAt, nearest, controlAt, neurons, room, skyPath, skyWay, skySeat, onSkySeat } from "./planetarium.js?v=1c6785ae5a";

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
  const [{ domePass }, bytes, stories] = await Promise.all([import("./dome.js?v=fad5f07b54"),fetched("atlas/sky.bin?v=d56d2dee2a","arrayBuffer"),fetched("atlas/stories.json?v=1b004e2565","json")]);
  const sky = draw.furnish(11,domePass), words = guide(stories), rings = [];
  const stars = charted(new Uint8Array(bytes));
  sky.fill(stars);
  // What was written in each layer comes down the line when one of its stars is first chosen, and that of the first star,
  // which the lever pushes until another is chosen, on the way in.
  const ring = layer => rings[layer] ??= fetched(written[layer],"json").catch(error => { rings[layer] = undefined; throw error; });
  let turned = -1, last = words.dial[0], asked = 0;
  // The page that hangs in the room, and the way its reader faced.
  let open = null;
  // Hangs a page where the visitor looks, in the middle of what the buttons leave free. It stays there when they walk on.
  function hang(page, face = draw.view.angle) {
    const v = draw.view, { y, w, h, width, height } = visitor.space(), ahead = [Math.sin(face),Math.cos(face)];
    // At arm's length of the console, and never beyond the wall.
    const along = v.x*ahead[0]+v.y*ahead[1], far = Math.min(3,.85*(-along+Math.sqrt(Math.max(0,along*along+room.r**2-v.x**2-v.y**2))));
    const above = (1-2*(y+h/2)/height-visitor.horizon+upward)*far/v.sy;
    open = { page, face };
    sky.write(page,visitor.time(),{ w, h, middle:[v.x+ahead[0]*far,v.y+ahead[1]*far,v.eye+above], facing:ahead, reach:far, across:2*far/(width*v.sx), up:2*far/(height*v.sy) });
  }
  function show({ name, note, page }) {
    // First the placard: how much room there is for the page depends on how much it says.
    visitor.say(name,note,page && page.lead+" "+page.after+": "+page.story);
    if (page) { hang(page); visitor.lookUp(-upward); }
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
      open = null;
      sky.quiet(visitor.time());
      sky.sift(to);
      visitor.sing("sift");
      show(words.sifted[to]);
    }
  };
  return {
    title:"The Neuron Atlas",
    // Where a visitor comes to a stand after the door.
    stop:-4,
    buttons:{ play:["Push it",actions.push], feed:["Push at random",actions.random], sail:["What is left",actions.sift], identify:["Next star",actions.star] },
    path:skyPath,
    seats:{ by:skySeat, on:onSkySeat, way:skyWay, tops:[.45,.8] },
    // Only the reader needs the schematic. A missing module leaves the case study usable.
    diagram() {
      const star = last, slot = document.createElement("div");
      slot.textContent = "Opening the steering diagram…";
      import("./steering.js?v=e178f8ed79").then(({ steering }) => {
        if (slot.isConnected) slot.replaceWith(steering(stories,star,ring));
      }).catch(() => { slot.textContent = "The diagram could not load. Read the recorded results below."; });
      return slot;
    },
    enter(calm) {
      asked++;
      turned = -1;
      last = words.dial[0];
      ring(Math.floor(last/neurons)).catch(() => {});
      open = null;
      sky.clear();
      sky.enter(calm);
    },
    // The picture has another shape: what is written is set again to fit it. Says whether there was anything.
    reshaped() {
      if (!open) return false;
      hang(open.page,open.face);
      sky.finish(visitor.time());
      return true;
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
