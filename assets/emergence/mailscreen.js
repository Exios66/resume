// The monitor on the sorting hall's review desk: its place, its model, and what it shows while nobody is at it. What runs on
// it is the terminal of Mailroom Reloaded (github.com/Exios66/mailroom-reloaded, src/mailroom_reloaded/api/tui), whose banner,
// colours and boot lines these are. The session itself is in mailshell.js.
import { desk } from "./mailroom.js";
import { joiner } from "./casework.js";
import { drawn, lettered } from "./blockletters.js";
import { cases } from "./cases.js";
const { sin, cos, PI, floor } = Math;

// Its middle on the desk. A visitor uses it from the desk's chair.
export const monitor = { x:desk[0]+.02, y:desk[1]+.12, z:1.045, lean:.10 };
const glass = [.158,.1185], setting = { width:480, height:360 };
export const onMonitor = [monitor.x,monitor.y,monitor.z];

// The banner as Mailroom Reloaded prints it (banner.txt, at d3e832d).
export const banner = drawn(lettered("MAILROOM"));

const amber = "#ffb86c", pale = "#d8d4ce", dim = "#8a8782", green = "#4ade80", cyan = "#67e8f9";
const said = [["mailroom@floor — sorting hall",pale],["boot: tty · crt on · theme amber",dim],["[ ok ] pigeonholes · 3,302 documents",green],["[ ok ] sorter · on duty",green],["[ ok ] review desk · "+cases.length+" papers waiting",green],["type 'help' to begin.",amber]];
// It starts afresh every so often: the banner, then a line at a time.
const round = 26, lead = 1.1, every = .32;
export function standby(ctx, time, awake) {
  const { width:w, height:h } = setting, t = awake ? round-1 : time%round, one = (w-64)/banner.across;
  ctx.fillStyle = "#0a0d11"; ctx.fillRect(0,0,w,h);
  // Roofs along the foot of the glass, as in the terminal itself.
  for (const [color,up,step,k] of [["#0e1712",86,46,3],["#101a14",58,34,5]]) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0,h);
    for (let x=-20,i=0;x<w+60;x+=step*.8,i++) { ctx.lineTo(x,h-up*.5); ctx.lineTo(x+step/2,h-up*(.72+.28*sin(i*k*1.7))); }
    ctx.lineTo(w,h); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#131920"; ctx.fillRect(0,0,w,30);
  ctx.font = "600 14px 'JetBrains Mono', monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  ctx.beginPath(); ctx.arc(20,15,4.5,0,2*PI); ctx.fillStyle = green; ctx.fill();
  ctx.fillStyle = dim; ctx.fillText("mailroom@floor",34,15);
  ctx.textAlign = "right"; ctx.fillStyle = amber; ctx.fillText("amber",w-18,15);
  // The tube flares as the banner comes up.
  const flare = Math.max(0,1-t/.9);
  ctx.save(); ctx.translate(32,50); ctx.scale(one,one*1.02);
  const lit = "rgb(255,"+floor(184+60*flare)+","+floor(108+120*flare)+")";
  for (const [rects,color] of [[banner.lines,flare>.03 ? lit : "#c98b4c"],[banner.blocks,lit]]) { ctx.fillStyle = color; for (const rect of rects) ctx.fillRect(...rect); }
  ctx.restore();
  ctx.textAlign = "left"; ctx.font = "600 17px 'JetBrains Mono', monospace";
  const shown = floor((t-lead)/every);
  said.forEach(([text,color],k) => { if (k<=shown) { ctx.fillStyle = color; ctx.fillText(text,32,158+k*25); } });
  if (shown<said.length) return;
  const y = h-28;
  ctx.fillStyle = green; ctx.fillText("mailroom@floor:",32,y); ctx.fillStyle = cyan; ctx.fillText("~",32+ctx.measureText("mailroom@floor:").width,y);
  ctx.fillStyle = pale; ctx.fillText("$",32+ctx.measureText("mailroom@floor:~ ").width,y);
  if (awake || time%1.06<.53) { ctx.fillStyle = amber; ctx.fillRect(32+ctx.measureText("mailroom@floor:~ $ ").width,y-10,11,20); }
}
// The front of the glass, a little before the case, and leaning back with it.
const front = [monitor.x,monitor.y-.012,monitor.z];
monitor.tube = { at:front, turn:0, glass, lean:monitor.lean, setting, show:standby, light:[1,.58,.24] };

// --- The model: a walnut case with a brass bezel on a turned foot, and its keyboard ---
export function monitorModel(kit) {
  const own = joiner(kit), { block, bar, ring, turned, quad } = own, { x, y, z, lean } = monitor;
  // A point of the case: across, up its face, and out toward the reader.
  const s = sin(lean), c = cos(lean), p = (a,b,o) => [x+a,y+b*s-o*c,z+b*c+o*s];
  const [w,h] = glass, wide = .200, tall = .160, lip = -.004;
  // The face, in steps: a rounded walnut frame, a brass bezel that slopes to the glass, and the glass's own dark edge.
  const rows = [[wide,tall,-.052,12],[wide,tall,-.006,12],[wide-.006,tall-.006,.006,12],[wide-.012,tall-.012,.010,12],[w+.017,h+.017,.010,12],[w+.013,h+.013,.013,0],[w+.007,h+.007,.011,0],[w+.001,h+.001,.004,2],[w-.004,h-.004,-.004,2]];
  rows.slice(1).forEach(([a,b,o,m],k) => {
    const [d,e,q] = rows[k], at = (i,u,v,t) => p([-1,1,1,-1][i%4]*u,[-1,-1,1,1][i%4]*v,t);
    for (let i=0;i<4;i++) quad(at(i,d,e,q),at(i+1,d,e,q),at(i+1,a,b,o),at(i,a,b,o),m);
  });
  // Behind it the case draws in twice round the tube, with vents across its top.
  const back = [[wide,tall,-.052,0],[wide-.012,tall-.012,-.052,0],[wide-.020,tall-.016,-.15,0],[.085,.075,-.245,-.012],[.070,.060,-.262,-.012]];
  back.slice(1).forEach(([a,b,o,g],k) => {
    const [d,e,q,f] = back[k], at = (i,u,v,t,r) => p([-1,1,1,-1][i%4]*u,[-1,-1,1,1][i%4]*v+r,t);
    for (let i=0;i<4;i++) quad(at(i,d,e,q,f),at(i+1,d,e,q,f),at(i+1,a,b,o,g),at(i,a,b,o,g),k ? 2 : 12);
    if (k===back.length-2) quad(at(0,a,b,o,g),at(1,a,b,o,g),at(2,a,b,o,g),at(3,a,b,o,g),2);
  });
  for (let k=0;k<5;k++) bar(p(-.11,tall-.0125,-.07-k*.015),p(.11,tall-.0125,-.07-k*.015),.0022,0,6);
  // A lamp and two knobs under the glass.
  ring(p(-w+.012,-tall+.022,.011),(a,b) => [a,0,b],[0,-1,0],.0055,.0016,0,18,6); block(...p(-w+.012,-tall+.022,.010),.007,.004,.007,26,.002);
  for (const a of [w-.012,w-.040]) bar(p(a,-tall+.022,.008),p(a,-tall+.022,.020),.0085,0,18);
  // The foot, and the neck it tilts on.
  turned(x,y+.115,[[.115,.7855],[.117,.794],[.108,.802],[.062,.810],[.034,.822],[.026,.845],[.030,.862],[.022,.872],[.022,.905]],0,40);
  bar([x-.045,y+.115,.902],[x+.045,y+.115,.902],.017,0,16);
  keyboard(kit);
}
function keyboard({ quad, tri, limb }) {
  // Laid out square, and turned a little out of the reader's way as it is built.
  const x = desk[0]-.475, y = desk[1]-.185, t = .16, c = cos(t), s = sin(t), at = ([u,v,z]) => [x+u*c-v*s,y+u*s+v*c,z];
  const { block } = joiner({ quad:(a,b,d,e,m) => quad(at(a),at(b),at(d),at(e),m), tri:(a,b,d,m) => tri(at(a),at(b),at(d),m) });
  block(0,0,.8035,.335,.140,.018,12,.005); block(0,0,.8135,.316,.120,.004,2,.001);
  [[13,.0236],[13,.0236],[12,.0256],[10,.0307]].forEach(([n,pitch],j) => {
    for (let k=0;k<n;k++) block(-.1535+pitch*(k+.5),.043-j*.0225,.8205,pitch-.0035,.0188,.011,j===2 && k===n-1 || !j && !k ? 26 : 18,.0024);
  });
  block(0,-.047,.8205,.15,.0168,.011,18,.0024);
  // Its lead goes round behind the tray to the back of the monitor.
  const lead = [[.10,.066,.800],[.135,.115,.793],[.20,.17,.798],[.27,.225,.798],[.34,.27,.798],[.42,.27,.82],[.45,.26,.88]].map(at);
  limb(lead,lead.map(() => .0042),2,8);
}
