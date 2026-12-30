import{compile as Q,waterLight as X}from"./render-passes.js?v=fa2a073c27";import{sea as Z}from"./water.js?v=4099e10017";import{dome as j}from"./aquarium.js?v=0eebe71f5e";import{cross as G,dot as tt,unit as O,sub as q,add as E,mul as L}from"./mesh.js?v=a93bda2098";const{cos:w,sin:b,PI:F,hypot:et}=Math,p=2*F;export const chandelier={x:0,y:j.y,crown:3.33,rim:2.93,foot:2.55,tip:2.38,radius:.62,lights:8};const k=0,ot=1,rt=2,H=3,{crown:z,rim:d,foot:I,tip:nt,radius:x,lights:B}=chandelier,M=(n,N,_)=>[n*w(N),n*b(N),_];export function chandelierMesh(){const n=[],N=(e,o,t)=>n.push(e[0]+chandelier.x,e[1]+chandelier.y,e[2],o,...t);function _(e,o,t,a,i){let r=O(G(q(o,e),q(t,e)));tt(r,q(L(E(E(e,o),t),1/3),i))<0&&(r=L(r,-1));for(const f of[e,o,t])N(f,a,r)}function A([e,o,t],a,i,r=5,f=.5,u=0){const l=[e,o,t+i*f],c=[e,o,t-i*(1-f)],h=m=>[e+a*w(u+m*p/r),o+a*b(u+m*p/r),t];for(let m=0;m<r;m++)for(const g of[l,c])_(h(m),h(m+1),g,ot,[e,o,t])}function y(e,o,t,a,i=!1){const r=e.length,f=i?r:r-1,u=e.map((l,c)=>{const h=O(q(e[i?(c+1)%r:Math.min(r-1,c+1)],e[i?(c+r-1)%r:Math.max(0,c-1)])),m=O(G(h,Math.abs(h[2])>.9?[1,0,0]:[0,0,1])),g=G(m,h),s=typeof o=="function"?o(c/(r-1)):o;return Array.from({length:t},(v,R)=>{const V=E(L(m,w(R*p/t)),L(g,b(R*p/t)));return[E(l,L(V,s)),V]})});for(let l=0;l<f;l++)for(let c=0;c<t;c++){const h=(c+1)%t,m=u[l],g=u[(l+1)%r];for(const[s,v]of[m[c],m[h],g[h],m[c],g[h],g[c]])N(s,a,v)}}function P([e,o],t,a,i){const r=t.map((u,l)=>{const[c,h]=t[Math.max(0,l-1)],[m,g]=t[Math.min(t.length-1,l+1)],s=et(m-c,g-h)||1;return[(g-h)/s,(c-m)/s]}),f=(u,l)=>{const c=l*p/a,[h,m]=t[u],[g,s]=r[u];return[[e+h*w(c),o+h*b(c),m],[g*w(c),g*b(c),s]]};for(let u=0;u<t.length-1;u++)for(let l=0;l<a;l++)for(const[c,h]of[f(u,l),f(u,l+1),f(u+1,l+1),f(u,l),f(u+1,l+1),f(u+1,l)])N(c,i,h)}function T(e,o,t){for(let a=0;a<o;a++){const i=(a+.5)/o,r=t(i);A(e(i),r,r*2.5,5,.5,a*1.3)}}for(let e=0;e<4;e++){const o=j.crown-.075-e*.036,t=e*F/2;y(Array.from({length:12},(a,i)=>{const r=i*p/12,f=.013*w(r);return[f*w(t),f*b(t),o+.025*b(r)]}),.005,5,k,!0)}P([0,0],[[0,z+.055],[.03,z+.04],[.045,z+.01],[.13,z],[.145,z-.018],[.13,z-.036],[.03,z-.05],[.018,z-.1]],20,k),y([[0,0,z-.05],[0,0,d+.05]],.014,8,k),P([0,0],[[.014,d+.09],[.05,d+.055],[.075,d],[.05,d-.055],[0,d-.075]],16,k),y(Array.from({length:24},(e,o)=>M(.105,o*p/24,I)),.011,6,k,!0);const S=(e,o,t,a=64)=>y(Array.from({length:a},(i,r)=>M(e,r*p/a,o)),t,6,k,!0);S(x,d+.026,.013),S(x,d-.026,.013);const U=16;for(let e=0;e<U;e++){const o=Array.from({length:15},(t,a)=>{const i=a/14,r=i<.5?0:(i-.5)*2,f=p/U,[u,l]=i<.5?[f*(i*1.36),.052*(1-w(i*p))/2]:[f*(.68+.17*b(r*4.4)*(1-.5*r)),.026+.026*w(r*4.4)*(1-.45*r)];return M(x,e*f+u,d+.036+l)});y(o,t=>.009-.004*t,5,k)}for(let e=0;e<B;e++){const o=(e+.5)*p/B,t=w(o),a=b(o),i=(s,v)=>[s*t,s*a,v];y([i(.05,d),i(x,d)],.011,6,k);const r=[.012,.02,.012,.014,.021,.024,.021,.013,.018,.01,.002];y(r.map((s,v)=>i(x+.012+.15*v/(r.length-1),d)),s=>r[Math.round(s*(r.length-1))],8,k);const f=x+.045,u=d+.055,l=10,c=(s,v)=>{const R=(s/l-.5)*2.5,V=1+.05*(s%2),Y=.092*v*V*(1-.1*Math.abs(s/l-.5)),$=.042*(1-v*v)-.012,W=u+Y*w(R),C=Y*b(R);return[(f-$)*t-C*a,(f-$)*a+C*t,W]};for(let s=0;s<l;s++)for(const[v,R]of[[.12,.55],[.55,1]]){const V=c(s,v),Y=c(s+1,v),$=c(s+1,R),W=c(s,R),C=E(V,[t,a,0]);_(V,Y,$,H,C),_(V,$,W,H,C)}y([i(x,d+.03),i(f,u+.01)],.01,6,k);const h=Array.from({length:7},(s,v)=>[.026*b(F*v/6),u+.052-.03*w(F*v/6)]);P([(f+.012)*t,(f+.012)*a],h,10,rt);const m=o+p/B,g=x+.155;T(s=>{const v=o+(m-o)*s,R=g*w(F/B)/w((s-.5)*p/B);return M(R,v,d-.022-.15*(1-(2*s-1)**2))},15,()=>.0145),A(i(g,d-.105),.017,.13,6,.22),A(i(g,d-.034),.012,.026)}for(let e=0;e<32;e++){const o=M(x,(e+.25)*p/32,0),t=e%2?.085:.125;A([o[0],o[1],d-.06],.01,.024),A([o[0],o[1],d-.078-t*.22],.0145,t,6,.22,e)}for(let e=0;e<24;e++){const o=(e+.5)*p/24;T(t=>M(.135+(x-.135)*t**1.55,o,z-.03-(z-.03-d-.04)*(1-(1-t)**1.7)),18,t=>.0125+.006*t),T(t=>M(x-.02-(x-.125)*(1-w(t*F/2)),o+p/48,d-.05-(d-.05-I)*b(t*F/2)),16,t=>.0205-.007*t)}for(let e=0;e<12;e++){const o=M(.105,(e+.5)*p/12,0);A([o[0],o[1],I-.036],.0125,.07,5,.3,e)}return y([[0,0,d-.07],[0,0,I-.02]],.006,6,k),A([0,0,nt+.096],.046,.15,8,.36),A([0,0,I-.018],.018,.034,6),new Float32Array(n)}const D=n=>n.toFixed(3);export const chandelierLight=`
vec3 fromChandelier(vec3 p, vec3 n) {
  vec3 v=vec3(${D(chandelier.x)},${D(chandelier.y)},${D(d)})-p;
  float d=dot(v,v);
  if (d>20.) return vec3(0.);
  return vec3(1.,.93,.82)*(.16+.84*max(0.,dot(n,v*inversesqrt(d))))*1.15/(.9+d)*(1.-d/20.);
}`;const J=`#version 300 es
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
}`,K=`#version 300 es
precision highp float;
in vec3 world, turn;
flat in vec3 cut;
flat in int kind;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${X}
${Z}
// What stands in a direction from the middle of the dome: the bright sea overhead with its moving net of light,
// blue water all round, and the dark floor.
vec3 round1(vec3 d) {
  vec3 rgb=mix(vec3(.030,.17,.27),vec3(.36,.80,.92),smoothstep(-.05,.85,d.z));
  rgb=mix(vec3(.018,.040,.075),rgb,smoothstep(-.55,-.15,d.z));
  return rgb+vec3(.75,1.,1.)*lightNet(d.xy*.8+world.xy*.13,clockTime,1.)*1.1*smoothstep(.05,.6,d.z);
}
// Its own lights as a facet catches them: ${B} of them round the rim.
float lights(vec3 d) {
  float a=atan(d.y,d.x)*${D(B/p)}, off=abs(fract(a)-.5), up=(d.z-.12)*3.2;
  return exp(-off*off*60.-up*up);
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
}`;export const chandelierSources=[J,K];export function chandelierPass(n,N){const _=Q(n,J,K),A=chandelierMesh(),y=n.createVertexArray(),[P,T,S,U,e]=["eye","scale","lift","clockTime","stature"].map(o=>n.getUniformLocation(_,o));return n.bindVertexArray(y),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,A,n.STATIC_DRAW),[[4,0],[3,16]].forEach(([o,t],a)=>{n.enableVertexAttribArray(a),n.vertexAttribPointer(a,o,n.FLOAT,!1,28,t)}),n.bindVertexArray(null),n.bindBuffer(n.ARRAY_BUFFER,null),n.useProgram(N.program),(o,t,a,i)=>{n.useProgram(_),n.uniform4f(P,...t.slice(0,4)),n.uniform1f(e,t[4]),n.uniform2f(T,...a),n.uniform1f(S,i),n.uniform1f(U,o),n.bindVertexArray(y),n.drawArrays(n.TRIANGLES,0,A.length/7),n.bindVertexArray(null),n.useProgram(N.program)}}
