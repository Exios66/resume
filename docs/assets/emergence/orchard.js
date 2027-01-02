import{compile as Q,sunlight as X,frames as M,waterLight as Z}from"./render-passes.js?v=eae448f317";import{trees as z,grow as ee,chances as oe}from"./boughs.js?v=8ad7284d8f";import{lights as te,gardenPath as G}from"./garden.js?v=c15ee0ae30";import{layered as ae}from"./leafage.js?v=2efeec1c1a";import{before as re}from"./afar.js?v=5f85061b6f";const{cos:ne,sin:ie,PI:se,hypot:S,min:ce,max:V,floor:fe,sqrt:P,exp:me}=Math,ue=se*(3-P(5)),F=(t,i)=>t[0]*i[0]+t[1]*i[1]+t[2]*i[2],I=t=>{const i=S(...t)||1;return t.map(e=>e/i)};export const pictures={cherry:[0,1,2],maple:[3,4,5]},outlines=[[-.33,.3,.97],[-.41,.29,.935],[-.28,.445,.835],[-.32,.31,.92],[-.455,.24,.83],[-.27,.31,1]];const N=I([M.garden[0],M.garden[1],1]);function Y(t,i,e,r){let o=0;for(const{at:n,r:s}of t){const y=i.map((m,f)=>(m-n[f])/s[f]),v=e.map((m,f)=>m/s[f]),p=F(v,v),c=F(y,v),a=c*c-p*(F(y,y)-1);a>0&&(o+=V(0,(-c+P(a))/p-V(0,(-c-P(a))/p)))}return me(-r*o)}export function sprays(){const t=[],i=z.map(e=>ee(e).clouds);return z.forEach((e,r)=>{const o=oe(e.seed+5),n=(p,c)=>p+(c-p)*o(),s=e.kind==="maple",y=i[r],v=i.filter((p,c)=>S(z[c].x-e.x,z[c].y-e.y)<6).flat();y.forEach(({at:p,r:c},a)=>{const m=Math.round((s?30:27)*e.full);for(let f=0;f<m;f++){const u=1-2*(f+.5)/m,k=f*ue+a,B=P(1-u*u),l=[B*ne(k),B*ie(k),u],T=n(.45,.98),w=p.map((h,d)=>h+l[d]*c[d]*T);if(T<.9&&y.some((h,d)=>d!==a&&h.at.reduce((L,U,R)=>L+((w[R]-U)/h.r[R])**2,0)<.3))continue;const x=I(s?[l[0]+n(-.5,.5),l[1]+n(-.5,.5),n(-.18,.3)]:[l[0]+n(-.6,.6),l[1]+n(-.6,.6),l[2]*.7+n(-.2,.7)]),A=s?n(.46,.68):n(.58,.86);let _=s?[n(-.5,.5)+l[0]*.3,n(-.5,.5)+l[1]*.3,u<-.35?-1:1]:[l[0]+n(-.6,.6),l[1]+n(-.6,.6),l[2]+n(-.3,.3)];_=I(_.map((h,d)=>h-x[d]*F(_,x)));const b=w.map((h,d)=>h-x[d]*A*.45),K=pictures[e.kind][fe(o()*3)],g=b.map((h,d)=>h+x[d]*A);if(ce(b[2],g[2])<2.05&&(G(b[0],b[1])||G(g[0],g[1])))continue;const C=[0,0,0];let D=0;for(const h of te){const d=h.map((R,O)=>R-w[O]),L=F(d,d),U=.38/(.22+L);D+=U,d.forEach((R,O)=>{C[O]+=U*R/P(L+1e-6)})}t.push({of:e,at:b,up:x,out:_,tall:A,wide:A,piece:K,hue:n(-1,1),sway:.5+.5*b[2]/e.high,moon:Y(v,w,N,1.15),sky:.12+.88*Y(v,w,[0,0,1],.95),lamp:D,toward:I(C)})}})}),t}const $=30,q=31,j=t=>"("+Number(t).toFixed(5)+")",H=`#version 300 es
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
out vec3 world, out_, side, up, toward, at3;
out float moon, sky, hue, lamp;
void main() {
  const vec3 EDGES[${outlines.length}]=vec3[](${outlines.map(t=>"vec3("+t.map(j).join(",")+")").join(",")});
  vec2 q=vec2(gl_VertexID%2,gl_VertexID/2);
  int piece=int(own.x+.5);
  vec3 edges=EDGES[piece];
  float v=q.y*edges.z, u=q.x<.5 ? edges.x : edges.y;
  up=rise.xyz; out_=front_.xyz; side=cross(up,out_);
  vec3 p=foot.xyz+up*(v*foot.w)+side*(u*foot.w*own.w);
  // The same slow breeze as the rest of the garden's (render-passes.js), and a quicker one of each spray's own.
  p.xy+=vec2(.016,.01)*min(foot.z,5.)*sin(clockTime*.8+foot.x*.5+foot.y*.35)+own.z*v*vec2(.007,-.008)*sin(clockTime*2.1+foot.z*3.1+foot.x*5.);
  world=p; at3=vec3(.5+u,1.-v,own.x); moon=rise.w; hue=front_.w; sky=own.y; toward=warm.xyz; lamp=warm.w;
  if (casting>.5) { gl_Position=vec4(lightSpace(p),1.); return; }
  vec3 d=p-vec3(eye.xy,stature);
  float z=dot(d.xy,eye.zw);
  gl_Position=vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,J=`${H}
in vec3 world, out_, side, up, toward, at3;
in float moon, sky, hue, lamp;
out vec4 color;
uniform mediump sampler2DArray foliage, shapes;
uniform float many, casting;
${Z}
void main() {
  vec4 a=texture(foliage,at3,-.6);
  if (casting>.5) { if (a.a<.45) discard; color=vec4(0.); return; }
  vec3 view=normalize(world-vec3(eye.xy,stature)), shape=texture(shapes,at3).rgb;
  // A card seen on its edge would be a line.
  float flat_=abs(dot(view,normalize(out_))), cover=a.a*(1.+.10*max(0.,log2(max(1e-4,length(dFdx(at3.xy))*512.))))*smoothstep(.20,.52,flat_);
  float sharp=clamp((cover-.48)/max(fwidth(cover),.08)+.5,0.,1.);
  if (sharp<(many>.5 ? .06 : .5)) discard;
  bool maple=at3.z>2.5;
  vec3 tone=a.rgb*(maple ? vec3(1.) : vec3(1.05,.86,1.02))*(1.+hue*(maple ? vec3(.10,.42,.05) : vec3(.02,.09,.05)));
  vec3 facing=normalize(out_); facing*=-sign(dot(facing,view));
  vec2 way=shape.xy*2.-1.;
  vec3 n=normalize(facing*.85+normalize(side)*way.x*.75+normalize(up)*way.y*.75);
  // Petals and thin leaves pass light on, most where the moon is behind them.
  const vec3 from=vec3(${N.map(j).join(",")});
  float face=max(0.,dot(n,from)), behind=pow(max(0.,dot(view,from)),2.), open_=.55+.45*shape.z;
  vec3 air=mix(vec3(.29,.21,.24),vec3(.56,.67,.86),.5+.5*n.z)*(.30+.70*sky);
  vec3 rgb=tone*(air+vec3(1.,.81,.54)*(.06+.94*moon)*(.62*face+.24+.55*behind))*open_;
  // Light goes on from petal to petal, so a crown glows from within.
  rgb=mix(rgb,tone*(.74+.30*sky+.55*behind)*open_,.46);
  rgb+=tone*vec3(1.,.58,.24)*1.8*lamp*(.35+.65*max(0.,dot(n,toward)))*open_;
  color=vec4(pixelate(rgb*vec3(1.05,1.,.93)),sharp);
}`;export const orchardSources=[W,J];const E=20;export function orchardMesh(){const t=sprays().sort((r,o)=>r.of.y-o.of.y||r.of.x-o.of.x),i=new Float32Array(E*t.length),e=z.slice().sort((r,o)=>r.y-o.y||r.x-o.x).map(r=>{const o=t.filter(({of:s})=>s===r),n=t.indexOf(o[0]);return{x:r.x,y:r.y,from:n,to:n+o.length,r:V(...o.map(({at:s})=>S(s[0]-r.x,s[1]-r.y)))+.7}});return t.forEach(({at:r,up:o,out:n,tall:s,piece:y,hue:v,sway:p,moon:c,sky:a,lamp:m,toward:f},u)=>i.set([...r,s,...o,c,...n,v,y,a,p,u%2?1:-1,...f,m],E*u)),{data:i,count:t.length,rows:e}}async function pe(t){const i=await fetch(new URL(t,import.meta.url),{signal:AbortSignal.timeout(2e4)});if(!i.ok)throw Error("The garden's blossom did not load");return createImageBitmap(await i.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"})}export async function orchard(){const t=async(e,r)=>ae(r,await pe(e)),i=await Promise.all([t("firmament/blossom.webp?v=7fd32c5640",$),t("firmament/blossom-relief.webp?v=88d744dec1",q)]);return e=>{for(const a of i)a(e);const r=Q(e,W,J),o=Object.fromEntries(["eye","stature","lift","clockTime","scale","casting","sunFrame","many","foliage","shapes"].map(a=>[a,e.getUniformLocation(r,a)])),{data:n,rows:s}=orchardMesh(),y=e.createVertexArray(),v=e.createBuffer(),p=[e.getParameter(e.ARRAY_BUFFER_BINDING),e.getParameter(e.CURRENT_PROGRAM)];e.useProgram(r),e.uniform1i(o.foliage,$),e.uniform1i(o.shapes,q),e.useProgram(p[1]),e.bindVertexArray(y),e.bindBuffer(e.ARRAY_BUFFER,v),e.bufferData(e.ARRAY_BUFFER,n,e.STATIC_DRAW);for(let a=0;a<E/4;a++)e.enableVertexAttribArray(a),e.vertexAttribDivisor(a,1);e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,p[0]);function c(a,m){const f=e.getParameter(e.ARRAY_BUFFER_BINDING);e.bindVertexArray(y),e.bindBuffer(e.ARRAY_BUFFER,v);for(let u=0;u<E/4;u++)e.vertexAttribPointer(u,4,e.FLOAT,!1,4*E,4*E*a+16*u);e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,m-a),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,f)}return{draw({camera:[a,m,f,u,k],zoom:B,lift:l,time:T}){e.useProgram(r),e.uniform4f(o.eye,a,m,f,u),e.uniform1f(o.stature,k),e.uniform1f(o.lift,l),e.uniform1f(o.clockTime,T),e.uniform2f(o.scale,...B),e.uniform1f(o.casting,0);const w=e.getParameter(e.SAMPLES)>1;e.uniform1f(o.many,w?1:0);const x=e.getParameter(e.COLOR_CLEAR_VALUE);e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.clearColor(...x),e.colorMask(!0,!0,!0,!1),w&&e.enable(e.SAMPLE_ALPHA_TO_COVERAGE);const[A,_]=re(s,a,m,f,u);_>A&&c(A,_),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.colorMask(!0,!0,!0,!0)},cast(a,m){e.useProgram(r),e.uniform4f(o.sunFrame,...a),e.uniform1f(o.clockTime,m),e.uniform1f(o.casting,1),c(0,s.at(-1).to)}}}}
