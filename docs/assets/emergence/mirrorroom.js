// What a visitor does in the hall of mirrors: tells the two machines more, step by step, and sees the crowd they made of 241
// people. The plan, the numbers and the words are in mirrors.js, the drawing in glasshouse.js. The walk (walk.js) loads this
// the first time somebody goes in.
import { hallPath, hallWay, hallSeat, onHallSeat, onTwin, view, seesMirrors, told, gathered } from "./mirrors.js?v=2eefd1524c";
import { glassPass } from "./glasshouse.js?v=3c73de7377";

// The room's own buttons and its case study stand in a row above the steering, as the planetarium's do. The rules come with the
// room, so nobody downloads them who does not go in.
const styles = `
.rotunda.walking[data-space="12"] .gallery-nav {
  justify-content: flex-end; row-gap: 4px;
  &::before { content: ""; order: -1; flex: 0 0 100%; }
  & :is(.begin,.sail) { order: -4; } & a { order: -3; } & .rest { order: -2; }
}
@media (max-width: 600px) {
  .rotunda.walking[data-space="12"] .gallery-nav { display: flex; flex-wrap: wrap; row-gap: 3px; }
  .rotunda.walking[data-space="12"] .steering { flex: 1 0 100%; }
  .rotunda.walking[data-space="12"] .gallery-nav > :is(button,a) { flex: 1 1 0; min-width: 0; padding: 4px 6px; font-size: 14px; line-height: 1.15; white-space: normal; }
}
@media (max-height: 510px) {
  .rotunda.walking[data-space="12"] .caption { -webkit-line-clamp: 4; }
}
@media (max-height: 510px) and (min-width: 601px) {
  .rotunda.walking[data-space="12"] .gallery-nav { flex: none; flex-wrap: wrap; gap: 3px 6px; width: min(50%,400px); }
  .rotunda.walking[data-space="12"] .steering { flex: 1 0 100%; & > * { flex: 1 1 0; } }
  .rotunda.walking[data-space="12"] .gallery-nav > :is(button,a) { flex: 1 1 0; min-width: 0; padding: 4px 6px; line-height: 1.15; white-space: normal; }
}`;

// draw: the walk's renderer. visitor: where they stand, the clock, and how to say, sound and show something.
export async function mirrorroom(draw, visitor) {
  const glass = draw.furnish(12,glassPass);
  // How much the machines have been told, from 0 to 3, or -1 before anybody asks. Whether the crowd stands in the glass.
  let step = -1, crowded = false;
  function show({ name, note }, sound) {
    visitor.rename("play",buttons.play[0] = step<0 ? "Look closer" : step<told.length-1 ? "Tell it more" : "Start again");
    visitor.rename("sail",buttons.sail[0] = crowded ? "See the pairs" : "See the crowd");
    visitor.say(name,note);
    visitor.sing(sound);
    // From the door the images are small. Whoever cannot see both mirrors well is taken to where they can.
    if (!seesMirrors(draw.view.x,draw.view.y,draw.view.angle)) visitor.go(view,hallWay);
    if (visitor.still()) glass.finish();
    visitor.paint();
  }
  function tell(k) {
    step = k;
    crowded = false;
    glass.tell(k);
    show(told[k],"told"+k);
  }
  const more = () => tell((step+1)%told.length);
  // The crowd is as the machines had it when they had been told everything.
  function gather() {
    if (crowded) return tell(step);
    step = told.length-1;
    crowded = true;
    glass.gather(step);
    show(gathered,"crowd");
  }
  const buttons = { play:["Look closer",more], sail:["See the crowd",gather] };
  if (!document.querySelector("#mirror-styles")) document.querySelector("#museum").append(Object.assign(document.createElement("style"),{ id:"mirror-styles", textContent:styles }));
  return {
    title:"The Psychometric Digital Twin",
    // Where a visitor comes to a stand after the door.
    stop:-2.7,
    buttons,
    path:hallPath,
    seats:{ by:hallSeat, on:onHallSeat, way:hallWay, tops:[.46] },
    enter(calm) {
      step = -1;
      crowded = false;
      visitor.rename("play",buttons.play[0] = "Look closer");
      visitor.rename("sail",buttons.sail[0] = "See the crowd");
      glass.enter(calm);
    },
    // The clock has stopped: whatever was on its way is there at once, as the words already say.
    halt() { glass.finish(); visitor.paint(); },
    reshaped:() => false,
    // A tap on the figure or on a mirror at the end tells the machines more. Says whether it was one.
    tap(px, py, eye, way) {
      if (!onTwin(eye,way)) return false;
      more();
      return true;
    }
  };
}
