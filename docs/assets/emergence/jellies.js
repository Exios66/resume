import{compile as P,waterLight as E}from"./render-passes.js?v=dea9326b6b";import{tankShape as L}from"./aquarium.js?v=0eebe71f5e";import{builder as g}from"./mesh.js?v=a93bda2098";const{sin:l,cos:i,PI:u,sqrt:V}=Math,z=u*2;function x(e,a,o,t,c,r,s){const n=([m,f])=>({c:[0,0,f],u:[m,0,0],v:[0,m,0]}),h=m=>(f,v)=>{const p=1-c*Math.max(0,m[v][0]/.5-.75)*4*(.5+.5*i(t*f));return[i(f)*p,l(f)*p]};e.loft(a.map(n),r,s[0],h(a)),e.loft(o.map(n),r,s[1],h(o))}function b(e,a,o,t,c,r,s,n){const[h,m]=[i(a),l(a)],f=[];for(let v=0;v<=n;v++){const p=v/n,d=o*(1-.45*p)+.03*l(p*9+a*3),w=c*V(Math.max(.02,1-p))*(1+r*l(v*2.3+a)),y=a+r*1.4*l(v*1.7+a*2);f.push({c:[d*h,d*m,.05-t*p],u:[-l(y)*w,i(y)*w,0],v:[h*.006,m*.006,0]})}e.loft(f,6,s)}export function moonJelly(){const e=g(),a=o=>Array.from({length:o+1},(t,c)=>{const r=.04+(u/2-.04)*c/o;return[.5*l(r),.235*i(r)]});x(e,a(11),a(8).map(([o,t])=>[o*.94,t*.62+.005]),8,.05,40,[72,73]);for(let o=0;o<4;o++)b(e,o*u/2+u/4,.1,.5,.06,.7,74,18);for(let o=0;o<72;o++){const t=o*z/72,c=[];for(let r=0;r<=3;r++){const s=r/3,n=.0045*(1-.6*s);c.push({c:[.492*i(t),.492*l(t),.012-(.13+.05*l(o*2.4))*s],u:[-l(t)*n,i(t)*n,0],v:[i(t)*n,l(t)*n,0]})}e.loft(c,3,75)}return e.mesh()}export function seaNettle(){const e=g(),a=o=>Array.from({length:o+1},(t,c)=>{const r=.04+(u/2-.04)*c/o;return[.42*l(r)**.9,.36*i(r)]});x(e,a(12),a(8).map(([o,t])=>[o*.93,t*.7+.005]),16,.07,48,[76,77]);for(let o=0;o<4;o++)b(e,o*u/2+.3,.09,1.7,.1,.8,78,44),b(e,o*u/2+.9,.05,1.25,.07,1,78,34);for(let o=0;o<24;o++){const t=o*z/24+.1,c=[];for(let r=0;r<=18;r++){const s=r/18,n=.0075*(1-.75*s);c.push({c:[.4*i(t),.4*l(t),.012-(1.75+.5*l(o*2.4))*s],u:[-l(t)*n,i(t)*n,0],v:[i(t)*n,l(t)*n,0]})}e.loft(c,3,79)}return e.mesh()}const k=`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
layout(location=4) in float who;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform int chosen;
uniform float lift;
out vec3 world, local, turn;
flat out int material, picked;
// The bell snaps shut and opens slowly.
float squeeze(float beat) { float s=.5+.5*sin(beat+.55*sin(beat)); return s*s; }
void main() {
  local=point.xyz;
  material=int(point.w);
  picked=int(who)==chosen ? 1 : 0;
  vec3 p=local, n=surface;
  float beat=motion.y, out1=min(1.2,length(p.xy)/.5), down=max(0.,-p.z);
  // The squeeze starts at the crown, reaches the rim later and runs on down whatever hangs from it.
  float grip=squeeze(beat-1.1*out1-2.4*down)*exp(-down*.9);
  p.xy*=1.-.30*grip*out1*out1;
  if (p.z>=0.) p.z+=.07*grip*(1.-out1*.6)-.05*grip*out1;
  else p.z-=.05*grip;
  // Trailing parts sway in a slow current, wider toward their ends.
  vec2 drift=vec2(sin(beat*.31+down*2.1+motion.x),cos(beat*.27+down*1.7+motion.x*1.7));
  p.xy+=.16*down*drift*min(1.,down*1.4)+.03*down*vec2(sin(down*9.-beat+local.x*20.),cos(down*8.-beat*.9+local.y*20.));
  p.z+=.06*(squeeze(beat-.6)-.4);
  float cb=cos(motion.w), sb=sin(motion.w), cp=cos(motion.z), sp=sin(motion.z), cy=cos(motion.x), sy=sin(motion.x);
  #define ATTITUDE(v) v=vec3(v.x,v.y*cb-v.z*sb,v.y*sb+v.z*cb); v=vec3(v.x*cp-v.z*sp,v.y,v.x*sp+v.z*cp); v=vec3(v.x*cy-v.y*sy,v.x*sy+v.y*cy,v.z);
  ATTITUDE(p)
  ATTITUDE(n)
  world=pose.xyz+pose.w*p;
  turn=n;
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,q=`#version 300 es
precision highp float;
in vec3 world, local, turn;
flat in int material, picked;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${E}
${L}
void main() {
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), n=normalize(turn);
  float graze=1.-min(1.,abs(dot(n,V))), r=length(local.xy), a=atan(local.y,local.x);
  // Lit from the column's floor, and faintly from its hood.
  vec3 light=mix(vec3(.50,.86,1.25),vec3(.62,.62,1.15),smoothstep(.6,4.2,world.z))*(1.25-.35*smoothstep(.5,3.4,world.z));
  vec3 rgb=vec3(0.);
  float cover=0., glint=pow(max(0.,dot(reflect(-V,n),normalize(vec3(.2,-.3,.93)))),46.);
  // A film a few hundred nanometres thick: its colour runs through the spectrum as the bell turns away.
  float film=1.9*sqrt(max(0.,1.-.56*(1.-(1.-graze)*(1.-graze))))+.45*noise(local.xy*9.);
  vec3 sheen=.5+.5*cos(6.2832*(film*vec3(1.,1.22,1.48)+vec3(.02,.12,.30)));
  if (material==72 || material==76) {
    bool moon=material==72;
    vec3 tint=moon ? vec3(.50,.74,1.) : vec3(1.,.52,.14);
    float spokes=moon ? 16. : 32., line=abs(fract(a*spokes/6.28318)-.5)*2.;
    // Canals branch as they near the rim.
    float fork=abs(fract(a*spokes/3.14159+.25*sin(r*30.))-.5)*2.;
    float canal=moon ? smoothstep(.86,.98,line)*smoothstep(.08,.26,r)*.30+smoothstep(.86,.98,fork)*smoothstep(.27,.40,r)*.26 : smoothstep(.45,.9,line)*smoothstep(.03,.34,r)*.55;
    float rim=smoothstep(moon ? .455 : .375,moon ? .5 : .42,r);
    // Stinging cells: pale grains scattered over the crown.
    vec2 q=vec2(a*r*36.,local.z*36.+r*20.);
    float grain=step(.80,hash(floor(q)))*(1.-smoothstep(.15,.42,length(fract(q)-.5)));
    float body=(moon ? .10 : .30)+.85*pow(graze,2.);
    rgb=tint*(body+canal+rim*.70)+sheen*pow(graze,1.5)*(moon ? .55 : .30)+tint*grain*.30;
    cover=(moon ? .05 : .30)+.26*pow(graze,2.)+.20*rim;
    rgb+=vec3(1.)*glint*.9;
  } else if (material==73) {
    // Four horseshoes, the jelly's gonads, show through the bell.
    vec2 q=abs(local.xy);
    q=vec2(q.x+q.y,q.y-q.x)*.70711;
    vec2 d=q-vec2(.165,0.);
    float ring=abs(length(d)-.075), shoe=(1.-smoothstep(.012,.032,ring))*smoothstep(-.075,-.035,d.x);
    float frill=.65+.35*sin(atan(d.y,d.x)*22.);
    rgb=vec3(1.,.50,.92)*shoe*frill*1.25+vec3(.30,.55,1.)*(.07+.10*graze);
    cover=shoe*.5+.02;
  } else if (material==77) { rgb=vec3(1.,.40,.08)*(.16+.45*graze); cover=.10; }
  else if (material==74 || material==78) {
    // Lace: folds catch the light at their edges, and the web between them is nearly clear.
    float fold=noise(vec2(local.z*34.,a*5.)), web=noise(vec2(local.z*90.+fold*4.,a*14.)), hem=pow(graze,1.4);
    float lace=smoothstep(.30,.72,fold*.6+web*.5);
    rgb=(material==74 ? vec3(.62,.76,1.) : mix(vec3(1.,.86,.74),vec3(1.,.62,.44),smoothstep(-.9,.0,local.z)))*(.08+.36*lace+.52*hem);
    if (material==78) rgb*=.52;
    cover=(material==74 ? .10 : .20)+.28*lace;
  } else {
    float bead1=.65+.35*sin(local.z*120.);
    rgb=(material==75 ? vec3(.60,.80,1.)*.62 : vec3(1.,.30,.16)*.95)*bead1; cover=material==75 ? .12 : .34;
  }
  rgb*=light*(1.15+.7*caustic(world.xy*2.+world.z,clockTime));
  if (picked==1) rgb=rgb*1.35+vec3(.95,.75,.30)*pow(graze,2.)*.8;
  float clear=exp(-wet(viewer,world)*.075);
  color=vec4(rgb*clear,cover*clear);
}`;export const jellySources=[k,q];export function jellyPass(e,a){const o=P(e,k,q),[t,c,r,s,n,h]=["eye","scale","chosen","clockTime","lift","stature"].map(m=>e.getUniformLocation(o,m));return e.useProgram(a.program),(m,f,v,p,d)=>{e.useProgram(o),e.uniform4f(t,...f.slice(0,4)),e.uniform1f(h,f[4]),e.uniform2f(c,...v),e.uniform1f(s,m),e.uniform1f(n,p);for(const{vao:w,count:y,type:T,n:A,picked:I}of d)e.uniform1i(r,I),e.bindVertexArray(w),e.drawElementsInstanced(e.TRIANGLES,y,T,0,A);e.bindVertexArray(null),e.useProgram(a.program)}}
