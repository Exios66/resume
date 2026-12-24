// The lectern by the first exhibit, where the museum's guest book lies open: its place in the hall and its model.
const { sin, cos, PI } = Math;
// turn and r: its place, out from the middle of the hall. z: the middle of the open pages. stand: how far out a
// visitor stops before it. foot: the floor it closes off, back to the pier behind it, where there is only a corner to
// get caught in.
export const lectern = { turn:-PI/6, r:4.25, z:1.2, reach:.42, stand:3.28 };
lectern.x = lectern.r*sin(lectern.turn);
lectern.y = lectern.r*cos(lectern.turn);
lectern.foot = { x:4.9*sin(lectern.turn), y:4.9*cos(lectern.turn), clear:1.6 };
// Its reading lamp, at the middle of the shade.
const shade = [.22,lectern.r-.02,1.62];
export const lecternLamp = [shade[0]*cos(lectern.turn)+shade[1]*sin(lectern.turn),shade[1]*cos(lectern.turn)-shade[0]*sin(lectern.turn),shade[2]];

// Built looking outward along y, so its reader stands on the near side; hallAdditions() turns it into place.
export function lecternModel({ box, rod, limb, quad, tri, curve, bead }) {
  const r = lectern.r, sides = [-1,1], lean = .46, up = 1.13;
  // A stepped foot, a turned brass stem and a collar under the desk.
  box(0,r,.04,.66,.60,.08,1); box(0,r,.105,.52,.46,.05,0); box(0,r,.17,.40,.34,.09,2); box(0,r,.23,.30,.26,.03,0);
  limb([.24,.30,.36,.46,.74,.94,1.0,1.06].map(z => [0,r,z]),[.105,.085,.05,.062,.045,.05,.085,.12],0,10);
  bead(0,r,.62,.082,0);
  for (const s of sides) curve(6,t => [s*(.05+.22*sin(t*PI/2)),r+.02,.80+.24*t],.014,0);
  // The desk leans toward its reader: u runs across it, v up its slope and w out of it.
  const at = (u,v,w) => [u,r+v*cos(lean)-w*sin(lean),up+v*sin(lean)+w*cos(lean)];
  const slab = (u0,u1,v0,v1,w0,w1,m) => {
    const c = [w0,w1].flatMap(w => [v0,v1].flatMap(v => [u0,u1].map(u => at(u,v,w))));
    for (const [a,b,d,e] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]) quad(c[a],c[b],c[d],c[e],m);
  };
  slab(-.44,.44,-.30,.30,-.05,0,12);
  slab(-.46,.46,-.335,-.30,-.055,.035,0); slab(-.46,.46,.30,.325,-.055,.012,0);
  for (const s of sides) slab(s*.44-.012,s*.44+.012,-.30,.30,-.052,.008,0);
  // The book: a rose cover, and two blocks of leaves that rise from the spine and fall to the fore-edge.
  slab(-.375,.375,-.245,.245,0,.012,13);
  const leaf = t => .016+.050*Math.pow(sin(PI*Math.min(1,.16+.84*t)),.7)*(1-.35*t), wide = .355, tall = .232, folds = 9;
  for (const s of sides) {
    for (let i=0;i<folds;i++) {
      const a = i/folds, b = (i+1)/folds, ha = leaf(a), hb = leaf(b);
      quad(at(s*a*wide,-tall,ha),at(s*b*wide,-tall,hb),at(s*b*wide,tall,hb),at(s*a*wide,tall,ha),18);
      for (const v of [-tall,tall]) quad(at(s*a*wide,v,.012),at(s*b*wide,v,.012),at(s*b*wide,v,hb),at(s*a*wide,v,ha),1);
    }
    quad(at(s*wide,-tall,.012),at(s*wide,tall,.012),at(s*wide,tall,leaf(1)),at(s*wide,-tall,leaf(1)),1);
    // Signatures, one to a ruled line. The pen rises and falls as it goes along, and every hand is its own.
    const ink = (from,to,n,line,width,m) => {
      for (let i=0;i<n;i++) {
        const [a,b] = [i/n,(i+1)/n], [u,v] = [from+(to-from)*a,from+(to-from)*b], [p,q] = [line(a),line(b)];
        quad(at(s*u*wide,p,leaf(u)+.004),at(s*v*wide,q,leaf(v)+.004),at(s*v*wide,q+width,leaf(v)+.004),at(s*u*wide,p+width,leaf(u)+.004),m);
      }
    };
    const rows = s < 0 ? 6 : 4;
    for (let k=0;k<rows;k++) {
      const v = .150-k*.066, first = s < 0 ? .90 : .13, way = -s, long = .30+.30*Math.abs(sin(k*2.3+s)), hand = k*1.7+s;
      ink(.10,.92,6,() => v-.017,.0022,10);
      ink(first,first-way*long,22,t => v+.030*Math.pow(Math.abs(sin(t*7+hand)),3)*(1-.6*t)+.008*sin(t*(38+6*sin(hand)))*(1-.5*t),.0065,k%4===1 ? 13 : k%3===2 ? 20 : 2);
    }
  }
  // A ribbon out over the lip, and a pen waiting in the gutter.
  quad(at(-.012,.20,.020),at(.012,.20,.020),at(.012,-.30,.040),at(-.012,-.30,.040),19);
  quad(at(-.012,-.30,.040),at(.012,-.30,.040),at(.020,-.345,-.10),at(-.004,-.345,-.10),19);
  rod(at(.13,-.262,.030),at(.31,-.255,.034),.009,2); rod(at(.31,-.255,.034),at(.325,-.254,.034),.010,0); rod(at(.13,-.262,.030),at(.105,-.264,.026),.005,5);
  // A small lamp leans over the page on a brass stem.
  curve(10,t => { const a = PI*.62*t; return [.36-.10*sin(a)*t,r+.30-.02-.30*(1-cos(a))*.55,up+.13+.46*sin(a)]; },.012,0);
  const [lx,ly,lz] = [.27,r-.02,1.63], half = .20;
  for (let i=0;i<8;i++) {
    const a = PI*i/8, b = PI*(i+1)/8, p = (q,x) => [x,ly-.062*cos(q),lz+.055*sin(q)];
    quad(p(a,lx-half),p(b,lx-half),p(b,lx+half-.1),p(a,lx+half-.1),0);
  }
  for (const x of [lx-half,lx+half-.1]) for (let i=0;i<8;i++) {
    const p = q => [x,ly-.062*cos(q),lz+.055*sin(q)];
    tri([x,ly,lz],p(PI*i/8),p(PI*(i+1)/8),0);
  }
  box(lx-.05,ly,lz-.004,2*half-.13,.10,.012,5);
}
