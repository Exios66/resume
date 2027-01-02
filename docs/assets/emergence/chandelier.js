import{compile as G,waterLight as O}from"./render-passes.js?v=fb2a4d2c5c";import{sea as j}from"./water.js?v=7c6caa55e6";import{dome as S}from"./aquarium.js?v=d62551c779";import{add as H}from"./mesh.js?v=a93bda2098";import{jeweller as J}from"./jeweller.js?v=d171538685";const{cos:v,sin:y,PI:A,hypot:ne}=Math,f=2*A;export const chandelier={x:0,y:S.y,crown:3.33,rim:2.93,foot:2.55,tip:2.38,radius:.62,lights:8};const p=0,K=1,Q=2,U=3,{crown:g,rim:n,foot:P,tip:X,radius:h,lights:k}=chandelier,b=(e,w,d)=>[e*v(w),e*y(w),d];export function chandelierMesh(){const{data:e,facet:w,stone:d,tube:u,turned:z,strand:R}=J([chandelier.x,chandelier.y,0],K);for(let t=0;t<4;t++){const r=S.crown-.075-t*.036,o=t*A/2;u(Array.from({length:12},(c,i)=>{const s=i*f/12,m=.013*v(s);return[m*v(o),m*y(o),r+.025*y(s)]}),.005,5,p,!0)}z([0,0],[[0,g+.055],[.03,g+.04],[.045,g+.01],[.13,g],[.145,g-.018],[.13,g-.036],[.03,g-.05],[.018,g-.1]],20,p),u([[0,0,g-.05],[0,0,n+.05]],.014,8,p),z([0,0],[[.014,n+.09],[.05,n+.055],[.075,n],[.05,n-.055],[0,n-.075]],16,p),u(Array.from({length:24},(t,r)=>b(.105,r*f/24,P)),.011,6,p,!0);const T=(t,r,o,c=64)=>u(Array.from({length:c},(i,s)=>b(t,s*f/c,r)),o,6,p,!0);T(h,n+.026,.013),T(h,n-.026,.013);const $=16;for(let t=0;t<$;t++){const r=Array.from({length:15},(o,c)=>{const i=c/14,s=i<.5?0:(i-.5)*2,m=f/$,[N,V]=i<.5?[m*(i*1.36),.052*(1-v(i*f))/2]:[m*(.68+.17*y(s*4.4)*(1-.5*s)),.026+.026*v(s*4.4)*(1-.45*s)];return b(h,t*m+N,n+.036+V)});u(r,o=>.009-.004*o,5,p)}for(let t=0;t<k;t++){const r=(t+.5)*f/k,o=v(r),c=y(r),i=(a,l)=>[a*o,a*c,l];u([i(.05,n),i(h,n)],.011,6,p);const s=[.012,.02,.012,.014,.021,.024,.021,.013,.018,.01,.002];u(s.map((a,l)=>i(h+.012+.15*l/(s.length-1),n)),a=>s[Math.round(a*(s.length-1))],8,p);const m=h+.045,N=n+.055,V=10,C=(a,l)=>{const x=(a/V-.5)*2.5,_=1+.05*(a%2),E=.092*l*_*(1-.1*Math.abs(a/V-.5)),F=.042*(1-l*l)-.012,I=N+E*v(x),B=E*y(x);return[(m-F)*o-B*c,(m-F)*c+B*o,I]};for(let a=0;a<V;a++)for(const[l,x]of[[.12,.55],[.55,1]]){const _=C(a,l),E=C(a+1,l),F=C(a+1,x),I=C(a,x),B=H(_,[o,c,0]);w(_,E,F,U,B),w(_,F,I,U,B)}u([i(h,n+.03),i(m,N+.01)],.01,6,p);const D=Array.from({length:7},(a,l)=>[.026*y(A*l/6),N+.052-.03*v(A*l/6)]);z([(m+.012)*o,(m+.012)*c],D,10,Q);const W=r+f/k,M=h+.155;R(a=>{const l=r+(W-r)*a,x=M*v(A/k)/v((a-.5)*f/k);return b(x,l,n-.022-.15*(1-(2*a-1)**2))},15,()=>.0145),d(i(M,n-.105),.017,.13,6,.22),d(i(M,n-.034),.012,.026)}for(let t=0;t<32;t++){const r=b(h,(t+.25)*f/32,0),o=t%2?.085:.125;d([r[0],r[1],n-.06],.01,.024),d([r[0],r[1],n-.078-o*.22],.0145,o,6,.22,t)}for(let t=0;t<24;t++){const r=(t+.5)*f/24;R(o=>b(.135+(h-.135)*o**1.55,r,g-.03-(g-.03-n-.04)*(1-(1-o)**1.7)),18,o=>.0125+.006*o),R(o=>b(h-.02-(h-.125)*(1-v(o*A/2)),r+f/48,n-.05-(n-.05-P)*y(o*A/2)),16,o=>.0205-.007*o)}for(let t=0;t<12;t++){const r=b(.105,(t+.5)*f/12,0);d([r[0],r[1],P-.036],.0125,.07,5,.3,t)}return u([[0,0,n-.07],[0,0,P-.02]],.006,6,p),d([0,0,X+.096],.046,.15,8,.36),d([0,0,P-.018],.018,.034,6),new Float32Array(e)}const L=e=>e.toFixed(3);export const chandelierLight=`
vec3 fromChandelier(vec3 p, vec3 n) {
  vec3 v=vec3(${L(chandelier.x)},${L(chandelier.y)},${L(n)})-p;
  float d=dot(v,v);
  if (d>20.) return vec3(0.);
  return vec3(1.,.93,.82)*(.16+.84*max(0.,dot(n,v*inversesqrt(d))))*1.15/(.9+d)*(1.-d/20.);
}`;const Y=`#version 300 es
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
}`,q=`#version 300 es
precision highp float;
in vec3 world, turn;
flat in vec3 cut;
flat in int kind;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${O}
${j}
// What stands in a direction from the middle of the dome: the bright sea overhead with its moving net of light,
// blue water all round, and the dark floor.
vec3 round1(vec3 d) {
  vec3 rgb=mix(vec3(.030,.17,.27),vec3(.36,.80,.92),smoothstep(-.05,.85,d.z));
  rgb=mix(vec3(.018,.040,.075),rgb,smoothstep(-.55,-.15,d.z));
  return rgb+vec3(.75,1.,1.)*lightNet(d.xy*.8+world.xy*.13,clockTime,1.)*1.1*smoothstep(.05,.6,d.z);
}
// Its own lights as a facet catches them: ${k} of them round the rim.
float lights(vec3 d) {
  float a=atan(d.y,d.x)*${L(k/f)}, off=abs(fract(a)-.5), up=(d.z-.12)*3.2;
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
}`;export const chandelierSources=[Y,q];export function chandelierPass(e,w){const d=G(e,Y,q),u=chandelierMesh(),z=e.createVertexArray(),[R,T,$,t,r]=["eye","scale","lift","clockTime","stature"].map(o=>e.getUniformLocation(d,o));return e.bindVertexArray(z),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,u,e.STATIC_DRAW),[[4,0],[3,16]].forEach(([o,c],i)=>{e.enableVertexAttribArray(i),e.vertexAttribPointer(i,o,e.FLOAT,!1,28,c)}),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,null),e.useProgram(w.program),(o,c,i,s)=>{e.useProgram(d),e.uniform4f(R,...c.slice(0,4)),e.uniform1f(r,c[4]),e.uniform2f(T,...i),e.uniform1f($,s),e.uniform1f(t,o),e.bindVertexArray(z),e.drawArrays(e.TRIANGLES,0,u.length/7),e.bindVertexArray(null),e.useProgram(w.program)}}
