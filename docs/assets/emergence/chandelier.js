// The chandelier under the aquarium's dome: a ship's wheel in silver, hung on an anchor chain. Its rim is a
// running wave, scallop shells hold its lights, and strands of cut crystal fall from the crown to the rim and
// from the rim into a basket below. The crystal is not see-through: each facet works out what it would bend
// into view, which is mostly the bright sea overhead, so it glitters as the waves move and as a visitor walks.
import { compile, waterLight } from "./render-passes.js?v=516c919b0e";
import { sea } from "./water.js?v=d3fb902d76";
import { dome } from "./aquarium.js?v=87ae608a10";
import { cross, dot, unit, sub, add, mul } from "./mesh.js?v=e566d5f341";
const { cos, sin, PI, hypot } = Math, tau = 2*PI;

// Where it hangs: the middle of the dome, the heights of its crown, rim and lowest drop, and the rim's radius.
export const chandelier = { x:0, y:dome.y, crown:3.33, rim:2.93, foot:2.55, tip:2.40, radius:.62, lights:8 };
const metal = 0, crystal = 1, flame = 2, shell = 3;
const { crown, rim, foot, tip, radius, lights } = chandelier;
const round = (r,a,z) => [r*cos(a),r*sin(a),z];

// Its triangles: seven numbers a corner, which are a place, what it is made of and which way it faces.
export function chandelierMesh() {
  const data = [];
  const put = (p,m,n) => data.push(p[0]+chandelier.x,p[1]+chandelier.y,p[2],m,...n);
  // A flat facet, facing away from the middle of its piece.
  function facet(a,b,c,m,middle) {
    let n = unit(cross(sub(b,a),sub(c,a)));
    if (dot(n,sub(mul(add(add(a,b),c),1/3),middle))<0) n = mul(n,-1);
    for (const p of [a,b,c]) put(p,m,n);
  }
  // A cut stone: points above and below a girdle of so many sides. waist says how far down the girdle sits.
  function stone([x,y,z],r,high,sides=5,waist=.5,turn=0) {
    const top = [x,y,z+high*waist], end = [x,y,z-high*(1-waist)], belt = j => [x+r*cos(turn+j*tau/sides),y+r*sin(turn+j*tau/sides),z];
    for (let j=0;j<sides;j++) for (const point of [top,end]) facet(belt(j),belt(j+1),point,crystal,[x,y,z]);
  }
  // A ring or a rod: a tube round a path, lit as round. closed joins its ends.
  function tube(path,r,around,m,closed=false) {
    const count = path.length, last = closed ? count : count-1;
    const rings = path.map((p,i) => {
      const along = unit(sub(path[closed ? (i+1)%count : Math.min(count-1,i+1)],path[closed ? (i+count-1)%count : Math.max(0,i-1)]));
      const side = unit(cross(along,Math.abs(along[2])>.9 ? [1,0,0] : [0,0,1])), up = cross(side,along), size = typeof r==="function" ? r(i/(count-1)) : r;
      return Array.from({length:around},(_,j) => { const n = add(mul(side,cos(j*tau/around)),mul(up,sin(j*tau/around))); return [add(p,mul(n,size)),n]; });
    });
    for (let i=0;i<last;i++) for (let j=0;j<around;j++) {
      const k = (j+1)%around, a = rings[i], b = rings[(i+1)%count];
      for (const [p,n] of [a[j],a[k],b[k],a[j],b[k],b[j]]) put(p,m,n);
    }
  }
  // A turned piece: rings of radius and height about an upright axis.
  function turned([x,y],profile,around,m) {
    const slope = profile.map((_,i) => { const [r0,z0] = profile[Math.max(0,i-1)], [r1,z1] = profile[Math.min(profile.length-1,i+1)], l = hypot(r1-r0,z1-z0)||1; return [(z1-z0)/l,(r0-r1)/l]; });
    const at = (i,j) => { const a = j*tau/around, [r,z] = profile[i], [out,up] = slope[i]; return [[x+r*cos(a),y+r*sin(a),z],[out*cos(a),out*sin(a),up]]; };
    for (let i=0;i<profile.length-1;i++) for (let j=0;j<around;j++) for (const [p,n] of [at(i,j),at(i,j+1),at(i+1,j+1),at(i,j),at(i+1,j+1),at(i+1,j)]) put(p,m,n);
  }
  // Beads along a path, each a little stone with a gap to the next.
  function strand(path,count,size) {
    for (let i=0;i<count;i++) { const t = (i+.5)/count, r = size(t); stone(path(t),r,r*2.5,5,.5,i*1.3); }
  }
  // The anchor chain: links turned a quarter from one to the next.
  for (let i=0;i<4;i++) {
    const z = dome.crown-.075-i*.036, turn = i*PI/2;
    tube(Array.from({length:12},(_,j) => { const a = j*tau/12, w = .013*cos(a); return [w*cos(turn),w*sin(turn),z+.025*sin(a)]; }),.005,5,metal,true);
  }
  // The crown, the hub that runs down from it, and the ring that ends the basket.
  turned([0,0],[[0,crown+.055],[.03,crown+.04],[.045,crown+.01],[.13,crown],[.145,crown-.018],[.13,crown-.036],[.03,crown-.05],[.018,crown-.10]],20,metal);
  tube([[0,0,crown-.05],[0,0,rim+.05]],.014,8,metal);
  turned([0,0],[[.014,rim+.09],[.05,rim+.055],[.075,rim],[.05,rim-.055],[0,rim-.075]],16,metal);
  tube(Array.from({length:24},(_,j) => round(.105,j*tau/24,foot)),.011,6,metal,true);
  // The wheel's rim: two hoops, and a crest of waves that runs round on top of them.
  const hoop = (r,z,size,count=64) => tube(Array.from({length:count},(_,j) => round(r,j*tau/count,z)),size,6,metal,true);
  hoop(radius,rim+.026,.013); hoop(radius,rim-.026,.013);
  const crests = 16;
  for (let k=0;k<crests;k++) {
    // Each wave climbs, curls over and breaks toward the next.
    const curl = Array.from({length:15},(_,i) => {
      const t = i/14, turn = t<.5 ? 0 : (t-.5)*2, wide = tau/crests;
      const [a,z] = t<.5 ? [wide*(t*1.36),.052*(1-cos(t*tau))/2] : [wide*(.68+.17*sin(turn*4.4)*(1-.5*turn)),.026+.026*cos(turn*4.4)*(1-.45*turn)];
      return round(radius,k*wide+a,rim+.036+z);
    });
    tube(curl,t => .009-.004*t,5,metal);
  }
  for (let k=0;k<lights;k++) {
    const a = (k+.5)*tau/lights, c = cos(a), s = sin(a), out = (r,z) => [r*c,r*s,z];
    // A spoke, and the turned handle it ends in outside the rim.
    tube([out(.05,rim),out(radius,rim)],.011,6,metal);
    const grip = [.012,.020,.012,.014,.021,.024,.021,.013,.018,.010,.002];
    tube(grip.map((_,i) => out(radius+.012+.15*i/(grip.length-1),rim)),t => grip[Math.round(t*(grip.length-1))],8,metal);
    // On the rim above it a scallop shell stands open to the room, its ribs spread like a hand, and in it a pearl of light.
    const at = radius+.045, foot1 = rim+.055, ribs = 10, edge = (j,k1) => {
      const b = (j/ribs-.5)*2.5, wave = 1+.05*(j%2), l = .092*k1*wave*(1-.10*Math.abs(j/ribs-.5));
      const cup = .042*(1-k1*k1)-.012, up = foot1+l*cos(b), side = l*sin(b);
      return [(at-cup)*c-side*s,(at-cup)*s+side*c,up];
    };
    for (let j=0;j<ribs;j++) for (const [k0,k1] of [[.12,.55],[.55,1]]) {
      const p = edge(j,k0), q = edge(j+1,k0), u = edge(j+1,k1), v = edge(j,k1), inside = add(p,[c,s,0]);
      facet(p,q,u,shell,inside); facet(p,u,v,shell,inside);
    }
    tube([out(radius,rim+.03),out(at,foot1+.01)],.010,6,metal);
    const pearl = Array.from({length:7},(_,i) => [.026*sin(PI*i/6),foot1+.052-.030*cos(PI*i/6)]);
    turned([(at+.012)*c,(at+.012)*s],pearl,10,flame);
    // Swags of beads hang between the handles, and a long drop from the end of each.
    const b = a+tau/lights, r1 = radius+.155;
    strand(t => { const e = a+(b-a)*t, r = r1*cos(PI/lights)/cos((t-.5)*tau/lights); return round(r,e,rim-.022-.15*(1-(2*t-1)**2)); },15,() => .0145);
    stone(out(r1,rim-.105),.017,.13,6,.22); stone(out(r1,rim-.034),.012,.026);
  }
  // Prisms round the rim, long and short by turns.
  for (let k=0;k<32;k++) {
    const p = round(radius,(k+.25)*tau/32,0), long = k%2 ? .085 : .125;
    stone([p[0],p[1],rim-.060],.010,.024); stone([p[0],p[1],rim-.078-long*.22],.0145,long,6,.22,k);
  }
  // Strands sweep from the crown to the rim like a tent, and from the rim into the basket.
  for (let k=0;k<24;k++) {
    const a = (k+.5)*tau/24;
    strand(t => round(.135+(radius-.135)*t**1.55,a,crown-.03-(crown-.03-rim-.04)*(1-(1-t)**1.7)),18,t => .0125+.006*t);
    strand(t => round(radius-.02-(radius-.125)*(1-cos(t*PI/2)),a+tau/48,rim-.05-(rim-.05-foot)*sin(t*PI/2)),16,t => .0205-.007*t);
  }
  // The last drops: a ring of small ones, and a pendant like a drop about to fall.
  for (let k=0;k<12;k++) { const p = round(.105,(k+.5)*tau/12,0); stone([p[0],p[1],foot-.036],.0125,.07,5,.3,k); }
  tube([[0,0,rim-.07],[0,0,foot-.02]],.006,6,metal);
  stone([0,0,foot-.075],.046,.15,8,.36); stone([0,0,foot-.018],.018,.034,6);
  return new Float32Array(data);
}

const n = v => v.toFixed(3);
// Its light on whatever stands round it, for the hall's own shader: what it adds at p on a face that looks along n.
export const chandelierLight = `
vec3 fromChandelier(vec3 p, vec3 n) {
  vec3 v=vec3(${n(chandelier.x)},${n(chandelier.y)},${n(rim)})-p;
  float d=dot(v,v);
  if (d>20.) return vec3(0.);
  return vec3(1.,.93,.82)*(.16+.84*max(0.,dot(n,v*inversesqrt(d))))*1.15/(.9+d)*(1.-d/20.);
}`;

const vertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec3 facing;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform float lift;
out vec3 world, turn;
flat out vec3 cut;
flat out int kind;
void main() {
  world=point.xyz; turn=cut=facing; kind=int(point.w);
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world, turn;
flat in vec3 cut;
flat in int kind;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${waterLight}
${sea}
// What stands in a direction from the middle of the dome: the bright sea overhead with its moving net of light,
// blue water all round, and the dark floor.
vec3 round1(vec3 d) {
  vec3 rgb=mix(vec3(.030,.17,.27),vec3(.36,.80,.92),smoothstep(-.05,.85,d.z));
  rgb=mix(rgb,vec3(.018,.040,.075),smoothstep(-.15,-.55,d.z));
  return rgb+vec3(.75,1.,1.)*lightNet(d.xy*.8+world.xy*.13,clockTime,1.)*1.1*smoothstep(.05,.6,d.z);
}
// Its own lights as a facet catches them: ${lights} of them round the rim.
float lights(vec3 d) {
  float a=atan(d.y,d.x)*${n(lights/tau)}, off=abs(fract(a)-.5);
  return exp(-off*off*60.)*exp(-pow((d.z-.12)*3.2,2.));
}
void main() {
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), N=normalize(kind==1 || kind==3 ? cut : turn);
  if (dot(N,V)<0.) N=-N;
  float edge=1.-clamp(dot(N,V),0.,1.), fresnel=.06+.94*pow(edge,5.), glow=0.;
  vec3 R=reflect(-V,N), rgb;
  if (kind==0) {
    // Silver: it has no colour but what it mirrors, and it mirrors its own lights.
    // Crystal hangs all round it, so even a face that looks at the dark floor has light to give back.
    float seen=dot(round1(R),vec3(.30,.45,.25));
    rgb=mix(vec3(seen),round1(R),.45)*.62+vec3(.27,.305,.335)*(.80+.30*N.z)+vec3(1.,.92,.80)*(lights(R)*.55+.12*edge);
  } else if (kind==1) {
    // Cut crystal: a ray bends in at this facet and out at another, whose tilt is guessed from this one's. Blue
    // bends more than red, so an edge splits the light a little.
    vec3 back=normalize(N*.35+vec3(N.y,-N.x,.55*sign(N.z)));
    vec3 into=refract(-V,N,.66), out1=reflect(into,back), split=back*.035;
    vec3 seen=vec3(round1(normalize(into-split)).r,round1(into).g,round1(normalize(into+split)).b);
    float inner=max(lights(out1),lights(into)), fire=pow(max(0.,dot(out1,normalize(vec3(.127,.381,.916)))),14.);
    // Clear glass holds little colour: most of what it bends into view comes out as light.
    seen=mix(vec3(dot(seen,vec3(.30,.45,.25))),seen,.42);
    rgb=seen*.72+vec3(.15,.185,.21)+mix(vec3(1.),round1(R),.5)*fresnel*.8+vec3(1.,.93,.82)*inner*.55+vec3(.95,.99,1.)*fire*1.25;
    glow=.06+.42*min(1.,fire+inner*.3);
  } else if (kind==2) {
    // A pearl of light, a little darker where its glass turns away.
    rgb=mix(vec3(1.,.97,.90),vec3(1.,.80,.56),edge*edge);
    glow=.85;
  } else {
    // Mother-of-pearl, lit through by the light it holds.
    float sheen=dot(R,vec3(.6,.3,.7))*3.+world.z*9.;
    rgb=vec3(.88,.87,.86)*(.66+.28*round1(N).g)+.028*cos(sheen+vec3(0.,2.1,4.2));
    glow=.16;
  }
  color=vec4(pixelate(through(rgb,viewer,world)),glow*exp(-.12*wet(viewer,world)));
}`;

export const chandelierSources = [vertex, fragment];
export function chandelierPass(gl, scene) {
  const program = compile(gl,vertex,fragment), mesh = chandelierMesh(), vao = gl.createVertexArray();
  const [eye,scale,lift,clock,stature] = ["eye","scale","lift","clockTime","stature"].map(name => gl.getUniformLocation(program,name));
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  [[4,0],[3,16]].forEach(([size,from],k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,28,from); });
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  gl.useProgram(scene.program);
  return (time,camera,zoom,raise) => {
    gl.useProgram(program);
    gl.uniform4f(eye,...camera.slice(0,4));
    gl.uniform1f(stature,camera[4]);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(lift,raise);
    gl.uniform1f(clock,time);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,mesh.length/7);
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
}
