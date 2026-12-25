// The plants of the glass garden, built from the room kit (rooms.js), and the skins of its two crowns.
const { cos, sin, PI, abs, min, max, hypot, sqrt } = Math;
const tau = PI*2;
// The angle at which a growing tip sets each new petal. No fraction of a turn comes close to it, so no
// petal ever stands straight above an older one.
export const golden = PI*(3-sqrt(5));

// A ball of twenty triangles, and one of eighty.
const balls = (() => {
  const t = (1+sqrt(5))/2, unit = v => { const l = hypot(...v); return v.map(c => c/l); };
  const v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
  const coarse = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
    [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(f => f.map(k => v[k]));
  const middle = (a,b) => unit(a.map((c,k) => (c+b[k])/2));
  return [coarse, coarse.flatMap(([a,b,c]) => { const p = middle(a,b), q = middle(b,c), r = middle(a,c); return [[a,p,r],[p,b,q],[r,q,c],[p,q,r]]; })];
})();

// Blossom and maple crowns are drawn flower by flower and leaf by leaf on their billows: two layers, each
// flower at its own turn, and the shade between them. Returns where in a flower a point lies, how far
// from its heart (below 0 between flowers) and the flower's own tone.
export const crowns = `
vec4 flowerAt(vec2 p, float scale, float seed, bool pointed) {
  vec2 g=p*scale+seed*7.31+.22*sin(p.yx*3.7+seed), cell=floor(g-.5);
  vec4 best=vec4(0.,0.,-1.,0.);
  float top=-1.;
  for (int i=0;i<4;i++) {
    vec2 k=cell+vec2(i&1,i>>1);
    float h=hash(k+seed*13.);
    if (h<=top) continue;
    vec2 q=g-k-.5-(vec2(h,fract(h*57.31))-.5)*.5;
    float r=length(q);
    if (r>.58) continue;
    float c=abs(cos((atan(q.y,q.x)+h*40.)*2.5));
    float edge=pointed ? .13+.45*c*c*c*c : .58*(.62+.38*sqrt(c))-.08*smoothstep(.95,1.,c);
    if (r<edge) { best=vec4(q,r,fract(h*91.7)); top=h; }
  }
  return best;
}`;

export function flora({ box, rod, limb, curve, quad, tri, bud, bead, random }) {
  const sides = [-1,1];
  // --- materials: 12 wood, 13 rose, 14 leaf, 15 pale leaf, 17 violet, 18 cream, 19 vermilion, 20 blue,
  // 21 deep leaf, 22 gravel, 23 moss, 24 falling water, 26 lantern glass, 27 orange, 28 feather, 29 granite,
  // 30 maple leaf, 31 blossom crown, 32 maple crown, 33 the tipping spout (walk.js, palette).

  // Two directions across d.
  function across(d) {
    const s = abs(d[2])>.9 ? [1,0,0] : [0,0,1], e = [d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]], l = hypot(...e);
    const u = e.map(c => c/l);
    return [u,[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]];
  }
  // A flower facing along d: petals cupped round a heart. round gives each a blunt tip.
  function bloom(c, d, r, m, petals = 5, round = false, cup = .3, turn = random()*tau) {
    const [e,f] = across(d), w = PI/petals*(round ? 1.02 : .92);
    const at = (a,k,h) => c.map((v,i) => v+r*(k*(cos(a)*e[i]+sin(a)*f[i])+h*d[i]));
    for (let j=0;j<petals;j++) {
      const a = turn+j*tau/petals, l = at(a-w,.70,cup*.62), q = at(a+w,.70,cup*.62);
      if (!round) { const tip = at(a,1,cup); tri(c,l,tip,m); tri(c,tip,q,m); continue; }
      const p = at(a-w*.48,1,cup), s = at(a+w*.48,1,cup*.9);
      tri(c,l,p,m); tri(c,p,s,m); tri(c,s,q,m);
    }
  }
  // An open flower on a stem, tipped its own way toward the light.
  function flower(x,y,z,r,m,petals=m===17 ? 6 : m===5 ? 8 : 5) {
    const a = x*7.3+y*5.1, t = .34, d = [t*cos(a),t*sin(a),sqrt(1-t*t)];
    bloom([x,y,z],d,r,m,petals,true);
    if (r>.09) bloom([x+d[0]*r*.1,y+d[1]*r*.1,z+d[2]*r*.1],d,r*.55,m===18 ? 13 : m===17 ? 20 : 18,petals,false,.42);
    bud(x+d[0]*r*.16,y+d[1]*r*.16,z+d[2]*r*.18,r*.17,5,.8);
  }
  // A dahlia: every petal turns by the golden angle from the one before, from the rim to the crown.
  function dahlia(x,y,h,r,[outer,middle,heart]) {
    limb([[x,y,-.03],[x+.02,y+.01,h*.55],[x,y,h]],[.014,.012,.012],14,4);
    for (const [a,k] of [[x*9,.35],[x*9+2.6,.55],[x*9+4.4,.2]]) blade([x,y,h*k],a,.26,.075,.5,.9,21,0,4);
    const n = 46, lean = [.20*cos(x*5),.20*sin(x*5)-.12];
    for (let k=0;k<n;k++) {
      const a = k*golden, far = sqrt(1-k/n), rise = .62*(1-far**1.7), m = far>.72 ? outer : far>.36 ? middle : heart;
      const at = (t,w,u) => { const p = r*(far*.62+t*(.20+.24*far)), c = cos(a+w), s = sin(a+w), z = r*(rise+u); return [x+p*c+lean[0]*z,y+p*s+lean[1]*z,h+z]; };
      const w = .30/(far+.28), base = at(0,0,-.04), tip = at(1,0,.10+.16*(1-far)), l = at(.62,-w*.55,.15), q = at(.62,w*.55,.15);
      tri(base,l,tip,m); tri(base,tip,q,m);
    }
  }
  // Culms jointed every half metre, a pale ring at each joint, and hanging sprays of narrow leaves.
  function bamboo(x,y,h) {
    const n = max(4,Math.round(h/.52)), lean = random()*tau, bend = .05+random()*.09, r = .038+random()*.026, sprung = [];
    const at = t => [x+cos(lean)*bend*h*t*t,y+sin(lean)*bend*h*t*t,h*t];
    let before, around = 5;
    const ring = (t,k) => { const c = at(t); return Array.from({ length:around },(_,j) => [c[0]+k*cos(j*tau/around),c[1]+k*sin(j*tau/around),c[2]]); };
    const join = (next,m) => { if (before) for (let j=0;j<around;j++) quad(before[j],before[(j+1)%around],next[(j+1)%around],next[j],m); before = next; };
    for (let i=0;i<=n;i++) {
      const t = i/n, k = r*(1-.55*t);
      join(ring(t,k),14);
      if (i && i<n) { join(ring(t+.012/h,k*1.32),15); join(ring(t+.035/h,k),15); sprung.push(t); }
    }
    for (const t of sprung) {
      if (t<.3) continue;
      const p = at(t), a = random()*tau, reach = (.20+.22*random()), q = [p[0]+reach*cos(a),p[1]+reach*sin(a),p[2]+reach*.75];
      tri(p,q,[q[0],q[1],q[2]-.014],14);
      for (let j=0;j<5;j++) {
        const b = a+(j-2)*.62, l = .30+.16*random(), o = [q[0]+l*cos(b),q[1]+l*sin(b),q[2]-l*(.45+.5*random())], w = .026;
        const mid = [(q[0]+o[0])/2,(q[1]+o[1])/2,(q[2]+o[2])/2+.03];
        tri(q,[mid[0]-w*sin(b),mid[1]+w*cos(b),mid[2]],o,j%2 ? 15 : 14); tri(q,o,[mid[0]+w*sin(b),mid[1]-w*cos(b),mid[2]],j%2 ? 15 : 14);
      }
    }
  }
  // A crown in billows: a large one for each bough and smaller ones budding from it. What lies inside a
  // neighbour is never seen and is left out. near sets loose flowers along its edges.
  function crown(clumps, r, m, near) {
    const within = (p,k) => clumps.some((c,i) => i!==k && ((p[0]-c[0])/r[0])**2+((p[1]-c[1])/r[1])**2+((p[2]-c[2])/r[2])**2<.93);
    const billow = (c,s,ball,k) => {
      const place = v => {
        const f = 1+.13*sin(5.1*v[0]+3.3*v[1]+c[0]*9)+.10*sin(6.3*v[2]-4.7*v[0]+c[1]*7);
        return v.map((d,i) => c[i]+s[i]*f*d);
      };
      for (const face of ball) { const p = face.map(place); if (!p.every(q => within(q,k))) tri(...p,m); }
    };
    clumps.forEach((c,k) => {
      billow(c,r,balls[1],k);
      const buds = near ? 8 : 6;
      for (let j=0;j<buds;j++) {
        const u = 1-2*(j+.5)/buds, a = j*golden+k, w = sqrt(1-u*u), s = .30+.17*random();
        const d = [w*cos(a),w*sin(a),u], o = c.map((v,i) => v+r[i]*.86*d[i]);
        if (!within(o,k)) billow(o,[s,s*.95,s*.74],balls[near ? 1 : 0],k);
      }
      if (near) for (let j=0;j<20;j++) {
        const u = 2*random()-1, a = random()*tau, w = sqrt(1-u*u), d = [w*cos(a),w*sin(a),u], o = c.map((v,i) => v+r[i]*(1.13+.2*random())*d[i]);
        if (!within(o,k)) bloom(o,d,.075+.03*random(),m===32 ? 30 : j%3 ? 13 : 18,5,false,.35);
      }
    });
  }
  function cherry(x,y,h,lean,m=13,sprays=8) {
    const clumps=[], maple=m===30, near=sprays>5;
    const fork=[x+lean,y+.14,h*.58];
    limb([[x,y,-.05],[x+lean*.12,y+.01,h*.09],[x+lean*.42,y+.09,h*.3],fork,[fork[0]-lean*.2,fork[1],fork[2]+.24]],[.36,.23,.18,.17,.09],12,8);
    // Roots grip the ground.
    for (let j=0;j<5;j++) { const a=j*1.257+x; limb([[x+.1*cos(a),y+.1*sin(a),.16],[x+.36*cos(a),y+.36*sin(a),.045],[x+.62*cos(a+.2),y+.62*sin(a+.2),-.03]],[.10,.07,.02],12,5); }
    for(let j=0;j<9;j++) {
      const a=j*2.4, reach=.8+random()*1.12;
      const q=[fork[0]+reach*cos(a),y+reach*sin(a),h+.56*cos(j*1.7)];
      const elbow=[x+lean+.7*cos(a),y+.6*sin(a),q[2]-.47];
      limb([[fork[0],fork[1],fork[2]-.12],[fork[0]+(elbow[0]-fork[0])*.5,fork[1]+(elbow[1]-fork[1])*.5,fork[2]+(elbow[2]-fork[2])*.36],elbow,q],[.115,.088,.066,.03],12);
      clumps.push(q);
      // Drooping sprays: three flowers and a bud on each.
      for(let k=0;k<sprays;k++) {
        const b=a+2.4*k, dx=.8*cos(b), dy=.72*sin(b);
        const tip=[q[0]+dx,q[1]+dy,q[2]-.28-random()*.42];
        rod([tip[0]-dx*.25,tip[1]-dy*.25,tip[2]+.2],tip,.008,12);
        const out=[cos(b)*.7,sin(b)*.7,-.14];
        bloom(tip,out,.105,maple ? 30 : k%3 ? 13 : 18);
        bloom([tip[0]-.10*cos(b),tip[1]-.10*sin(b),tip[2]+.15],[-out[1],out[0],.71],.095,maple ? 30 : 13);
        if (near && !maple) { bloom([tip[0]+.05,tip[1]-.05,tip[2]+.29],[out[0],-out[1],-.7],.09,18); bead(...tip,.02,8); }
      }
    }
    crown(clumps,[.99,.85,.52],maple ? 32 : 31,near);
  }
  // Wisteria: chains of pea flowers that taper to pale buds.
  function raceme(x,y,z,length) {
    const rows=12, bow=.10*sin(x*3+y*5);
    for (let k=0;k<rows;k++) {
      const t=k/rows, r=.080*(1-t*.80), v=z-length*t, u=x+bow*t*t, m=t>.80 ? 18 : 17;
      for (let j=0;j<3;j++) {
        const a=k*golden+j*tau/3, c=cos(a), s=sin(a), o=[u+r*c,y+r*s,v-.03], w=r*.52;
        const l=[u+r*.62*c-w*s,y+r*.62*s+w*c,v+.012], q=[u+r*.62*c+w*s,y+r*.62*s-w*c,v+.012], base=[u,y,v-.03];
        tri(base,l,o,m); tri(base,o,q,k%4 || m===18 ? m : 20);
      }
    }
  }
  // A leaf blade: a folded strip from its base along a heading, rising then drooping. cut narrows
  // every other step, which splits the edge as wind splits a banana leaf.
  function blade([x,y,z], a, length, width, rise, droop, m, cut = 0, steps = 6) {
    const c = cos(a), s = sin(a);
    const at = (t,w) => [x+c*length*t-s*w, y+s*length*t+c*w, z+length*(rise*t-droop*t*t)-abs(w)*.32];
    const half = i => i<=0 || i>=steps ? 0 : width*sin(PI*(i/steps)**.8)*(cut && i%2 ? 1-cut : 1);
    for (let i=0;i<steps;i++) for (const e of sides) {
      const p = i/steps, q = (i+1)/steps;
      tri(at(p,0),at(q,0),at(q,e*half(i+1)),m);
      if (i) tri(at(p,0),at(q,e*half(i+1)),at(p,e*half(i)),m);
    }
  }
  // Petals in cupped rings around a gold heart.
  function lotus(x,y,z,r,m,rings=[[8,1,.35],[7,.74,.75],[5,.44,1]]) {
    rings.forEach(([n,reach,lift],k) => {
      for (let j=0;j<n;j++) {
        const a = tau*(j+k*.5)/n, w = tau/n*.62;
        const at = (t,u,h) => [x+r*t*cos(a+u),y+r*t*sin(a+u),z+r*h];
        const tip = at(reach,0,lift*1.05), left = at(reach*.68,-w,lift*.5), right = at(reach*.68,w,lift*.5), base = at(.1,0,.02), fold = at(reach*.62,0,lift*.36);
        for (const [p,q] of [[left,tip],[tip,right],[right,base],[base,left]]) tri(fold,p,q,k===2 && m===13 ? 18 : m);
      }
    });
    bud(x,y,z+r*.24,r*.17,5,.8);
  }
  // A floating pad with its notch, clear of the water at -.08 or the two would flicker; a giant one turns up a red rim.
  function pad(x,y,r,m,rim=0) {
    const n = r>.3 ? 22 : 11, turn = random()*tau, z = -.076+random()*.008;
    const at = (j,k,h=0) => { const a = turn+(rim ? j/n : .035+.93*j/n)*tau; return [x+r*k*cos(a),y+r*k*sin(a),z+h]; };
    for (let j=0;j<n;j++) {
      tri([x,y,z+.004],at(j,1),at(j+1,1),m);
      // Pale ribs run out from the stalk and fork toward the edge.
      if (rim) { tri([x,y,z+.008],at(j-.05,.62,.004),at(j+.05,.62,.004),15); for (const e of sides) tri(at(j,.60,.004),at(j+e*.24-.045,1,.004),at(j+e*.24+.045,1,.004),15); }
      if (rim) { quad(at(j,1),at(j+1,1),at(j+1,1.05,rim),at(j,1.05,rim),15); quad(at(j,1.06),at(j+1,1.06),at(j+1,1.065,rim),at(j,1.065,rim),13); }
    }
  }
  function frond(x,y,z,a,length,drop,w,m,n=10) {
    const leaf=(t,s)=>[x+cos(a)*length*t-sin(a)*s,y+sin(a)*length*t+cos(a)*s,z+1.1*sin(t*2.9)*length*.6-t*drop-abs(s)];
    for(let k=0;k<n;k++) {
      const t=k/n;
      for(const s of sides) tri(leaf(t,0),leaf(t+1.2/n,0),leaf(t+2/n,s*w*sin(PI*(t+.06))),m);
    }
  }
  function palm(x,y,h) {
    limb([0,.12,.35,.6,.85,1].map(t=>[x+.3*t*t,y,h*t]),[.19,.135,.115,.105,.10,.13],12,8);
    for(let j=0;j<13;j++) frond(x+.3,y,h,j*2.4,1.1+random()*1.25,(j%4)*.33,.43,j%3?14:15);
  }
  function treeFern(x,y,h) {
    limb([[x,y,-.05],[x+.05,y,h*.4],[x-.03,y+.06,h]],[.17,.12,.14],12,7);
    for (let j=0;j<16;j++) frond(x-.03,y+.06,h-.05,j*2.4,1.25+random()*.55,.35+(j%3)*.32,.3,j%4 ? 21 : 15,14);
    // Young fronds uncurl from the crown.
    for (let j=0;j<3;j++) curve(12,t=>{ const a=t*5.2, r=.17*(1-t*.72), b=j*2.1; const u=.14+r*sin(a), v=.42+r*(1-cos(a))+t*.05; return [x+cos(b)*u,y+sin(b)*u,h+v*(t<.02?.1:1)]; },.016,15);
  }
  function traveller(x,y,h,face) {
    limb([[x,y,-.05],[x,y,h*.5],[x,y,h]],[.2,.15,.13],12,8);
    for (let j=-6;j<=6;j++) {
      const a = j*.215, u = sin(a), v = cos(a), c = cos(face), s = sin(face);
      const at = t => [x+c*u*t,y+s*u*t,h+v*t-.1*t*t];
      limb([at(0),at(.55),at(1.1)],[.045,.03,.024],15,4);
      // Paddle blades stand in the plane of the fan, torn along their veins.
      const n=8, w=i=>.3*sin(PI*min(1,(i+.6)/(n+.6)))*(i%2 ? .72 : 1), p=(i,e)=>{ const t=1.05+1.45*i/n; const q=at(t); return [q[0]+c*v*e*w(i),q[1]+s*v*e*w(i),q[2]-u*e*w(i)]; };
      for (let i=0;i<n;i++) for (const e of sides) {
        const mid=at(1.05+1.45*i/n), next=at(1.05+1.45*(i+1)/n);
        tri(mid,next,i<n-1 ? p(i+1,e) : next,j%3 ? 14 : 15); tri(mid,i<n-1 ? p(i+1,e) : next,p(i,e),j%3 ? 14 : 15);
      }
    }
  }
  function strelitzia(x,y,size=1) {
    for (let j=0;j<8;j++) {
      const a=j*2.4, h=(.5+random()*.45)*size, r=.2*size, foot=[x+.05*cos(a),y+.05*sin(a),-.02], top=[x+r*cos(a),y+r*sin(a),h];
      rod(foot,top,.014,14);
      blade(top,a,.5*size,.12*size,1.15,.72,j%3 ? 21 : 14);
    }
    for (let j=0;j<4;j++) {
      const a=j*1.7+.6, h=(1.02+random()*.28)*size, q=[x+.24*cos(a),y+.24*sin(a),h];
      limb([[x,y,0],[x+.09*cos(a),y+.09*sin(a),h*.6],q],[.017,.014,.018],14,5);
      const c=cos(a), s=sin(a), along=(t,u,w=0)=>[q[0]+c*t*size-s*w,q[1]+s*t*size+c*w,q[2]+u*size];
      // A beak, held level, from which the crest opens.
      tri(along(-.03,.02),along(.31,.045),along(.06,-.03,.03),19); tri(along(-.03,.02),along(.06,-.03,-.03),along(.31,.045),19);
      for (let k=0;k<5;k++) {
        const t=.02+k*.034, lean=-.1+k*.075, w=k%2 ? .018 : -.018;
        tri(along(t,.02,w),along(t+lean+.035,.17,w+.02),along(t+lean,.29-.02*k,w),27); tri(along(t,.02,w),along(t+lean,.29-.02*k,w),along(t+lean-.035,.17,w-.02),27);
      }
      tri(along(.09,.03),along(.34,.13,.014),along(.17,.03,-.012),20); tri(along(.09,.03),along(.17,.03,.012),along(.34,.13,-.014),20);
    }
  }
  function monstera(x,y,size=1) {
    for (let j=0;j<12;j++) {
      const a=j*2.4, h=(.45+.5*random()+(j%3)*.22)*size, r=(.16+.3*random())*size, top=[x+r*cos(a),y+r*sin(a),h];
      limb([[x,y,-.03],[x+r*.4*cos(a),y+r*.4*sin(a),h*.7],top],[.02,.016,.012],14,4);
      blade(top,a,.72*size,.31*size,.32,.8,j%3 ? 21 : 14,.48,10);
    }
  }
  function heliconia(x,y,size=1) {
    for (let j=0;j<7;j++) { const a=j*2.4; const top=[x+.16*cos(a),y+.16*sin(a),(.7+random()*.5)*size]; rod([x,y,0],top,.016,14); blade(top,a,.85*size,.16*size,.95,.85,j%2 ? 14 : 21,.18,7); }
    for (let j=0;j<4;j++) {
      const a=j*1.57+.4, reach=.42*size, h=1.55*size;
      const at=t=>[x+cos(a)*reach*(1-(1-t)**2),y+sin(a)*reach*(1-(1-t)**2),h*(1-(1-min(1,t*1.5))**2)-max(0,t-.55)*1.75*size];
      curve(12,at,.012,19);
      for (let k=0;k<9;k++) {
        const q=at(.56+k*.05), e=k%2 ? 1 : -1, w=(.15-.009*k)*size;
        const out=[q[0]-sin(a)*e*w,q[1]+cos(a)*e*w,q[2]+.05*size];
        tri(q,out,[q[0]+cos(a)*.02,q[1]+sin(a)*.02,q[2]-.062*size],19); tri(q,[q[0]-cos(a)*.02,q[1]-sin(a)*.02,q[2]-.062*size],out,19);
        bead(...out,.014*size,5);
      }
    }
  }
  // An arching spray of moth orchids from a hanging moss basket.
  function orchid(x,y,z,m) {
    rod([x,y,z],[x,y,z+.7],.006,2);
    bud(x,y,z-.02,.15,23,.7);
    for (let j=0;j<6;j++) blade([x,y,z+.03],j*1.05,.34,.055,.35,1.1,21,0,4);
    for (let j=0;j<3;j++) {
      const a=j*2.1+x, at=t=>[x+cos(a)*.5*t,y+sin(a)*.5*t,z+.05+.62*t-.72*t*t];
      curve(7,at,.006,14);
      for (let k=0;k<5;k++) {
        const q=at(.42+k*.145), r=.066, f=a+(k%2 ? .5 : -.5), c=cos(f), s=sin(f);
        const p=(u,v,w=0)=>[q[0]-s*u*r+c*w*r,q[1]+c*u*r+s*w*r,q[2]+v*r];
        // Two broad petals, three sepals and a deep lip.
        for (const e of sides) { tri(p(0,0),p(e*1.15,-.15),p(e*.95,.75),m); }
        tri(p(-.33,.1),p(.33,.1),p(0,1.1),m); for (const e of sides) tri(p(0,0),p(e*.2,-.95),p(e*.75,-.7),m);
        tri(p(-.2,-.1,.3),p(.2,-.1,.3),p(0,-.5,.5),m===17 ? 5 : 8);
      }
    }
  }
  function lantern(x,y,z=0,size=1) {
    // A low stone snow-viewing lantern: splayed legs, a lit chamber and a broad cap.
    for (let j=0;j<4;j++) { const a=PI/4+j*PI/2; limb([[x+.2*size*cos(a),y+.2*size*sin(a),z-.04],[x+.17*size*cos(a),y+.17*size*sin(a),z+.13*size],[x+.09*size*cos(a),y+.09*size*sin(a),z+.24*size]],[.045*size,.05*size,.05*size],29,5); }
    box(x,y,z+.27*size,.36*size,.36*size,.06*size,29);
    box(x,y,z+.39*size,.2*size,.2*size,.2*size,26);
    for (const u of sides) for (const v of sides) box(x+u*.115*size,y+v*.115*size,z+.39*size,.04*size,.04*size,.2*size,29);
    const n=10, ring=(k,h)=>j=>[x+k*size*cos(j*tau/n),y+k*size*sin(j*tau/n),z+h*size];
    const rings=[ring(.40,.475),ring(.42,.52),ring(.26,.59),ring(.09,.66),ring(.001,.67)];
    for (let i=0;i<rings.length-1;i++) for (let j=0;j<n;j++) quad(rings[i](j),rings[i](j+1),rings[i+1](j+1),rings[i+1](j),29);
    bud(x,y,z+.71*size,.055*size,29);
  }
  // A limb through its points in a smooth curve.
  function smooth(points, radii, m, around, steps=3) {
    const n=points.length-1, at=(list,i)=>list[max(0,min(n,i))], out=[], thick=[];
    const mix=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
    for (let i=0;i<=n*steps;i++) {
      const k=min(n-1,i/steps|0), t=i/steps-k;
      out.push([0,1,2].map(c=>mix(at(points,k-1)[c],points[k][c],points[k+1][c],at(points,k+2)[c],t)));
      thick.push(max(.001,mix(at(radii,k-1),radii[k],radii[k+1],at(radii,k+2),t)));
    }
    limb(out,thick,m,around);
  }
  function crane(x,y,a,feeding) {
    const z=-.1, c=cos(a), s=sin(a), p=(u,v,w=0)=>[x+c*u-s*w,y+s*u+c*w,z+v];
    for (const w of [.05,-.06]) { const lift=!feeding && w<0; limb(lift ? [p(.02,.62,w),p(.17,.43,w),p(.02,.33,w)] : [p(.02,.62,w),p(-.02,.32,w),p(.02,-.12,w)],[.016,.011,.009],2,4); }
    smooth([p(-.42,.60),p(-.26,.68),p(-.05,.73),p(.12,.76),p(.24,.83)],[.02,.105,.145,.115,.045],28,12);
    // Folded wings lie along its sides, each a row of long feathers.
    for (const e of sides) for (let j=0;j<5;j++) smooth([p(.10-j*.035,.80-j*.028,e*(.085+j*.011)),p(-.14-j*.03,.76-j*.034,e*(.118+j*.007)),p(-.36-j*.012,.64-j*.022,e*(.05+j*.006))],[.012,.030,.004],28,5,2);
    // Black secondaries fall over the tail as a bustle.
    for (let j=-2;j<=2;j++) smooth([p(-.12,.77,j*.045),p(-.34,.70,j*.06),p(-.46,.55,j*.05)],[.026,.032,.004],2,6);
    const neck=feeding ? [[.24,.83],[.40,.80],[.50,.60],[.55,.32],[.60,.14]] : [[.24,.83],[.35,.95],[.33,1.12],[.31,1.27],[.36,1.38]];
    smooth(neck.map(([u,v])=>p(u,v)),[.05,.034,.027,.024,.026],2,8);
    const [hu,hv]=neck[4], d=feeding ? [.45,-.9] : [1,-.08];
    limb([p(hu-.045,hv+.01),p(hu,hv+.012),p(hu+.045*d[0],hv+.045*d[1])],[.012,.034,.016],28,9);
    limb([p(hu+.03*d[0],hv+.03*d[1]),p(hu+.19*d[0],hv+.19*d[1])],[.012,.002],22,4);
    bud(...p(hu-.004,hv+.031),.021,19,.6);
  }
  return { blade, bloom, flower, lotus, pad, dahlia, bamboo, cherry, raceme, palm, treeFern, traveller, strelitzia, monstera, heliconia, orchid, lantern, crane };
}
