import{compile as Q,sunlight as X,frames as M,waterLight as Z}from"./render-passes.js?v=c0db2028b4";import{trees as k,grow as ee,chances as oe}from"./boughs.js?v=8ad7284d8f";import{lights as te,gardenPath as G}from"./garden.js?v=4246e4c713";import{layered as ae}from"./leafage.js?v=2efeec1c1a";import{before as re}from"./afar.js?v=5f85061b6f";const{cos:ne,sin:ie,PI:ce,hypot:S,min:se,max:V,floor:fe,sqrt:g,exp:me}=Math,ue=ce*(3-g(5)),T=(t,s)=>t[0]*s[0]+t[1]*s[1]+t[2]*s[2],U=t=>{const s=S(...t)||1;return t.map(e=>e/s)};export const pictures={cherry:[0,1,2],maple:[3,4,5]},outlines=[[-.33,.3,.97],[-.41,.29,.935],[-.28,.445,.835],[-.32,.31,.92],[-.455,.24,.83],[-.27,.31,1]];const N=U([M.garden[0],M.garden[1],1]);function Y(t,s,e,l){let c=0;for(const{at:a,r:h}of t){const r=s.map((o,f)=>(o-a[f])/h[f]),n=e.map((o,f)=>o/h[f]),m=T(n,n),i=T(r,n),w=i*i-m*(T(r,r)-1);w>0&&(c+=V(0,(-i+g(w))/m-V(0,(-i-g(w))/m)))}return me(-l*c)}export function sprays(){const t=[],s=k.map(e=>ee(e).clouds);return k.forEach((e,l)=>{const c=oe(e.seed+5),a=(m,i)=>m+(i-m)*c(),h=e.kind==="maple",r=s[l],n=s.filter((m,i)=>S(k[i].x-e.x,k[i].y-e.y)<6).flat();r.forEach(({at:m,r:i},w)=>{const o=Math.round((h?30:27)*e.full);for(let f=0;f<o;f++){const y=1-2*(f+.5)/o,p=f*ue+w,E=g(1-y*y),u=[E*ne(p),E*ie(p),y],b=a(.45,.98),_=m.map((v,d)=>v+u[d]*i[d]*b);if(b<.9&&r.some((v,d)=>d!==w&&v.at.reduce((B,L,F)=>B+((_[F]-L)/v.r[F])**2,0)<.3))continue;const A=U(h?[u[0]+a(-.5,.5),u[1]+a(-.5,.5),a(-.18,.3)]:[u[0]+a(-.6,.6),u[1]+a(-.6,.6),u[2]*.7+a(-.2,.7)]),P=h?a(.46,.68):a(.58,.86);let R=h?[a(-.5,.5)+u[0]*.3,a(-.5,.5)+u[1]*.3,y<-.35?-1:1]:[u[0]+a(-.6,.6),u[1]+a(-.6,.6),u[2]+a(-.3,.3)];R=U(R.map((v,d)=>v-A[d]*T(R,A)));const x=_.map((v,d)=>v-A[d]*P*.45),K=pictures[e.kind][fe(c()*3)],I=x.map((v,d)=>v+A[d]*P);if(se(x[2],I[2])<2.05&&(G(x[0],x[1])||G(I[0],I[1])))continue;const C=[0,0,0];let D=0;for(const v of te){const d=v.map((F,O)=>F-_[O]),B=T(d,d),L=.38/(.22+B);D+=L,d.forEach((F,O)=>{C[O]+=L*F/g(B+1e-6)})}t.push({of:e,at:x,up:A,out:R,tall:P,wide:P,piece:K,hue:a(-1,1),sway:.5+.5*x[2]/e.high,moon:Y(n,_,N,1.15),sky:.12+.88*Y(n,_,[0,0,1],.95),lamp:D,toward:U(C)})}})}),t}const $=30,q=31,j=t=>"("+Number(t).toFixed(5)+")",H=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime;
uniform vec2 scale;`,W=`${H}
layout(location=0) in vec4 foot;
layout(location=1) in vec4 rise;
layout(location=2) in vec4 front_;
layout(location=3) in vec4 own;
layout(location=4) in vec4 warm;
uniform float casting;
${X}
out vec3 world;
out vec2 at2;
// The same all over a card, and so worked out once for it.
flat out vec3 facing, side, up, toward, tint, lamps, lit;
flat out float leaf, high_, within;
void main() {
  const vec3 EDGES[${outlines.length}]=vec3[](${outlines.map(t=>"vec3("+t.map(j).join(",")+")").join(",")});
  vec2 q=vec2(gl_VertexID%2,gl_VertexID/2);
  int piece=int(own.x+.5);
  bool maple=piece>2;
  float moon=rise.w, hue=front_.w, sky=own.y;
  vec3 edges=EDGES[piece];
  float v=q.y*edges.z, u=q.x<.5 ? edges.x : edges.y;
  up=rise.xyz; facing=front_.xyz; side=cross(up,facing);
  vec3 p=foot.xyz+up*(v*foot.w)+side*(u*foot.w*own.w);
  // The same slow breeze as the rest of the garden's (render-passes.js), and a quicker one of each spray's own.
  p.xy+=vec2(.016,.01)*min(foot.z,5.)*sin(clockTime*.8+foot.x*.5+foot.y*.35)+own.z*v*vec2(.007,-.008)*sin(clockTime*2.1+foot.z*3.1+foot.x*5.);
  world=p; at2=vec2(.5+u,1.-v); leaf=own.x; toward=warm.xyz;
  tint=(maple ? vec3(1.) : vec3(1.05,.86,1.02))*(1.+hue*(maple ? vec3(.10,.42,.05) : vec3(.02,.09,.05)));
  lamps=vec3(1.,.58,.24)*1.8*warm.w; lit=vec3(1.,.81,.54)*(.06+.94*moon); high_=.30+.70*sky; within=.74+.30*sky;
  if (casting>.5) { gl_Position=vec4(lightSpace(p),1.); return; }
  vec3 d=p-vec3(eye.xy,stature);
  float z=dot(d.xy,eye.zw);
  gl_Position=vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,J=`${H}
in vec3 world;
in vec2 at2;
flat in vec3 facing, side, up, toward, tint, lamps, lit;
flat in float leaf, high_, within;
out vec4 color;
uniform mediump sampler2DArray foliage, shapes;
uniform float many, casting;
${Z}
void main() {
  vec3 at3=vec3(at2,leaf);
  vec4 a=texture(foliage,at3,-.6);
  if (casting>.5) { if (a.a<.45) discard; color=vec4(0.); return; }
  vec3 view=normalize(world-vec3(eye.xy,stature));
  // A card seen on its edge would be a line.
  float toward_=dot(view,facing), cover=a.a*(1.+.10*max(0.,log2(max(1e-4,length(dFdx(at2))*512.))))*smoothstep(.20,.52,abs(toward_));
  float sharp=clamp((cover-.48)/max(fwidth(cover),.08)+.5,0.,1.);
  if (sharp<(many>.5 ? .06 : .5)) discard;
  vec3 tone=a.rgb*tint, shape=texture(shapes,at3).rgb;
  vec2 way=(shape.xy*2.-1.)*.75;
  vec3 n=normalize(facing*(toward_>0. ? -.85 : .85)+side*way.x+up*way.y);
  // Petals and thin leaves pass light on, most where the moon is behind them.
  const vec3 from=vec3(${N.map(j).join(",")});
  float behind=max(0.,dot(view,from)); behind*=.55*behind;
  vec3 air=mix(vec3(.29,.21,.24),vec3(.56,.67,.86),.5+.5*n.z)*high_;
  vec3 rgb=air+lit*(.62*max(0.,dot(n,from))+.24+behind);
  // Light goes on from petal to petal, so a crown glows from within.
  rgb=mix(rgb,vec3(within+behind),.46)+lamps*(.35+.65*max(0.,dot(n,toward)));
  rgb*=tone*(.55+.45*shape.z);
  color=vec4(pixelate(rgb*vec3(1.05,1.,.93)),sharp);
}`;export const orchardSources=[W,J];const z=20;export function orchardMesh(){const t=sprays(),s=new Float32Array(2*z*t.length),e=[1,-1].map((l,c)=>{const a=t.slice().sort((r,n)=>l*(r.of.y-n.of.y)||r.of.x-n.of.x||l*(r.at[1]-n.at[1])),h=c*t.length;return a.forEach(({at:r,up:n,out:m,tall:i,piece:w,hue:o,sway:f,moon:y,sky:p,lamp:E,toward:u},b)=>s.set([...r,i,...n,y,...m,o,w,p,f,b%2?1:-1,...u,E],z*(h+b))),k.slice().sort((r,n)=>l*(r.y-n.y)||r.x-n.x).map(r=>{const n=a.filter(({of:i})=>i===r),m=h+a.indexOf(n[0]);return{x:r.x,y:r.y,from:m,to:m+n.length,r:V(...n.map(({at:i})=>S(i[0]-r.x,i[1]-r.y)))+.7}})});return{data:s,count:t.length,rows:e}}async function le(t){const s=await fetch(new URL(t,import.meta.url),{signal:AbortSignal.timeout(2e4)});if(!s.ok)throw Error("The garden's blossom did not load");return createImageBitmap(await s.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"})}export async function orchard(){const t=async(e,l)=>ae(l,await le(e)),s=await Promise.all([t("firmament/blossom.webp?v=7fd32c5640",$),t("firmament/blossom-relief.webp?v=88d744dec1",q)]);return e=>{for(const o of s)o(e);const l=Q(e,W,J),c=Object.fromEntries(["eye","stature","lift","clockTime","scale","casting","sunFrame","many","foliage","shapes"].map(o=>[o,e.getUniformLocation(l,o)])),{data:a,rows:h,count:r}=orchardMesh(),n=e.createVertexArray(),m=e.createBuffer(),i=[e.getParameter(e.ARRAY_BUFFER_BINDING),e.getParameter(e.CURRENT_PROGRAM)];e.useProgram(l),e.uniform1i(c.foliage,$),e.uniform1i(c.shapes,q),e.useProgram(i[1]),e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,m),e.bufferData(e.ARRAY_BUFFER,a,e.STATIC_DRAW);for(let o=0;o<z/4;o++)e.enableVertexAttribArray(o),e.vertexAttribDivisor(o,1);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,i[0]);function w(o,f){const y=e.getParameter(e.ARRAY_BUFFER_BINDING);e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,m);for(let p=0;p<z/4;p++)e.vertexAttribPointer(p,4,e.FLOAT,!1,4*z,4*z*o+16*p);e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,f-o),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,y)}return{draw({camera:[o,f,y,p,E],zoom:u,lift:b,time:_}){e.useProgram(l),e.uniform4f(c.eye,o,f,y,p),e.uniform1f(c.stature,E),e.uniform1f(c.lift,b),e.uniform1f(c.clockTime,_),e.uniform2f(c.scale,...u),e.uniform1f(c.casting,0);const A=e.getParameter(e.SAMPLES)>1;e.uniform1f(c.many,A?1:0);const P=e.getParameter(e.COLOR_CLEAR_VALUE);e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.clearColor(...P),e.colorMask(!0,!0,!0,!1),A&&e.enable(e.SAMPLE_ALPHA_TO_COVERAGE);const[R,x]=re(h[p<0?1:0],o,f,y,p);x>R&&w(R,x),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.colorMask(!0,!0,!0,!0)},cast(o,f){e.useProgram(l),e.uniform4f(c.sunFrame,...o),e.uniform1f(c.clockTime,f),e.uniform1f(c.casting,1),w(0,r)}}}}
