// The computer in the far corner of the Tide hall's pier, on which the owner's Wave Laboratory runs (wavelab.js): its place, its
// model, and what its screen shows (tube.js draws it).
const { sin, cos } = Math;
// turn: the way someone faces to use it. clear: how close to its middle nobody can walk. z: the middle of the screen.
export const helm = { x:-1.12, y:4.05, turn:-.42, clear:.66, z:1.17 };
const [s,c] = [sin(helm.turn),cos(helm.turn)];
// The glass: half its width and height, and how far it stands out before the middle of the stand.
export const glass = [.235,.176];
const out = .205;
helm.screen = [helm.x-out*s,helm.y-out*c,helm.z];
helm.keys = { x:helm.x-1.12*s, y:helm.y-1.12*c, face:helm.turn };

// Built about its own middle with its reader on the near side, along -y; tideHall() turns it into place.
export function helmModel(kit) {
  const { box } = kit;
  // A stand of the pier's own wood, bound in brass, and a shelf with a rail.
  box(0,0,.045,.50,.44,.07,12); box(0,0,.42,.27,.25,.72,12); box(0,0,.12,.31,.29,.03,0); box(0,0,.74,.31,.29,.03,0);
  box(0,-.04,.80,.76,.60,.045,12); box(0,-.343,.80,.78,.012,.06,0);
  for (const side of [-1,1]) box(side*.384,-.04,.80,.012,.60,.06,0);
  machine(kit);
}
// The machine itself, whose shelf is .82 high: a keyboard, and a case that narrows behind the tube.
export function machine({ box, quad, rod }) {
  // The keyboard, in rows of keys.
  box(.0,-.255,.835,.44,.13,.026,2);
  for (let row=0;row<4;row++) for (let k=0;k<12;k++) box(-.187+k*.034,-.297+row*.028,.852,.026,.020,.012,10);
  // The case, which narrows behind the tube, on its foot.
  box(0,.02,.852,.36,.30,.06,2);
  const front = -.17, wide = .315, low = .885, high = 1.43, back = .27, slim = .18, rise = .97, top = 1.34;
  const near = [[-wide,front,low],[wide,front,low],[wide,front,high],[-wide,front,high]], mid = near.map(([x,,z]) => [x,.03,z]);
  const far = [[-slim,back,rise],[slim,back,rise],[slim,back,top],[-slim,back,top]];
  for (const [a,b] of [[near,mid],[mid,far]]) for (let k=0;k<4;k++) quad(a[k],a[(k+1)%4],b[(k+1)%4],b[k],10);
  quad(...far,10); quad(...near,2);
  // The bezel stands proud of the glass.
  const [w,h] = glass, z = helm.z, face = -.195;
  box(0,face,z+h+.035,2*wide,.05,.08,10); box(0,face,(low+z-h)/2,2*wide,.05,z-h-low,10);
  for (const side of [-1,1]) box(side*(w+wide)/2,face,z,wide-w,.05,2*h+.01,10);
  // A dark plate over the top, which would shine in the moonlight.
  box(0,-.07,high,2*wide-.03,.19,.012,2); quad([-.29,.03,high+.004],[.29,.03,high+.004],[.165,.265,top+.006],[-.165,.265,top+.006],2);
  // A lamp and a slot for disks under the glass, and vents along the top.
  box(-.235,face-.026,.935,.022,.008,.012,4); box(.14,face-.026,.935,.17,.006,.012,2);
  for (let k=0;k<5;k++) box(0,-.08+k*.035,high+.003,.34,.012,.008,2);
  rod([.20,.24,1.0],[.20,.10,.05],.012,2);
}

const setting = { width:320, height:240 };
helm.tube = { at:helm.screen, turn:helm.turn, glass, setting, show:sea, light:[.16,.75,1] };
// Its screen shows a sea: rows of swell, one behind another, and a small ship that rides them.
const swell = (x, row, time) => Math.sin(x*.021+row*.9-time*.9)*.62+Math.sin(x*.047-row*1.7+time*1.25)*.28+Math.sin(x*.011+row*.37+time*.5)*.5;
export function sea(ctx, time, awake) {
  const { width:w, height:h } = setting, horizon = 84, rows = 13;
  const sky = ctx.createLinearGradient(0,0,0,horizon+30);
  sky.addColorStop(0,"#020a16"); sky.addColorStop(1,"#0d4a66");
  ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
  for (let row=0;row<rows;row++) {
    const near = ((row+1)/rows)**1.6, y = horizon+near*(h-horizon+6), high = 2+12*near, wide = .35+.9*near;
    const at = x => y-high*swell((x-w/2)/wide+400,row,time);
    if (row===6) ship(ctx,w*.5+46*Math.sin(time*.07),at,time);
    ctx.beginPath(); ctx.moveTo(-4,at(-4));
    for (let x=4;x<=w+4;x+=8) ctx.lineTo(x,at(x));
    ctx.strokeStyle = "hsl("+(196-14*near)+" 85% "+(38+34*near)+"%)"; ctx.lineWidth = 1+1.8*near;
    ctx.lineTo(w+4,h+20); ctx.lineTo(-4,h+20); ctx.closePath();
    ctx.fillStyle = "hsl("+(205-8*near)+" 82% "+(9+9*near)+"%)"; ctx.fill(); ctx.stroke();
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 29px Arial, Helvetica, sans-serif"; ctx.fillStyle = "#e6fbff"; ctx.fillText("WAVE LAB",w/2,34);
  ctx.font = "700 14px 'JetBrains Mono', monospace"; ctx.fillStyle = "#7fe3f5";
  if (awake || time%2.4<1.7) ctx.fillText(awake ? "under way" : "press to set sail",w/2,60);
}
function ship(ctx, x, at, time) {
  ctx.save();
  ctx.translate(x,(at(x-16)+at(x+16))/2+2);
  ctx.rotate(Math.atan2(at(x+16)-at(x-16),32)*.7+.02*Math.sin(time*1.3));
  ctx.fillStyle = "#f2643d"; ctx.beginPath(); ctx.moveTo(-31,-10); ctx.lineTo(35,-10); ctx.lineTo(27,5); ctx.lineTo(-27,5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f7f3e6"; ctx.fillRect(-26,-27,13,17);
  ["#ffc857","#5fd0c5","#e98ab8","#ffc857"].forEach((colour,k) => { ctx.fillStyle = colour; ctx.fillRect(-10+k*10,-18,9,8); });
  ctx.restore();
}
