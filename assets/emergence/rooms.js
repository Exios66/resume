// Procedural gallery interiors. Z is up, with one unit per metre.
// Each surface is a non-indexed triangle list in the Blender mesh's input format.
const { cos, sin, PI } = Math;
const tau = PI*2;

export const spaces = [
  ["Twin orbits", "Follow the two lobes of the Lorenz attractor."],
  ["Flight deck", "Explore the route globe from the runway."],
  ["Axon grove", "Walk beneath branching fibers and a burst trace."],
  ["Tide hall", "Cross the pier between two model wave fields."],
  ["Spiral pavilion", "Look through the rising helix at the Rössler attractor."],
  ["The lattice", "Trace the ant’s highway through a tiled canyon."],
  ["Grand aquarium", "Whale sharks, rays and shoals in a digital reef."],
  ["Glass garden", "Follow the path through bamboo and flowering trees."]
];

export function interior(id, portrait) {
  let seed = 59;
  const random = () => (seed = (seed*16807)%2147483647)/2147483647;
  const data = [];
  const point = ([x,y,z],m) => data.push(x*1000,y*1000,z*1000,m);
  function tri(a,b,c,m) { point(a,m); point(b,m); point(c,m); }
  function quad(a,b,c,d,m) { tri(a,b,c,m); tri(a,c,d,m); }
  function box(x,y,z,w,d,h,m) {
    const corners = [-1,1].flatMap(c => [-1,1].flatMap(b =>
      [-1,1].map(a => [x+a*w/2,y+b*d/2,z+c*h/2])));
    for (const [a,b,c,f] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,4,5,1],[2,6,7,3]]) {
      quad(corners[a],corners[b],corners[c],corners[f],m);
    }
  }
  function rod(a,b,r,m) {
    const [x,y,z] = b.map((v,i) => v-a[i]);
    const t = Math.atan2(y,x), h = Math.atan2(z,Math.hypot(x,y));
    const ring = (p,i) => {
      const u = r*cos(i*PI/2), v = r*sin(i*PI/2);
      return [p[0]-sin(t)*u-cos(t)*sin(h)*v,p[1]+cos(t)*u-sin(t)*sin(h)*v,p[2]+cos(h)*v];
    };
    for (let j=0;j<4;j++) quad(ring(a,j),ring(b,j),ring(b,j+1),ring(a,j+1),m);
  }
  function curve(n,fn,r,m) {
    let a=fn(0);
    for (let i=1;i<=n;i++) {
      const b=fn(i/n);
      rod(a,b,r,m);
      a=b;
    }
  }
  function foliage(x,y,z,rx,ry,rz,m) {
    const edge = (a,h) => [x+rx*cos(a)*cos(h),y+ry*sin(a)*cos(h),z+rz*sin(h)];
    for (let i=0;i<7;i++) for (let j=-2;j<2;j++) {
      const a=i*tau/7, b=(i+1)*tau/7, h=j*PI/4;
      quad(edge(a,h),edge(b,h),edge(b,h+PI/4),edge(a,h+PI/4),m);
    }
  }
  const sides = [-1,1];
  // The horizon is outside the walkable deck. Each wing has its own envelope.
  box(0,0,4,38,38,24,6);
  const pathWidth = [7.5,9,6.8,3.6,7,5,13,4.2][id];
  box(0,id===6?-3.5:0,-.18,pathWidth,id===6?7:14,.35,[2,2,3,12,1,2,2,1][id]);
  for (const s of sides) box(s*(pathWidth/2-.1),0,.006,.044,14,.012,id===1?4:0);

  if ([0,2,4].includes(id)) {
    // Trace a section of each actual trajectory in three dimensions.
    const series = portrait([1,null,0,null,2][id])[0];
    const n = Math.min(1700,series.length-1);
    curve(n,t => {
      const [x,y,z] = series[Math.round((.36+t*.64)*(series.length-1))];
      return [x*3.8,2.85+z*2.4,2.27+y*3.2];
    },.019,id===2?5:4);
  }

  if (id===0) {
    for (const s of sides) {
      for (let i=0;i<4;i++) curve(80,t => {
        const a=t*tau, r=2.52+i*.14;
        return [s*(2.68+cos(a)*r),3.3+s*sin(a)*.85-i*.2,2.96+sin(a)*r];
      },i===1?.105:.032,[0,2,5,0][i]);
      for (let j=0;j<10;j++) {
        const y=-6+j*1.15;
        box(s*3.94,y,1.05,.38,.36,2.1,2);
        box(s*3.94,y,2.15,.43,.43,.085,5);
        rod([s*3.94,y,2.2],[s*5.5,y,5.6],.08,0);
      }
    }
    for(let i=0;i<48;i++) {
      const a=i*tau/48;
      rod([5.5*cos(a),5.5*sin(a),5.5],[2*cos(a),2*sin(a),7.8],.055,0);
    }
  } else if (id===1) {
    // Cantilevered control tower, navigation lights and a graticule globe.
    for(let i=-6;i<7;i++) {
      box(0,i,.015,.09,.59,.016,1);
      for(const s of sides) {
        box(s*3.8,i,.05,.12,.12,.1,i%2?4:5);
        box(s*4.6,i,2.5,.13,.18,5,2);
        rod([s*4.6,i,3.55],[s*5.9,i,5.4],.09,1);
      }
    }
    for (let j=-5;j<=5;j++) {
      const h=j*PI/12;
      curve(64,t=>[1.68*cos(h)*cos(t*tau),3+1.68*cos(h)*sin(t*tau),2.42+1.68*sin(h)],.018,4);
      curve(48,t=>[1.68*cos(h)*sin(t*tau),3+1.68*sin(h)*sin(t*tau),2.42+1.68*cos(t*tau)],.014,0);
    }
    for(let i=0;i<3;i++) curve(64,t=>[2.43*cos(t*tau),3+2.3*sin(t*tau),2.42+sin(t*tau+i)*1.18],.026,5);
    for(let i=0;i<9;i++) {
      box(i*.35-1.4,5.9,.52,.22,1,.98,2);
      box(i*.35-1.4,5.9,1.05,.21,.9,.07,4);
    }
  } else if (id===2) {
    function branch(p,a,n) {
      const q=[p[0]+sin(a)*n*.30,p[1]+random()-.5,p[2]+cos(a)*n*.42];
      rod(p,q,.034*n, n===1?8:3);
      if(n>1) for(const sign of sides) branch(q,a+sign*(.25+random()*.7),n-1);
      else foliage(...q,.048,.048,.048,5);
    }
    for(const s of sides) for(let i=0;i<6;i++) {
      branch([s*3.6,-5+i*2,0],-s*.23,5);
      for(let j=0;j<12;j++) box(s*3.17,i*2-5+j/6,.25,.09,.04,.25+random()*.72,8);
    }
  } else if (id===3) {
    const wave=(x,y)=>[x,y,.1+.54*sin(2*x+.7*y)+.24*cos(3*y+x)+.38*sin(x-y)];
    for (const s of sides) {
      for(let j=0;j<49;j++) {
        const x=s*(1.84+j*.26);
        curve(55,t=>wave(x,t*24-9),.022,j%4?3:4);
        for(let i=-16;i<29;i++) {
          const y=i*.5;
          quad(wave(x,y),wave(x+s*.26,y),wave(x+s*.26,y+.5),wave(x,y+.5),11);
        }
      }
      for(let j=-6;j<=6;j++) {
        box(s*1.74,j,.23,.12,.12,1.16,12);
        box(s*1.74,j,.85,.15,.15,.1,5);
      }
      for(let i=0;i<4;i++) curve(40,t=>[s*(2.1+4.6*t),4+i*.75,1.4+4*sin(t*PI)-t],.12,1);
    }
    for(let i=-26;i<=26;i++) box(0,i*.25,.008,3.55,.018,.01,2);
    box(0,5,1.07,2,.6,.34,2);
    rod([0,5,1.1],[0,5,3.28],.046,0);
    tri([.04,5,1.38],[.04,5,3.23],[1.18,5,1.38],1);
    tri([-.05,5,1.38],[-.05,5,2.94],[-.87,5,1.38],5);
  } else if (id===4) {
    for (let i=0;i<154;i++) {
      const a=i*.088, z=i*.049;
      const x=4.44*cos(a),y=4.44*sin(a);
      box(x,y,z,.81,.81,.16,i%7?1:0);
      if(i%3===0) rod([x,y,z],[x,y,z+.65],.024,0);
    }
    curve(220,t=>[4.44*cos(13.46*t),4.44*sin(13.46*t),.65+7.5*t],.048,5);
    for(let i=0;i<20;i++) {
      const a=i*tau/20;
      rod([5*cos(a),5*sin(a),0],[5*cos(a),5*sin(a),7.8],.14,12);
    }
  } else if (id===5) {
    // The automaton writes its own illuminated mosaic.
    const cells = new Set();
    let x=0,y=0,d=0;
    for(let i=0;i<11000;i++) {
      const key=x+","+y, wasBlack=cells.delete(key);
      if(!wasBlack) cells.add(key);
      d=(d+(wasBlack?3:1))%4;
      x+=[1,0,-1,0][d]; y+=[0,1,0,-1][d];
    }
    for(const cell of cells) {
      const [a,b]=cell.split(",").map(Number);
      box(a*.105,4.8,2.7+b*.105,.094,.14,.094,4);
    }
    for(const s of sides) for(let i=0;i<24;i++) for(let j=0;j<5;j++) {
      const height=.3+j*.94+random()*1.25;
      box(s*(2.85+j*.62),i*.6-7,height/2,.59,.59,height,(j+i)%2?3:2);
      box(s*(2.85+j*.62),i*.6-7,height,.54,.54,.024,random()<.25?5:0);
    }
    for(let i=-6;i<=6;i++) for(let j=-15;j<15;j++)
      box(i*.38,j*.38,.01,.364,.364,.02,(i+j)%2?2:1);
  } else if (id===6) {
    // One broad acrylic viewing wall with a low sill, a reef shelf and open water.
    box(0,15,3,34,.1,18,9);
    box(0,7,-1.28,34,16,.12,9);
    box(0,7,7.2,34,16,.1,9);
    for (const s of sides) box(s*14,7,3,.1,16,18,9);
    for (const s of sides) {
      box(s*7,0,2,.73,.65,10,2);
      for(let j=0;j<4;j++) box(s*(6.52+j*.11),0,2,.04,.7,9,0);
    }
    box(0,0,.13,15,.65,.26,2);
    box(0,-.28,.29,14,.08,.044,4);
    box(0,0,6.75,15,.9,.82,2);
    // Dark observation lobby behind the viewing rail.
    box(0,-6.45,3,14,.3,7,2);
    for(let j=-10;j<=10;j++) box(j*.62,-6.19,2.9,.04,.12,6,j%4===0?4:3);
    for(const s of sides) {
      box(s*6.54,-3,3,.3,6,7,2);
      for(let j=1;j<6;j++) box(s*6.35,-j,2.8,.13,.06,5.6,3);
    }
    function coral(x,y,z,h,a,level,m) {
      const p=[x+h*sin(a),y+random()*.12,z+h*cos(a)];
      rod([x,y,z],p,.012*level,m);
      if(level>1) for(const sign of sides)
        coral(...p,h*(.57+.24*random()),a+sign*(.2+random()*.52),level-1,m);
      else box(...p,.034,.035,.04,5);
    }
    for(let i=0;i<60;i++) {
      const x=random()*21-10.5,y=1.25+random()*6;
      const h=.24+random()*.27;
      coral(x,y,-.54+Math.abs(x)*.09,h,0,4,[13,8,0,14][i%4]);
      if (Math.abs(x)>3) for(let k=0;k<4;k++) {
        const ox=x+random()*.35, ht=.8+random()*2.25;
        curve(9,t=>[ox+.14*sin(5*t+k),y,-.8+ht*t],.045,14);
      }
    }
    for(let i=0;i<150;i++) {
      const x=random()*27-13.5, y=2+random()*11;
      const z=-1.33+Math.abs(x)*.115+random()*.56;
      foliage(x,y,z,.35+random(),.65,.4+random()*.55,i%3?3:2);
      for(let j=0;j<4;j++) {
        rod([x,y,z],[x+random()-.5,y,z+random()*1.2],.042,[13,14,8,0][i%4]);
      }
    }
  } else {
    // A long glasshouse with a planted aisle, bamboo, flowering trees and reflecting pools.
    for(let i=-5;i<7;i+=2) {
      curve(36,t=>[6*cos(t*PI),i,1.4+5.8*sin(t*PI)],.086,3);
      for(const s of sides) box(s*6,i,.65,.2,.2,1.5,3);
    }
    for(let i=1;i<16;i++) box(6*cos(i*PI/16),0,1.4+5.8*sin(i*PI/16),.05,14,.05,0);
    for(const s of sides) {
      box(s*4,0,-.14,4,14,.19,11);
      for(let i=0;i<28;i++) {
        const x=s*(3.8+random()*1.86),y=random()*13-6,h=2+random()*3;
        rod([x,y,0],[x,y,h],.07,14);
        for(let j=0;j<8;j++) {
          const z=h*(j+1)/9;
          box(x,y,z,.16,.16,.035,0);
          const a=random()*tau;
          tri([x,y,z],[x+sin(a)*.5,y+cos(a)*.5,z+.24],[x+.05,y,z+.14],14);
        }
      }
      for(let i=0;i<5;i++) {
        const x=s*2.84,y=i*2.8-5;
        rod([x,y,0],[x+s*.22,y,2.42],.19,12);
        for(let j=0;j<10;j++) {
          const p=[x+random()*2-1,y+random()*2-1,2.7+random()*1.3];
          rod([x+s*.22,y,2.1],p,.069,12);
          foliage(...p,.82,.74,.48,i%2?14:13);
        }
        for(let j=0;j<20;j++) {
          const a=random()*tau;
          tri([x,y,0],[x+cos(a)*.82,y+sin(a)*.82,.5+random()*.6],[x+.2,y,.25],14);
        }
        box(s*2.01,y,.48,.29,.29,.96,2);
        box(s*2.01,y,1.09,.23,.23,.27,5);
        box(s*2.01,y,1.27,.38,.38,.1,3);
      }
    }
    for(let j=0;j<12;j++) box(0,j-5,.012,4.1,.028,.012,0);
    for(let i=0;i<700;i++) {
      const sign = i%2?1:-1;
      const x=sign*(2.14+random()*1.37),y=random()*12-5.8;
      const z=.09+random()*.35;
      const a=random()*tau;
      tri([x,y,0],[x+.18*cos(a),y+.19*sin(a),z],[x+.12,y,.12],14);
      if(i%4===0) {
        rod([x,y,0],[x,y,z],.016,14);
        for(let j=0;j<5;j++) {
          const t=j*tau/5;
          tri([x,y,z],[x+.08*cos(t),y+.08*sin(t),z+.073],[x+.074*cos(t+.95),y+.074*sin(t+.95),z+.05],i%8?13:5);
        }
      }
    }
  }
  return new Float32Array(data);
}
