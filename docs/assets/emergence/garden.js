// The glass garden: its plan, its planting and the koi pond at the north end. The plan below is the
// single source for where a visitor can stand (walk.js), what the chart draws and where the koi swim.
const { cos, sin, PI, abs, min, max, hypot } = Math;
const tau = PI*2;

export const gardenCrossings = [-4.5,1.5,7.5];
export const gardenBounds = { half: 7, centre: 1.75, outer: 5.03, south: -5.86, north: 22.6, crossing: .94 };
// Walkable rectangles: centre x, centre y, width, depth. The third crossing stops at the pond's shore
// walk, a bridge with a viewing deck crosses the water, and a terrace closes the loop to the north.
const areas = (() => {
  const { half, centre, outer, south, north, crossing } = gardenBounds;
  const from = (x,low,high,width) => [x,(low+high)/2,width,high-low];
  const [first,second,third] = gardenCrossings;
  return [
    from(0,south,9.25,centre*2),
    ...[-1,1].map(side => from(side*(outer+half)/2,south,north,half-outer)),
    ...[first,second].map(y => from(0,y-crossing,y+crossing,half*2)),
    from(0,third-crossing,8.18,half*2),
    from(0,9.2,20.3,1.8),
    from(0,12.75,16.05,4.1),
    from(0,20.25,north,half*2)
  ];
})();
export function gardenChart() { return areas; }
export function gardenPath(x,y) {
  return areas.some(([u,v,w,d]) => abs(x-u)<w/2 && abs(y-v)<d/2);
}

// The pond is a soft rectangle; field is 0 at its middle and 1 at the shore. pond.js
// writes both into the shaders, so light and shadow land on the same floor.
export const pond = { y: 14.4, a: 4.62, b: 5.05, level: -.1, depth: .95 };
export const pondField = (x,y) => abs(x/pond.a)**2.6+abs((y-pond.y)/pond.b)**2.6;
export function pondBed(x,y) {
  const t = max(0,min(1,(1.02-pondField(x,y))/.8));
  return pond.level+.03-pond.depth*t*t*(3-2*t);
}
// The shore at angle a, pushed out by k.
function shore(a, k = 1) {
  const c = cos(a), s = sin(a);
  const r = (abs(c)/pond.a)**2.6+(abs(s)/pond.b)**2.6;
  return [k*c*r**(-1/2.6), pond.y+k*s*r**(-1/2.6)];
}

// Out on the bridge the view tips down toward the water, by k from 0 to 1.
export function overWater(x,y) {
  const ease = t => { t = max(0,min(1,t)); return t*t*(3-2*t); };
  return ease((y-9.4)/2)*ease((20-y)/2)*ease((2.9-abs(x))/.6);
}

// Things that hold still and still deserve a name: x, y, z, reach in metres, name, Latin name, note.
export const residents = [
  [-3.35,-1.5,3.6,1.5,"Yoshino cherry","Prunus × yedoensis","It flowers before its leaves open, all at once, for about a week."],
  [3.35,4.5,3.3,1.3,"Palm court","Arecaceae","A palm grows from a single bud at its crown."],
  [-3.05,12.2,.1,.8,"Giant water lily","Victoria amazonica","Ribs under the pad spread the load, so a grown one can hold a child."],
  [2.9,17.2,.3,.6,"Sacred lotus","Nelumbo nucifera","Water beads and rolls off its leaves, taking the dust with it."],
  [4.42,10.2,1.1,.8,"Bird of paradise","Strelitzia reginae","A visiting bird’s weight opens the blue petals onto its feet, dusting them with pollen."],
  [-8.2,13.2,2.4,1.5,"Traveller’s palm","Ravenala madagascariensis","Not a palm at all: its fan of leaves is kin to the bird of paradise."],
  [8.15,12.1,1,1,"Swiss cheese plant","Monstera deliciosa","Its holes and splits let wind and light through to the leaves below."],
  [-8.25,17.6,2.1,1.2,"Tree fern","Cyathea","Ferns stood this tall long before the first flowers."],
  [8.2,16.4,1.3,1,"Lobster claw","Heliconia rostrata","The bright parts are bracts; the true flowers hide inside them for hummingbirds."],
  [-4.3,18.9,3.4,1.3,"Japanese maple","Acer palmatum","Autumn takes away the green and leaves the red that shades the leaf."],
  [6,15,2.7,2,"Wisteria tunnel","Wisteria floribunda","The vines climb clockwise; those of its Chinese cousin climb the other way."],
  [-3.75,16.9,.9,.7,"Red-crowned crane","Grus japonensis","Pairs dance together for years. The Tancho koi wears its red cap."],
  [3.55,18.5,.8,1,"Rock cascade","","It stirs air into the water, which the koi need."]
];

export function garden({ box, rod, limb, curve, quad, tri, bud, bead, rock, canopy, random }) {
  const sides = [-1,1];
  // --- materials: 12 wood, 13 rose, 14 leaf, 15 pale leaf, 17 violet, 18 cream, 19 vermilion, 20 blue,
  // 21 deep leaf, 22 gravel, 23 moss, 24 falling water, 26 lantern glass, 27 orange, 28 feather, 29 granite,
  // 30 maple (walk.js, palette).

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
  function flower(x,y,z,r,m,heart=true) {
    for(let j=0;j<5;j++) {
      const a=tau*j/5;
      const tip=t=>[x+r*cos(t),y+r*sin(t),z+r*(.4+.4*sin(t))];
      tri([x,y,z],tip(a),tip(a+.95),m);
    }
    if (heart) for(let j=0;j<4;j++) { const p=t=>[x+r*.2*cos(t*PI/2),y+r*.2*sin(t*PI/2),z+r*.12]; tri(p(j),p(j+1),[x,y,z+r*.36],5); }
  }
  // A floating pad with its notch; a giant one turns up a red rim.
  function pad(x,y,r,m,rim=0) {
    const n = r>.3 ? 22 : 11, turn = random()*tau, z = -.088+random()*.008;
    const at = (j,k,h=0) => { const a = turn+(rim ? j/n : .035+.93*j/n)*tau; return [x+r*k*cos(a),y+r*k*sin(a),z+h]; };
    for (let j=0;j<n;j++) {
      tri([x,y,z+.004],at(j,1),at(j+1,1),rim ? (j%2 ? 15 : 14) : m);
      if (rim) { quad(at(j,1),at(j+1,1),at(j+1,1.05,rim),at(j,1.05,rim),15); quad(at(j,1.06),at(j+1,1.06),at(j+1,1.065,rim),at(j,1.065,rim),13); }
    }
  }
  function cherry(x,y,h,lean,m=13,sprays=8) {
    const clumps=[];
    const fork=[x+lean,y+.14,h*.58];
    limb([[x,y,-.05],[x+lean*.12,y+.01,h*.09],[x+lean*.42,y+.09,h*.3],fork,[fork[0]-lean*.2,fork[1],fork[2]+.24]],[.36,.23,.18,.17,.09],12,8);
    for(let j=0;j<9;j++) {
      const a=j*2.4, reach=.8+random()*1.12;
      const q=[fork[0]+reach*cos(a),y+reach*sin(a),h+.56*cos(j*1.7)];
      const elbow=[x+lean+.7*cos(a),y+.6*sin(a),q[2]-.47];
      limb([[fork[0],fork[1],fork[2]-.12],[fork[0]+(elbow[0]-fork[0])*.5,fork[1]+(elbow[1]-fork[1])*.5,fork[2]+(elbow[2]-fork[2])*.36],elbow,q],[.115,.088,.066,.03],12);
      clumps.push(q);
      // Drooping sprays with pale tips and deeper rose petals in shade.
      for(let k=0;k<sprays;k++) {
        const b=a+2.4*k, dx=.8*cos(b), dy=.72*sin(b);
        const tip=[q[0]+dx,q[1]+dy,q[2]-.2-random()*.77];
        rod(q,tip,.014,12);
        flower(...tip,.12,m!==13 ? m : k%3 ? 13 : 18,false);
        if (m===13) flower(tip[0]-.13,tip[1],tip[2]+.16,.1,8,false);
      }
    }
    canopy(clumps,.99,.85,.52,m);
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
  // Wisteria racemes: tapering chains of paired florets.
  function raceme(x,y,z,length) {
    for (let k=0;k<9;k++) {
      const t=k/9, r=.085*(1-t*.8), a=k*2.4+x*7, v=z-length*t, m=t>.62 ? 18 : 17;
      for (const e of [0,2.1,4.2]) tri([x,y,v],[x+r*cos(a+e),y+r*sin(a+e),v-.02],[x+r*.7*cos(a+e+.9),y+r*.7*sin(a+e+.9),v-length/9*1.05],m);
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
  function crane(x,y,a,feeding) {
    const z=-.1, c=cos(a), s=sin(a), p=(u,v,w=0)=>[x+c*u-s*w,y+s*u+c*w,z+v];
    for (const w of [.05,-.06]) { const lift=!feeding && w<0; limb(lift ? [p(.02,.62,w),p(.17,.43,w),p(.02,.33,w)] : [p(.02,.62,w),p(-.02,.32,w),p(.02,-.12,w)],[.016,.011,.009],2,4); }
    limb([p(-.42,.60),p(-.26,.68),p(-.05,.73),p(.12,.76),p(.24,.83)],[.02,.105,.145,.115,.045],28,9);
    // Black secondaries fall over the tail as a bustle.
    for (let j=-2;j<=2;j++) limb([p(-.12,.77,j*.045),p(-.34,.70,j*.06),p(-.46,.55,j*.05)],[.03,.035,.006],2,4);
    const neck=feeding ? [[.24,.83],[.40,.80],[.50,.60],[.55,.32],[.60,.14]] : [[.24,.83],[.35,.95],[.33,1.12],[.31,1.27],[.36,1.38]];
    limb(neck.map(([u,v])=>p(u,v)),[.05,.034,.027,.024,.026],2,6);
    const [hu,hv]=neck[4], d=feeding ? [.45,-.9] : [1,-.08];
    limb([p(hu-.045,hv+.01),p(hu,hv+.012),p(hu+.045*d[0],hv+.045*d[1])],[.012,.034,.016],28,6);
    limb([p(hu+.03*d[0],hv+.03*d[1]),p(hu+.19*d[0],hv+.19*d[1])],[.012,.002],22,4);
    bud(...p(hu-.004,hv+.031),.021,19,.6);
  }

  // --- The three old walks, their pools and their planting ---
  box(0,0,-.24,19,18,.32,11);
  for (const x of [-6,6]) box(x,8.4,-.12,2.6,29.8,.23,12);
  for (const y of gardenCrossings) {
    for (const s of sides) box(s*4.7,y,-.11,5.2,2.5,.22,12);
    for(let i=9;i<=28;i++) for(const s of sides) box(s*i*.25,y,.008,.015,2.48,.008,0);
  }
  box(0,8.08,-.11,4.2,2.2,.22,1);
  for(let i=-6;i<=24;i+=2) {
    curve(42,t=>[9.6*cos(t*PI),i,1.4+7.4*sin(t*PI)],.08,3);
    for(const s of sides) box(s*9.6,i,.65,.22,.22,1.5,3);
  }
  for(let i=1;i<20;i++) box(9.6*cos(i*PI/20),9,1.4+7.4*sin(i*PI/20),.05,30,.05,0);
  for (const s of sides) {
    for (let i=0;i<32;i++) {
      const x=s*(7.65+random()*1.7),y=random()*15-6,h=2+random()*3.7;
      rod([x,y,0],[x,y,h],.06,14);
      for(let k=1;k<=8;k++) {
        const z=h*k/8,a=random()*tau;
        box(x,y,z,.15,.15,.035,0);
        tri([x,y,z],[x+cos(a)*.65,y+sin(a)*.65,z+.21],[x+.06,y,z+.2],15);
      }
    }
    for (const y of [-1.5,4.5]) {
      const x=3.35*s;
      box(x,y,.025,1.32,1.36,.26,2);
      if (y<0 || s<0) cherry(x,y,3.63+random()*.5,-s*.42);
      else palm(x,y,3.05);
      for (let j=0;j<30;j++) {
        const a=j*2.4, u=x+cos(a)*(1.02+.12*sin(j)),v=y+sin(a)*(1.3+.2*sin(j*1.7));
        pad(u,v,.12+random()*.11,j%2?14:15);
        if(j%5===0) lotus(u,v,-.07,.15,j%10?18:13);
      }
      if (y>0) pad(x-s*1.12,y-1.2,.42,14,.05);
      for(const t of sides) {
        const v=y+t*1.34;
        box(s*2.11,v,.39,.25,.25,.9,2);
        box(s*2.11,v,.96,.26,.26,.28,26);
        box(s*2.11,v,1.15,.44,.44,.09,3);
        for(let j=0;j<10;j++) {
          const u=s*(2.51+j*.18),z=.28+random()*.68;
          rod([u,v,0],[u,v,z],.018,14);
          if (j%4===2) lotus(u,v,z,.13,17,[[7,1,.5],[5,.6,.9]]);
          else flower(u,v,z,.135,j%3?8:5);
        }
      }
    }
    palm(s*8.15,-1,3.1);
    cherry(s*7.99,6,3.9,-s*.4,13,4);
    strelitzia(s*7.6,-4.9,1.25);
    heliconia(s*7.55,2.6,1.05);
    monstera(s*7.62,-2.9,.95);
    for (const y of [-3,0,3,6]) orchid(s*4.5,y,2.7,y%2 ? 18 : 17);
    for(let i=0;i<200;i++) {
      const x=s*(.22+random()*1.45),y=random()*14-5;
      tri([x,y,.004],[x+.06,y,.006],[x,y+.087,.004],i%3?13:8);
    }
  }

  // --- The koi pond ---
  const n=60, rings=[1.045,.98,.9,.78,.62,.42,.2,0];
  const floorAt=(i,j)=>{ const [x,y]=shore(j*tau/n,rings[i]); return [x,y,pondBed(x,y)]; };
  for (let i=0;i<rings.length-1;i++) for (let j=0;j<n;j++) quad(floorAt(i,j),floorAt(i,j+1),floorAt(i+1,j+1),floorAt(i+1,j),22);
  // Moss runs from the shore to the paths.
  const edge=a=>{ const [x,y]=shore(a), k=min(5.1/abs(x||1e-6),(y>pond.y ? 5.85 : 5.25)/abs(y-pond.y||1e-6)); return [x*k,pond.y+(y-pond.y)*k,-.02]; };
  for (let j=0;j<n;j++) {
    const a=j*tau/n, b=(j+1)*tau/n, p=shore(a,1.03), q=shore(b,1.03);
    quad([...p,-.055],[...q,-.055],edge(b),edge(a),23);
  }
  // Stones along the water, broken where the bridge lands.
  for (let j=0;j<74;j++) {
    const a=j*tau/74+.03*sin(j*3), [x,y]=shore(a,1.02+.02*sin(j*5));
    if (abs(x)<1.35) continue;
    const r=.17+.17*random();
    rock(x,y,-.1,r*1.25,r,r*(.55+.5*random()),29);
  }
  // Pebbles on the bed.
  for (let j=0;j<150;j++) { const a=random()*tau, k=.94*random()**.5, [x,y]=shore(a,k), r=.03+.06*random(); bud(x,y,pondBed(x,y)+r*.2,r,j%3 ? 22 : j%2 ? 1 : 2,.55); }
  // The bridge: planks on two beams, a deck at its middle, low rails with lit posts.
  const deck=(x,y,w,d)=>{ for (let v=y-d/2+.1;v<y+d/2;v+=.2) box(x,v,-.035,w,.186,.07,12); };
  deck(0,10.95,2.1,3.7); deck(0,14.4,4.5,3.5); deck(0,18.15,2.1,4.1);
  for (const s of sides) {
    for (const [y,d] of [[10.95,3.7],[18.15,4.1]]) { box(s*.86,y,-.13,.12,d,.13,12); rail(s*1.02,y-d/2+.1,s*1.02,y+d/2-.05); }
    box(s*2.05,14.4,-.13,.12,3.4,.13,12);
    rail(s*2.2,12.7,s*2.2,16.1); rail(s*1.02,12.7,s*2.2,12.7); rail(s*1.02,16.1,s*2.2,16.1);
    for (const y of [12.7,16.1]) { rod([s*2.05,y,-1],[s*2.05,y,-.1],.07,12); box(s*2.2,y,.33,.13,.13,.72,12); box(s*2.2,y,.8,.17,.17,.2,26); box(s*2.2,y,.93,.26,.26,.05,3); }
    for (const y of [10.4,18.6]) rod([s*.86,y,-1],[s*.86,y,-.1],.07,12);
  }
  function rail(x0,y0,x1,y1) {
    const length=hypot(x1-x0,y1-y0), count=max(1,Math.round(length/.85));
    for (const z of [.26,.5]) box((x0+x1)/2,(y0+y1)/2,z,abs(x1-x0)+.05,abs(y1-y0)+.05,z>.4 ? .055 : .03,19);
    for (let i=0;i<=count;i++) box(x0+(x1-x0)*i/count,y0+(y1-y0)*i/count,.24,.055,.055,.55,19);
  }
  // Floating leaves and lotus, clear of the bridge so the koi stay in view beside it.
  for (const [x,y,r] of pads) { pad(x,y,r,14,.065); }
  lotus(-3.0,11.5,-.05,.2,18); lotus(-2.95,13.0,-.05,.17,13);
  for (let j=0;j<52;j++) {
    const side=j%2 ? 1 : -1, y=pond.y+(random()*2-1)*4.3, x=side*(2.7+random()*1.6);
    if (pondField(x,y)>.86 || abs(y-14.4)<1 || pads.some(([u,v,r])=>hypot(x-u,y-v)<r+.24)) continue;
    pad(x,y,.11+random()*.12,j%3 ? 14 : 15);
  }
  // A stand of lotus lifts its leaves and flowers above the water.
  for (let j=0;j<17;j++) {
    const a=j*2.4, r=.16*j**.5, x=3.0+r*cos(a), y=17.25+r*sin(a)*.9, h=.16+random()*.42;
    rod([x,y,-.6],[x,y,h],.012,14);
    if (j%3===1) lotus(x,y,h,.17,j%2 ? 13 : 18);
    else { const k=9, w=.19+random()*.08; for (let i=0;i<k;i++) { const e=t=>[x+w*cos(t),y+w*sin(t),h+.06+.02*sin(t*3)]; tri([x,y,h],e(i*tau/k),e((i+1)*tau/k),i%2 ? 14 : 15); } }
  }
  // Reeds and iris in the shallows.
  for (let j=0;j<46;j++) {
    const a=[.42,2.62,3.75,5.6][j%4]+(random()-.5)*.42, [x,y]=shore(a,.96+random()*.05), h=.4+random()*.6, b=random()*tau;
    tri([x-.012,y,-.15],[x+.012,y,-.15],[x+.13*cos(b),y+.13*sin(b),h],j%3 ? 14 : 21);
    if (j%6===0) { rod([x,y,-.1],[x,y,h*.9],.008,14); lotus(x,y,h*.9,.075,j%12 ? 17 : 20,[[3,1,.2],[3,.7,1.3]]); }
  }
  // The cascade: ledges of stone with water falling from one to the next.
  for (const [x,y,z,rx,ry,rz] of [[3.95,19.15,.2,.85,.6,.62],[4.45,18.4,.1,.5,.62,.5],[3.1,19.45,0,.62,.42,.42],[4.35,19.3,.72,.62,.5,.5],[3.75,19.45,1.0,.42,.36,.42],[4.75,19.1,1.05,.42,.45,.5],[3.35,18.75,-.22,.4,.3,.22],[4.02,18.3,-.24,.34,.3,.2]]) rock(x,y,z,rx,ry,rz,29);
  function fall(x,y,top,foot,w,lean) {
    const c=.74, s=.67, steps=7;
    const at=(t,e)=>[x-s*lean*t**.6+c*e*w*(1+.12*t),y-c*lean*t**.6-s*e*w*(1+.12*t),top-(top-foot)*t*t];
    for (let i=0;i<steps;i++) quad(at(i/steps,-1),at(i/steps,1),at((i+1)/steps,1),at((i+1)/steps,-1),24);
  }
  fall(4.12,19.0,1.22,.62,.17,.28); fall(3.93,18.72,.66,-.09,.25,.36);
  // Shore planting, stone lanterns and the crane pair.
  strelitzia(4.42,10.2); strelitzia(-4.5,9.75,.85); monstera(-4.55,11.1,.62); heliconia(4.62,11.5,.72);
  cherry(-4.45,18.9,3.75,.45,30);
  lantern(-4.45,17.55,-.04,1.15); lantern(4.35,12.9,-.04,1); lantern(-2.35,9.45,-.04,1); lantern(2.35,9.45,-.04,1);
  crane(-3.75,16.9,-.7,false); crane(-3.3,17.75,.35,true);

  // --- Wisteria tunnels over the side walks ---
  for (const s of sides) {
    const x=s*6.02;
    for (let i=0;i<7;i++) {
      const y=10+i*1.65;
      curve(14,t=>[x+1.12*cos(t*PI),y,2.15+.75*sin(t*PI)],.035,12);
      for (const e of sides) limb([[x+e*1.12,y,-.05],[x+e*1.16,y+.05,1.1],[x+e*1.12,y,2.2]],[.05,.036,.04],12,5);
    }
    for (let i=1;i<10;i++) { const a=i*PI/10; rod([x+1.12*cos(a),9.8,2.17+.75*sin(a)],[x+1.12*cos(a),20.1,2.17+.75*sin(a)],.013,12); }
    for (let i=0;i<120;i++) {
      const a=.12+random()*(PI-.24), y=9.9+random()*10.1, v=2.15+.75*sin(a);
      raceme(x+1.1*cos(a),y,v,.32+random()*.5*(.45+.55*abs(cos(a))));
      if (i%2) blade([x+1.12*cos(a),y,v+.02],random()*tau,.3,.09,.2,.5,i%4===1 ? 14 : 15,0,3);
    }
    // Exotics outside the tunnel, in a mossy bed.
    box(s*8.45,16,-.16,2.6,14.2,.26,23);
    traveller(s*8.35,s<0 ? 13.2 : 19.6,1.5,s<0 ? 1.4 : -1.35);
    treeFern(s*8.25,s<0 ? 17.6 : 14.2,2.1); treeFern(s*8.7,s<0 ? 10.6 : 21.6,1.55);
    monstera(s*8.15,s<0 ? 15.4 : 12.1,1.1); monstera(s*8,s<0 ? 20.2 : 17.8,.9);
    heliconia(s*8.2,s<0 ? 11.8 : 16.4,1.15); heliconia(s*8.1,s<0 ? 19 : 10.4,.95);
    strelitzia(s*7.75,s<0 ? 16.5 : 18.7,1.15); strelitzia(s*7.7,s<0 ? 21.6 : 13.2,1);
    for (let i=0;i<26;i++) { const u=s*(7.5+random()*1.9), v=9.6+random()*12.8, m=[17,18,27,8][i%4]; rod([u,v,-.02],[u,v,.14+random()*.2],.007,14); flower(u,v,.2+random()*.14,.075,m); }
  }

  // --- The terrace and the tea pavilion ---
  box(0,21.5,-.11,14.4,2.7,.22,1);
  box(0,26.2,-.2,19,6.8,.32,23);
  const px=1.95, y0=20.7, y1=24.1, cy=(y0+y1)/2;
  box(0,23.6,-.05,4.8,1.6,.12,12);
  for (const u of sides) for (const v of [y0,y1]) { limb([[u*px,v,-.02],[u*px,v,1.4],[u*px,v,2.72]],[.1,.085,.085],19,8); box(u*px,v,.05,.34,.34,.14,1); box(u*px,v,2.66,.3,.3,.1,0); }
  for (const v of [y0,y1]) { box(0,v,2.6,px*2+.7,.12,.16,12); box(0,v,2.36,px*2,.07,.07,0); }
  for (const u of sides) { box(u*px,cy,2.6,.12,y1-y0+.7,.16,12); }
  // A hipped roof whose eaves lift toward the corners.
  const eave=(u,v)=>.34*max(abs(u),abs(v))**3*min(abs(u),abs(v))**4;
  const roof=(u,v,drop=0)=>{ const k=max(abs(u),abs(v)); return [u*(px+1.0),cy+v*(1.7+1.0),2.72+1.55*(1-k)**1.45+eave(u,v)-drop]; };
  const cells=14;
  for (let i=0;i<cells;i++) for (let j=0;j<cells;j++) {
    const f=k=>-1+2*k/cells;
    quad(roof(f(i),f(j)),roof(f(i+1),f(j)),roof(f(i+1),f(j+1)),roof(f(i),f(j+1)),3);
    if (max(abs(f(i+.5)),abs(f(j+.5)))>.55) quad(roof(f(i),f(j),.07),roof(f(i+1),f(j),.07),roof(f(i+1),f(j+1),.07),roof(f(i),f(j+1),.07),12);
  }
  for (const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]]) { curve(12,t=>{ const p=roof(u*(1-t),v*(1-t)); return [p[0],p[1],p[2]+.03]; },.045,0); }
  for (let k=0;k<4;k++) curve(14,t=>{ const e=-1+2*t, p=k<2 ? roof(e,k ? 1 : -1) : roof(k===2 ? 1 : -1,e); return [p[0],p[1],p[2]-.02]; },.035,0);
  bud(0,cy,4.38,.13,0,1.5);
  for (const [u,v] of [[0,cy],[-1.25,y0+.1],[1.25,y0+.1]]) { rod([u,v,2.0],[u,v,2.6],.008,2); bud(u,v,1.88,.15,26,1.05); box(u,v,2.04,.12,.12,.025,2); box(u,v,1.71,.12,.12,.025,2); }
  // A low table set for tea.
  box(0,23.55,.34,1.25,.7,.05,12); for (const u of sides) for (const v of sides) box(u*.52,23.55+v*.26,.17,.05,.05,.32,12);
  bud(-.2,23.55,.45,.1,19,.8); limb([[-.12,23.55,.45],[-.03,23.55,.47],[.0,23.55,.53]],[.02,.014,.01],19,5); curve(8,t=>[-.2+.08*cos(t*PI),23.55,.5+.1*sin(t*PI)],.008,2);
  for (const [u,v] of [[.2,23.4],[.34,23.66],[.12,23.74]]) { limb([[u,v,.365],[u,v,.4],[u,v,.425]],[.018,.034,.038],18,8); }
  for (const u of sides) { box(u*.95,23.5,.04,.5,.5,.07,19); }
  cherry(0,27.1,3.9,.2,13,3); cherry(-5.2,25.6,3.5,.4,30,3); cherry(5.1,25.7,3.7,-.35,13,3);
  traveller(-3,27.6,1.7,.2); traveller(3.2,27.8,1.9,-.25); treeFern(-7.6,24.6,2.3); treeFern(7.5,24.4,1.9);
  for (const s of sides) { lantern(s*3.35,23.1,-.02,1.35); monstera(s*4.6,24,.9); strelitzia(s*2.95,24.9,1); palm(s*8.3,26,3.4); }

  // Petals in the air. Each carries its own phase and falls 4.5 m from here, then starts again.
  for (let i=0;i<460;i++) {
    const x=random()*15-7.5, y=random()*29-6, z=4.5+random()*.15, a=random()*tau, r=.034+random()*.026;
    const at=(b,k)=>[x+r*k*cos(a+b),y+r*k*sin(a+b),z+r*.5*sin(b*2+a)];
    const m=(i%4?13:8)+(i+1)/462;
    tri(at(0,1.3),at(1.9,1),at(3.6,1.1),m);
    tri(at(0,1.3),at(3.6,1.1),at(4.9,.8),m);
  }
}
// The giant pads: x, y and radius. Fish pass beneath them, so food is never thrown there.
export const pads = [[-3.05,12.2,.62],[-3.75,13.15,.5],[-2.35,11.15,.44],[3.45,16.35,.56],[2.75,18.05,.42]];

// The pond's surface is drawn last, over the koi, so it is listed on its own: triangles of x, y.
export function pondSurface() {
  const n=60, rings=[1.03,.85,.6,.3,0], out=[];
  const at=(i,j)=>shore(j*tau/n,rings[i]);
  for (let i=0;i<rings.length-1;i++) for (let j=0;j<n;j++) {
    const a=at(i,j), b=at(i,j+1), c=at(i+1,j+1), d=at(i+1,j);
    for (const p of rings[i+1] ? [a,b,c,a,c,d] : [a,b,c]) out.push(p[0]*1000,p[1]*1000,pond.level*1000,25);
  }
  return out;
}
