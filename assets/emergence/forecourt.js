// What a visitor does at the entrance: stands before the museum, walks up the steps, and goes in through the bronze doors.
// The plan and the stone are in portico.js, the drawing in facade.js. The walk (walk.js) loads this when the museum opens.
import { court, door, entrancePath, entranceWay, groundAt, onDoors } from "./portico.js";
import { facadePass } from "./facade.js";
import { faces, plaqueLabel } from "./carving.js";
import { entrance } from "./bays.js";
import { layered, leafUnit, reliefUnit } from "./leafage.js";

const here = name => new URL(name,import.meta.url);
async function decoded(name, options) {
  const answer = await fetch(here(name),{ signal:AbortSignal.timeout(30000) });
  if (!answer.ok) throw Error("The entrance did not load");
  return createImageBitmap(await answer.blob(),options);
}

// draw: the walk's renderer. visitor: where they stand, the clock, and how to say, sound and show something.
export async function forecourt(draw, visitor) {
  // The hall's picture is asked for as the guided hall asks (panorama() in rotunda.js), without the version the build
  // writes after a whole name. At two addresses a browser would fetch it twice.
  const raw = { colorSpaceConversion:"none", premultiplyAlpha:"none" }, leafy = async (name, unit) => layered(unit,await decoded(name,raw));
  const [light, hall, tones, shapes] = await Promise.all([decoded("firmament/entrance.png",raw),decoded(["atrium","webp"].join("."),{ resizeWidth:2048, resizeHeight:1024, resizeQuality:"high" }),leafy("firmament/foliage.webp",leafUnit),leafy("firmament/foliage-relief.webp",reliefUnit),faces()]);
  const front = draw.furnish(entrance,facadePass({ light, hall, leaves:[tones,shapes], sky:draw.sky }));
  // Whether the visitor is on the way in, and whether they have gone.
  let going = false, gone = false;
  const leave = () => { if (gone) return; gone = true; visitor.leave(); };
  // In through the doors. Asked for again on the way, it is done at once.
  function goInside() {
    if (going || visitor.still()) { front.state.open = front.state.wanted = 1; return leave(); }
    going = true;
    front.state.wanted = 1;
    visitor.sing("doors");
    visitor.walk(entranceWay(draw.view.x,draw.view.y,0,door.y+1.9),leave,0);
  }
  return {
    title:"The entrance",
    start:court.start, stop:court.stop,
    // The court is wide: people walk faster here than indoors.
    pace:1.9,
    buttons:{}, labels:[plaqueLabel],
    path:entrancePath, way:entranceWay, ground:groundAt,
    goInside,
    // The way in was broken off by the visitor's own step.
    halt() { front.state.open = front.state.wanted; visitor.paint(); },
    stopped() { going = false; },
    // The doors open for whoever comes up to them, and going through them is going in.
    moved(x, y) {
      if (gone) return;
      if (!going) front.state.wanted = y > 5.2 && Math.abs(x) < 5 ? 1 : 0;
      if (visitor.still()) front.state.open = front.state.wanted;
      if (y > door.y+.55) leave();
    },
    enter() { going = gone = false; front.state.open = front.state.wanted = 0; },
    reshaped:() => false,
    tap(px, py, eye, way) {
      if (!onDoors(eye,way)) return false;
      goInside();
      return true;
    }
  };
}
