// What a visitor does in the hall of mirrors. The plan and the numbers are in mirrors.js, the drawing in glasshouse.js.
// The walk (walk.js) loads this the first time somebody goes in.
import { hallPath, hallWay, hallSeat, onHallSeat } from "./mirrors.js?v=d0524c6528";
import { glassPass } from "./glasshouse.js?v=76df48f08f";

export async function mirrorroom(draw) {
  const glass = draw.furnish(12,glassPass);
  return {
    title:"The Psychometric Digital Twin",
    // Where a visitor comes to a stand after the door.
    stop:-2.7,
    buttons:{},
    path:hallPath,
    seats:{ by:hallSeat, on:onHallSeat, way:hallWay, tops:[.46] },
    enter:calm => glass.enter(calm),
    reshaped:() => false,
    tap:() => false
  };
}
