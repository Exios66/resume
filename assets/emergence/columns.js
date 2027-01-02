// The pair of columns beside the museum's doorway: the one part of it that belongs to the room behind it (threshold.js).
// Each stands at x, y, .26 m to the left and right at most, from the floor to the beam at 3.98 m. s is -1 on the left and 1 on the right.
import { made } from "./materials.js";
const { cos, sin, PI } = Math, tau = PI*2;
const ivory = cut => made("ivory",cut), bronze = made("bronze"), verde = made("verde");

const foot = ({ box }, x, y, m = ivory(0)) => box(x,y,.12,.52,.52,.24,m);
const head = ({ box }, x, y, m = ivory(0)) => { box(x,y,3.68,.42,.42,.12,bronze); box(x,y,3.86,.52,.52,.24,m); };
// A round shaft through rows of [radius, height, material of the piece that ends there].
function drum({ quad }, x, y, rows, around = 16) {
  const at = (j, r, z) => [x+r*cos(j*tau/around),y+r*sin(j*tau/around),z];
  for (let i=1;i<rows.length;i++) for (let j=0;j<around;j++) quad(at(j,rows[i-1][0],rows[i-1][1]),at(j+1,rows[i-1][0],rows[i-1][1]),at(j+1,rows[i][0],rows[i][1]),at(j,rows[i][0],rows[i][1]),rows[i][2]);
}
// Flutes cut into the shaft; twist turns it round by so many radians on its way up.
function flutes({ quad }, x, y, m, twist = 0, steps = 1) {
  const at = (j, t) => { const r = (j%2 ? .165 : .195)*(1-.12*t), a = j*tau/20+twist*t; return [x+r*cos(a),y+r*sin(a),.24+3.38*t]; };
  for (let i=0;i<steps;i++) for (let j=0;j<20;j++) quad(at(j,i/steps),at(j+1,i/steps),at(j+1,(i+1)/steps),at(j,(i+1)/steps),m);
}
export function fluted(kit, x, y, s) { foot(kit,x,y); flutes(kit,x,y,ivory(s>0 ? 1 : 9)); head(kit,x,y); }

// Twin orbits: a smooth shaft of the room's night blue, and two rings tilted about it, one the mirror of the other.
function orbits(kit, x, y, s) {
  foot(kit,x,y); drum(kit,x,y,[[.17,.24],[.15,3.62,2]],20); head(kit,x,y);
  for (const k of [-1,1]) kit.curve(13,t => [x+.235*cos(t*tau),y+.235*sin(t*tau),2.02+k*s*.20*cos(t*tau)+k*.34],.013,bronze);
  kit.bud(x+.235*cos(.9),y+.235*sin(.9),2.02+s*.20*cos(.9)+.34,.045,5); kit.bud(x+.235*cos(.9),y+.235*sin(.9),2.02-s*.20*cos(.9)-.34,.045,4);
}
// Flight deck: a mast in an airfield's warning bands, with its lamp.
function mast(kit, x, y) {
  foot(kit,x,y,29); const rows = [[.13,.24]];
  for (let i=1;i<=7;i++) rows.push([.13-.004*i,.24+3.38*i/7,i%2 ? 27 : 28]);
  drum(kit,x,y,rows,16); for (let i=1;i<7;i++) kit.box(x,y,.24+3.38*i/7,.27,.27,.035,29);
  head(kit,x,y); kit.box(x,y+.24,3.86,.20,.05,.09,5);
}
// Axon grove: a trunk of the grove's own bark, which forks under the beam.
function trunk(kit, x, y, s) {
  foot(kit,x,y);
  const at = t => [x+.05*sin(5*t+s),y+.04*sin(4*t),.20+2.5*t];
  kit.limb([0,.12,.3,.5,.7,.86,1].map(at),[.24,.17,.15,.135,.13,.14,.13],3,9);
  const [a,b,c] = at(.97);
  for (const k of [-1,1]) kit.limb([[a,b,c-.06],[a+k*.10,b+.02,c+.42],[a+k*.15,b+.03,c+.78],[a+k*.20,b,c+1.12]],[.095,.075,.055,.05],3,7);
  for (let i=0;i<3;i++) { const u = (i-1)*.8; kit.limb([[x+.14*sin(u),y+.14*cos(u),.34],[x+.24*sin(u),y+.25*cos(u),.16],[x+.25*sin(u),y+.29*cos(u),.0]],[.05,.04,.02],3,5); }
  kit.box(x,y,3.86,.52,.52,.24,ivory(0));
}
// Tide hall: a mooring pile, with the turns of a rope about it, under a bronze cap.
function pile(kit, x, y, s) {
  foot(kit,x,y,verde); drum(kit,x,y,[[.185,.24],[.17,3.62,12]],12); head(kit,x,y);
  kit.curve(66,t => [x+.195*cos(s*t*tau*5.5),y+.195*sin(s*t*tau*5.5),1.02+.30*t],.027,1);
}
// Spiral pavilion: the same flutes, turned as they climb.
function twisted(kit, x, y, s) { foot(kit,x,y,12); flutes(kit,x,y,ivory(s>0 ? 1 : 9),s*PI*1.5,9); head(kit,x,y,12); }
// The Lattice: blocks set one on another, each a cell that is on or off.
function stacked({ box }, x, y, s) {
  for (let i=0;i<9;i++) {
    const wide = .38+.06*((i*5+(s>0))%3);
    box(x,y,(i+.5)*3.98/9,wide,wide,3.98/9-.012,(i+(s>0))%3 ? 3 : 2);
    if (i%3===(s>0 ? 1 : 2)) box(x-s*.06,y+wide/2,(i+.5)*3.98/9,.16,.012,.045,4);
  }
}
// Glass garden: a wisteria climbs the shaft.
function climbed(kit, x, y, s) {
  foot(kit,x,y); drum(kit,x,y,[[.17,.24],[.15,3.62,ivory(s>0 ? 1 : 9)]],14); head(kit,x,y);
  const at = t => { const a = s*(t*tau*2.2)+.6; return [x+(.20-.02*t)*cos(a),y+(.20-.02*t)*sin(a),.06+3.3*t,a]; };
  kit.curve(20,t => at(t).slice(0,3),.019,12);
  for (let i=0;i<36;i++) {
    const [a,b,c,w] = at(.10+.88*i/36), u = -sin(w), v = cos(w), k = i%2 ? 1 : -1, r = .055+.02*(i%3);
    kit.quad([a,b,c],[a+r*.5*cos(w)+k*r*u,b+r*.5*sin(w)+k*r*v,c+r*.4],[a+r*.9*cos(w)+k*r*1.3*u,b+r*.9*sin(w)+k*r*1.3*v,c-r*.5],[a+r*.5*cos(w)+k*r*.3*u,b+r*.5*sin(w)+k*r*.3*v,c-r*.9],i%3 ? 14 : 15);
    if (i%6===4) { kit.bud(a+.04*cos(w),b+.04*sin(w),c-.05,.036,13); kit.bead(a+.04*cos(w),b+.04*sin(w),c-.115,.026,17); }
  }
}
// Sorting hall: a post of turned walnut with brass collars, as on the sorting tree.
function turnedPost(kit, x, y) {
  foot(kit,x,y,12);
  drum(kit,x,y,[[.19,.24],[.19,.50,12],[.13,.62,12],[.13,.66,0],[.17,.80,12],[.185,1.15,12],[.15,1.75,12],[.115,2.45,12],[.115,2.50,0],[.155,2.62,12],[.155,2.78,12],[.115,2.90,12],[.115,2.95,0],[.14,3.62,12]],16);
  head(kit,x,y,12);
}
// Planetarium: a telescope stood on end. Each tube of walnut slides out of the one below it, through a ring of brass.
function telescope(kit, x, y) {
  foot(kit,x,y); drum(kit,x,y,[[.215,.24],[.215,1.34,12],[.238,1.34,0],[.238,1.42,0],[.172,1.42,0],[.172,2.46,12],[.194,2.46,0],[.194,2.54,0],[.130,2.54,0],[.130,3.62,12]],20); head(kit,x,y);
}
export const columns = { 0:orbits, 1:mast, 2:trunk, 3:pile, 4:twisted, 5:stacked, 7:climbed, 8:turnedPost, 11:telescope };
