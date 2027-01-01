// The museum's joinery for what it hangs and stands: frames, cases to read at, plates and the turned and rounded pieces they
// are built from. Everything takes a room's workshop kit (rooms.js) and the print (prints.js) it is made for.
import { onto } from "./prints.js";
const { sin, cos, PI, min } = Math;
const tau = PI*2, sides = [-1,1];

export function joiner({ quad, tri, limb, rod }) {
  // Turned on a lathe: [radius, height, material] rows, joined in order. axis: the point it stands on and the way it points.
  const turned = (x, y, rows, m, around = 32) => rows.slice(1).forEach(([r,z,own],i) => {
    const [q,w] = rows[i], at = (k,s,h) => [x+s*cos(k*tau/around),y+s*sin(k*tau/around),h];
    for (let j=0;j<around;j++) {
      if (q) tri(at(j,q,w),at(j+1,q,w),at(j+1,r,z),own ?? m);
      if (r) tri(at(j,q,w),at(j+1,r,z),at(j,r,z),own ?? m);
    }
  });
  // A block with its edges taken off, so that they catch the light.
  const block = (x, y, z, w, d, h, m, off = .008) => {
    const c = min(off,w/3,d/3,h/3), half = [w/2,d/2,h/2], at = (...v) => [x+v[0],y+v[1],z+v[2]];
    for (let k=0;k<3;k++) {
      const [u,v] = [(k+1)%3,(k+2)%3], put = (a,b,e) => { const p = []; p[k] = e; p[u] = a; p[v] = b; return at(...p); };
      for (const s of sides) {
        const [U,V] = [half[u]-c,half[v]-c];
        quad(put(-U,-V,s*half[k]),put(U,-V,s*half[k]),put(U,V,s*half[k]),put(-U,V,s*half[k]),m);
        // The bevel between this face and the next.
        for (const t of sides) quad(put(t*U,-V,s*half[k]),put(t*U,V,s*half[k]),put(t*half[u],V,s*(half[k]-c)),put(t*half[u],-V,s*(half[k]-c)),m);
      }
    }
    for (const a of sides) for (const b of sides) for (const e of sides)
      tri(at(a*half[0],b*(half[1]-c),e*(half[2]-c)),at(a*(half[0]-c),b*half[1],e*(half[2]-c)),at(a*(half[0]-c),b*(half[1]-c),e*half[2]),m);
  };
  // A round bar, capped at both ends.
  const bar = (a, b, r, m, around = 12) => {
    const e = .25*r/Math.hypot(...a.map((v,k) => b[k]-v)), on = t => a.map((v,k) => v+(b[k]-v)*t);
    limb([a,on(e),on(1-e),b],[r*.7,r,r,r*.7],m,around);
    limb([b,on(1-e)],[r*.7,r],m,around);
  };
  // A ring of round section. put(a, b) gives a point of its plane from two amounts, and n is that plane's normal.
  const ring = (at, put, n, R, r, m, long = 48, around = 10) => {
    const p = (i,j) => { const a = i*tau/long, b = j*tau/around, q = R+r*cos(b); return at.map((v,k) => v+put(q*cos(a),q*sin(a))[k]+n[k]*r*sin(b)); };
    for (let i=0;i<long;i++) for (let j=0;j<around;j++) quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),m);
  };
  return { turned, block, bar, ring, quad, tri, limb, rod };
}

// A moulding round a print with its corners mitred. rows: [out from its edge, forward of its face, material].
function moulding({ quad }, print, rows) {
  const p = onto(print), { w, h } = print;
  rows.slice(1).forEach(([o,c,m],i) => {
    const [q,d] = rows[i], at = (k,out,fore) => { const [a,b] = [[-1,-1],[1,-1],[1,1],[-1,1]][k%4]; return p(a*(w/2+out),b*(h/2+out),fore); };
    for (let k=0;k<4;k++) quad(at(k,q,d),at(k+1,q,d),at(k+1,o,c),at(k,o,c),m);
  });
}
// A picture lamp: a slim brass tube on a bent arm from the top of the frame.
function pictureLamp({ limb, bar }, p, top, long, reach = .17) {
  limb([p(0,top,.02),p(0,top+.05,.03),p(0,top+.10,.07),p(0,top+.115,reach)],[.008,.008,.008,.008],0,10);
  bar(p(-long,top+.105,reach),p(long,top+.105,reach),.021,0,16);
  bar(p(-long*.93,top+.090,reach-.006),p(long*.93,top+.090,reach-.006),.010,5,10);
}
// A walnut frame with a gilt slip, and a lamp over it.
export function framed(kit, print, { lamp = true, deep = .05 } = {}) {
  const own = joiner(kit), wood = 12, gilt = 0;
  moulding(own,print,[[0,.004,gilt],[.004,.022,gilt],[.014,.026,gilt],[.022,.018,gilt],[.026,.040,wood],[.046,.058,wood],[.074,.062,wood],[.094,.048,wood],[.100,.030,gilt],[.112,.030,gilt],[.118,.020,wood],[.118,-deep,wood]]);
  if (lamp) pictureLamp(own,onto(print),print.h/2+.118,min(.55,print.w*.2));
}
// A case to read at: the page in a walnut top with a brass lip, on two shaped ends and a stretcher.
export function readingCase(kit, print) {
  const own = joiner(kit), p = onto(print), { w, h, at:[x,y,z], face, lean } = print, edge = .085, thick = .055;
  moulding(own,print,[[0,.003,0],[.004,.012,0],[.012,.014,0],[.018,.006,12],[.060,.010,12],[edge-.012,.006,12],[edge,-.008,12],[edge,-thick,12],[edge-.03,-thick-.02,12]]);
  const W = w/2+edge-.03, H = h/2+edge-.03;
  own.quad(p(-W,-H,-thick-.02),p(W,-H,-thick-.02),p(W,H,-thick-.02),p(-W,H,-thick-.02),12);
  // The lip that keeps a book from sliding off.
  own.bar(p(-w/2,-h/2-.05,.022),p(w/2,-h/2-.05,.022),.012,0,12);
  const u = [-cos(face),sin(face)], v = [-sin(face),-cos(face)], to = (a,b,h2) => [x+a*u[0]+b*v[0],y+a*u[1]+b*v[1],h2];
  for (const s of sides) {
    const a = s*(w/2-.16), t = .035, reach = h/2*sin(lean)-.10;
    // Each end is cut from one board: a foot, a waist, and a head that takes the slope.
    const outline = [[-.30,.05],[.30,.05],[.27,.11],[.10,.20],[.08,.46],[reach,z+reach/Math.tan(lean)-.085],[-reach,z-reach/Math.tan(lean)-.085],[-.08,.40],[-.10,.20],[-.27,.11]];
    outline.forEach(([b,q],i) => { const [c,r] = outline[(i+1)%outline.length]; own.quad(to(a-t,b,q),to(a+t,b,q),to(a+t,c,r),to(a-t,c,r),12); });
    for (const e of [-t,t]) for (const [i,j,k,l] of [[0,1,2,9],[9,2,3,8],[8,3,4,7],[7,4,5,6]]) own.quad(...[i,j,k,l].map(n => to(a+e,...outline[n])),12);
    own.bar(to(a-.045,-.24,.03),to(a+.045,-.24,.03),.028,0,14); own.bar(to(a-.045,.24,.03),to(a+.045,.24,.03),.028,0,14);
  }
  own.bar(to(-w/2+.16,0,.30),to(w/2-.16,0,.30),.022,0,14);
  pictureLamp(own,p,h/2+edge-.02,min(.32,w*.2),.15);
}
// The brass foot a leaning plate stands on.
export function plateFoot(kit, print) {
  const { quad } = kit, p = onto(print), { w, h } = print, low = -h/2, deep = .012;
  const a = w/2, top = [p(-a,h/2,-.002),p(a,h/2,-.002)], back = [p(-a,h/2,-deep),p(a,h/2,-deep)], foot = p(0,low,0)[2];
  for (const [q,r] of [[-a,a]]) {
    quad(top[0],top[1],back[1],back[0],0);
    // Down from the back of its top edge to the shelf: a solid wedge.
    const down = back.map(([u,v]) => [u,v,foot]), front = [p(q,low,-.002),p(r,low,-.002)];
    quad(back[0],back[1],down[1],down[0],0);
    quad(front[0],top[0],back[0],down[0],0); quad(front[1],top[1],back[1],down[1],0);
  }
}
// A panel to read at the edge of a walk: a thin brass tray on two bent posts, each on a turned foot.
export function panelStand(kit, print) {
  const own = joiner(kit), p = onto(print), { w, h, at:[x,y], face } = print, deep = .03;
  moulding(own,print,[[0,.002,0],[.003,.010,0],[.014,.012,0],[.022,.004,0],[.022,-deep,0],[.010,-deep-.006,2]]);
  own.quad(p(-w/2-.01,-h/2-.01,-deep-.006),p(w/2+.01,-h/2-.01,-deep-.006),p(w/2+.01,h/2+.01,-deep-.006),p(-w/2-.01,h/2+.01,-deep-.006),2);
  for (const s of sides) {
    const a = s*w*.33, low = p(a,-h*.30,-deep-.022), high = p(a,h*.30,-deep-.022), n = [sin(face),cos(face)];
    // The post stands a little behind the middle and bends to run along the back.
    const [fx,fy] = [x-a*cos(face)-n[0]*.06,y+a*sin(face)-n[1]*.06], mid = p(a,-h*.02,-deep-.03);
    own.limb([[fx,fy,.02],[fx,fy,.45],[fx,fy,mid[2]-.16],[(fx+mid[0])/2,(fy+mid[1])/2,mid[2]-.045],mid],[.021,.019,.018,.018,.016],0,14);
    own.bar(low,high,.013,0,12);
    own.turned(fx,fy,[[.085,0],[.085,.012],[.076,.022],[.040,.030],[.028,.048],[.022,.07]],0,28);
  }
  own.bar(p(-w*.33,-h*.02,-deep-.03),p(w*.33,-h*.02,-deep-.03),.011,0,12);
}
