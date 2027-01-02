import{compile as O}from"./render-passes.js?v=22b0a13eba";const{sin:w,cos:F,PI:p,hypot:G,min:I,max:S}=Math,$=p*2;export const lift={turn:p/6,r:4.95,shaft:.84,cab:.75,up:8.6,tall:2.45,top:11.3,door:.68,stand:3.3,clear:1.28,deep:5.7},gateway={half:.92,spring:1.58};lift.x=lift.r*w(lift.turn),lift.y=lift.r*F(lift.turn);export const ring={inner:6.95,outer:10.4},byLift=(o,e)=>[o*F(lift.turn)+e*w(lift.turn),e*F(lift.turn)-o*w(lift.turn)],fromLift=(o,e)=>[o*F(lift.turn)-e*w(lift.turn),o*w(lift.turn)+e*F(lift.turn)],ride={doors:1.1,travel:8.5};export function risen(o){const e=S(0,I(1,o/ride.travel));return e*e*e*(e*(6*e-15)+10)}const U=o=>{const e=S(0,I(1,o));return e*e*(3-2*e)};export function journey(o,e){const{doors:i,travel:a}=ride,c=risen(e-i),n=1-U(e/i),r=U((e-i-a)/i),t=lift.up*(o?c:1-c);return{hoist:o?[t,n,r]:[t,r,n],ground:t,inward:!o||e>i*.7&&e<i+a-2.6,done:e>=2*i+a}}export function descent(o,e){const{doors:i,travel:a}=ride,c=risen(e-i),n=1-U(e/i),r=U((e-i-a)/i),t=lift.deep*(o?c:1-c);return{hoist:[t-lift.deep,o?r:n,0,o?n:r],ground:t,done:e>=2*i+a}}export const parting=lift.deep-1.62;const y=32,H=[64,96,128,160],J=192,V=[-1,1],P=2.7;function K(o){const e={...o,...turned(o)};for(const i of[Q,X,Z,cabin,tt])i(e)}const{r:g,shaft:b,tall:_,top:A,up:Y,door:R}=lift;export function turned({curve:o,quad:e,tri:i}){const a=(t,s,f=b)=>[f*w(t),g-f*F(t),s];return{at:a,hoop:(t,s,f,u=b,l=0,x=$)=>o(Math.ceil((x-l)*5),d=>a(l+(x-l)*d,t,u),s,f),band:(t,s,f,u=b,l=0,x=$)=>{const d=Math.ceil((x-l)*5);for(let M=0;M<d;M++){const B=l+(x-l)*M/d,z=l+(x-l)*(M+1)/d;e(a(B,t,u),a(z,t,u),a(z,s,u),a(B,s,u),f)}},disc:(t,s,f,u=24)=>{for(let l=0;l<u;l++)i([0,g,t],a(l*$/u,t,s),a((l+1)*$/u,t,s),f)}}}function Q({box:o,rod:e,at:i,hoop:a,band:c,disc:n}){c(0,.035,0,b+.07),a(.035,.022,0,b+.05),n(.012,b+.06,2);for(const r of[R,p/2,p-R].flatMap(t=>[t,-t])){e(i(r,0),i(r,A),.026,0);const[t,s]=i(r,0);o(t,s,.09,.11,.11,.18,0),o(t,s,.21,.08,.08,.06,1)}for(const r of[4.45,6.45])a(r,.02,0),a(r+.09,.012,0);for(const r of[0,Y])c(r+_,r+_+.1,0,b+.012),a(r+_,.02,0,b+.02),a(r+_+.1,.02,0,b+.02);for(const r of V)for(let t=0;t<8;t++){const s=r*(R+(p-2*R)*t/8),f=r*(R+(p-2*R)*(t+1)/8);e(i(s,.06),i(f,.92),.007,0),e(i(f,.06),i(s,.92),.007,0)}for(const r of V)a(.92,.016,0,b,r>0?R:-p+R,r>0?p-R:-R)}function X({box:o,quad:e,tri:i,bead:a}){const c=g-b-.075,n=14;for(let s=0;s<n;s++){const f=p*s/n,u=p*(s+1)/n,l=(x,d,M)=>[d*F(x),M,P+d*w(x)];i([0,c,P],l(f,.27,c),l(u,.27,c),1),e(l(f,.27,c-.02),l(u,.27,c-.02),l(u,.315,c-.02),l(f,.315,c-.02),0),e(l(f,.315,c-.02),l(u,.315,c-.02),l(u,.315,c+.12),l(f,.315,c+.12),0)}o(0,c,P-.022,.66,.05,.044,0);for(const s of[.16,.84,.965])o(.215*F(p*s),c-.012,P+.215*w(p*s),.034,.014,.034,13);for(let s=1;s<6;s++){const f=p*(.16+.68*s/6);o(.225*F(f),c-.01,P+.225*w(f),.012,.012,.012,2)}const r=p*.84,t=[.2*F(r),c-.022,P+.2*w(r)];i([.016*w(r),c-.022,P-.016*F(r)],[-.016*w(r),c-.022,P+.016*F(r)],t,2+J),a(0,c-.022,P,.026,0)}function Z({rod:o,curve:e,limb:i,at:a,hoop:c,band:n}){n(A,A+.12,0,b+.015),c(A+.12,.026,0,b+.02);for(let r=0;r<12;r++){const t=r*$/12;e(7,f=>a(t,A+.12+.78*w(f*p/2),b*F(f*p/2)+.02),.013,0)}i([[0,g,A+.84],[0,g,A+.92],[0,g,A+1],[0,g,A+1.22]],[.05,.085,.035,.008],0,8),e(14,r=>[.2*w(r*$),g,A+.42+.2*F(r*$)],.018,0);for(let r=0;r<3;r++)o([.2*w(r*p/3),g,A+.42+.2*F(r*p/3)],[-.2*w(r*p/3),g,A+.42-.2*F(r*p/3)],.01,0);for(const r of V)o([r*.02,g,2.62],[r*.02,g,A+.42],.006,[2+y,2])}export function cabin({box:o,rod:e,tri:i,bead:a,at:c,hoop:n,band:r,disc:t}){const s=lift.cab;t(.05,s,2+y),r(-.06,.05,0+y,s),t(-.06,s,2+y);for(const[l,x]of[[.6,0],[.24,0]])n(.052,.008,x+y,l);for(let l=0;l<8;l++){const x=l*$/8;i(c(x,.056,.57),c(x+.16,.056,.27),c(x-.16,.056,.27),(l%2?3:1)+y)}for(const l of V){const x=l>0?.86:-p+.86,d=l>0?p-.86:-.86;n(.95,.02,0+y,s-.03,x,d),n(.2,.012,0+y,s-.03,x,d),r(.2,.62,12+y,s-.03,x,d),n(.62,.014,0+y,s-.03,x,d);for(const M of[l*.86,l*p/2,l*(p-.86)])e(c(M,.05,s-.03),c(M,2.3,s-.03),.016,0+y)}r(2.28,2.4,0+y,s),t(2.3,s,12+y),t(2.285,.3,0+y),t(2.275,.25,5+y),n(2.275,.016,0+y,.27);for(const[l,x,d]of[[2.4,2.46,.6],[2.46,2.52,.4],[2.52,2.62,.12]])r(l,x,0+y,d),t(x,d,0+y);t(2.4,s,2+y);const[f,u]=c(1.18,0,s-.16);e([f,u,.05],[f,u,.98],.022,0+y),o(f,u,1.02,.15,.15,.09,12+y),o(f,u,1.07,.17,.17,.018,0+y),e([f,u,1.07],[f-.05,u-.02,1.24],.01,0+y),a(f-.05,u-.02,1.25,.026,13+y)}function tt({rod:o,at:e,hoop:i}){H.forEach((a,c)=>{const n=c<2?0:Y,r=c<2?0:p,t=c%2?1:-1,s=b-.045,f=r,u=r+t*R;for(const d of[f+t*.02,u-t*.02])o(e(d,n+.05,s),e(d,n+_-.03,s),.016,a);const[l,x]=[I(f,u),S(f,u)];for(const d of[.06,.92,1.02,_-.04])i(n+d,d===.06?.024:.013,a,s,l,x);for(let d=1;d<5;d++)o(e(f+t*.02,n+1.02,s),e(f+t*R*d/5,n+1.02+.62*w(p/2*(1-d/6)),s),.006,a);o(e(f+t*.07,n+1.06,s-.03),e(f+t*.07,n+1.4,s-.03),.013,a)})}function ot({quad:o,rod:e,curve:i,box:a,bead:c}){const{inner:n}=ring,r=8,{up:t}=lift,s=.66/n,f=96,u=(h,v,m)=>[v*w(h),v*F(h),m],l=(h,v,m,q,E,N,L)=>o(u(h,m,q),u(v,m,q),u(v,E,N),u(h,E,N),L);for(let h=0;h<f;h++){const v=h*$/f,m=(h+1)*$/f;if(l(v,m,n,t-.24,r,t-.24,2),l(v,m,n,t-.24,n,t-.05,3),l(v,m,n-.03,t-.05,n-.03,t,0),l(v,m,n-.03,t-.05,n,t-.05,0),l(v,m,n-.03,t,n+.3,t,1),l(v,m,n-.02,t-.24,n-.02,t-.2,0),l(v,m,n-.02,t-.2,n,t-.2,0),h%2){const[q,E]=u((v+m)/2,n-.012,0);a(q,E,t-.125,.05,.05,.05,0)}}const x=$-2*s,d=n+.09,M=x/22,B=h=>u(s+x*h,d,0);for(const[h,v,m]of[[1,.034,12],[.955,.014,0],[.1,.016,0]])i(110,q=>{const[E,N]=B(q);return[E,N,t+h]},v,m);for(let h=0;h<=22;h++){const[v,m]=B(h/22);if(e([v,m,t],[v,m,t+1.02],.03,0),a(v,m,t+.05,.12,.12,.1,1),c(v,m,t+1.07,.046,0),h%2&&c(v,m,t+1.17,.062,5),h===22)break;for(let L=1;L<6;L++){const[j,W]=B((h+L/6)/22);e([j,W,t+.1],[j,W,t+.95],.009,0)}const q=s+M*(h+.5),E=.56,N=.2;i(12,L=>{const j=q+N/d*F(L*$);return[...u(j,d,0).slice(0,2),t+E+N*w(L*$)]},.01,0)}const z=lift.r+lift.shaft-.03,T=.62;a(0,(z+n+.05)/2,t-.07,2*T,n+.05-z,.14,1),a(0,(z+n)/2,t-.15,2*T-.16,n-z,.05,2);for(const h of V){a(h*(T+.01),(z+n)/2,t-.07,.025,n-z,.15,0),e([h*(T-.02),z+.12,t+1],[h*(T-.02),d,t+1],.024,12),e([h*(T-.02),z+.12,t+.1],[h*(T-.02),d,t+.1],.012,0);for(let v=0;v<5;v++){const m=z+.12+(d-z-.12)*v/5;e([h*(T-.02),m,t],[h*(T-.02),m,t+1],v?.009:.022,0)}}}export const liftModel=o=>{K(o),ot(o)},hoisted=`
uniform vec3 hoist;
vec3 hoisted(vec3 p, int piece) {
  if (piece==1) p.z+=hoist.x;
  else if (piece==6) {
    // The hand turns in the plane of its dial, which faces the middle of the hall.
    const vec2 side=vec2(${F(lift.turn).toFixed(5)},${(-w(lift.turn)).toFixed(5)}), foot=vec2(${(lift.r*w(lift.turn)).toFixed(5)},${(lift.r*F(lift.turn)).toFixed(5)});
    float across=dot(p.xy-foot,side), high=p.z-${P.toFixed(2)}, a=-hoist.x*(hoist.x<0. ? ${(p*.125/lift.deep).toFixed(5)} : ${(p*.68/lift.up).toFixed(5)}), c=cos(a), s=sin(a);
    p.xy+=side*(across*c-high*s-across);
    p.z=${P.toFixed(2)}+across*s+high*c;
  } else if (piece>1) {
    const vec2 middle=vec2(${lift.x.toFixed(5)},${lift.y.toFixed(5)});
    float a=(piece<4 ? hoist.y : hoist.z)*${(lift.door+.03).toFixed(3)}*((piece&1)==0 ? -1. : 1.), c=cos(a), s=sin(a);
    vec2 q=p.xy-middle;
    p.xy=middle+vec2(q.x*c-q.y*s,q.x*s+q.y*c);
  }
  return p;
}`,liftWell=`if (hoist.x<-.01 && world.z<.02 && world.z>-.005 && distance(world.xy,vec2(${lift.x.toFixed(4)},${lift.y.toFixed(4)}))<${(lift.shaft-.03).toFixed(2)}) discard;`,cabLight=`{
    vec3 to=vec3(${lift.x.toFixed(4)},${lift.y.toFixed(4)},hoist.x+2.2)-world;
    float far=dot(to,to);
    if (far<16.) rgb+=base*vec3(1.,.70,.38)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*.42/(.16+far)*smoothstep(-.12,.10,to.z)*(1.-smoothstep(9.,16.,far));
  }`,galleryLight=`if (world.z>${(lift.up-.3).toFixed(2)}) {
    float turn=(floor(az/${(p/6).toFixed(6)})+.5)*${(p/6).toFixed(6)};
    vec3 to=vec3(${(ring.outer-.42).toFixed(2)}*sin(turn),${(ring.outer-.42).toFixed(2)}*cos(turn),${(lift.up+2.12).toFixed(2)})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.34)*(.22+.78*max(0.,dot(n,to*inversesqrt(far))))*1.05/(.30+far);
    // And the cove under the vault washes down the wall.
    rgb+=base*vec3(1.,.62,.34)*.34*smoothstep(${(lift.up+1).toFixed(2)},${(lift.up+3.4).toFixed(2)},world.z)*(1.-abs(n.z));
  }`;const k=o=>o.toFixed(4),C=`#version 300 es
layout(location=0) in vec4 point;
uniform vec4 seer;
uniform float stature, lift;
uniform vec2 scale;
out vec3 world;
${hoisted}
void main() {
  world=hoisted(point.xyz,int(point.w));
  vec2 delta=world.xy-seer.xy;
  float z=dot(delta,seer.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(seer.w,-seer.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,D=`#version 300 es
precision highp float;
in vec3 world;
uniform vec4 seer;
uniform float stature;
uniform vec3 hoist;
out vec4 color;
void main() {
  vec3 view=normalize(vec3(seer.xy,stature)-world), side=vec3(world.xy-vec2(${k(lift.x)},${k(lift.y)}),0.);
  vec3 N=normalize(side);
  N*=sign(dot(N,view)+1e-5);
  float face=clamp(dot(N,view),0.,1.), graze=pow(1.-face,4.);
  vec3 r=reflect(-view,N);
  // The hall as curved glass gives it back: warm lamps about the horizon, the night overhead.
  float round1=abs(fract(atan(r.x,r.y)*.95493)-.5);
  vec3 seen=mix(vec3(.10,.12,.22),vec3(.05,.05,.14),smoothstep(0.,.8,r.z))+vec3(1.,.70,.38)*(1.-smoothstep(.02,.075,round1))*smoothstep(-.2,0.,r.z)*(1.-smoothstep(.25,.6,r.z))*.75;
  // Two upright gleams run the whole height of the cylinder.
  float gleam=pow(max(0.,dot(N,normalize(view+vec3(-.58,.37,.35)))),90.)*.22;
  // The cab's lamp shows on the panes nearest it.
  float near=world.z-hoist.x-1.6;
  vec3 rgb=seen*(.055+.60*graze)+vec3(1.,.90,.72)*gleam+vec3(1.,.72,.42)*.035*exp(-near*near*.7);
  float cover=.045+.42*graze;
  // From inside the cab the panes a hand's breadth away all but vanish.
  float close=smoothstep(.2,1.1,length(vec3(seer.xy,stature)-world));
  color=vec4(rgb,cover)*mix(.45,1.,close);
}`;export const liftSources=[C,D],paned=o=>{const e=(i,a,c)=>{const n=c*w(i),r=lift.r-c*F(i);return[...byLift(n,r),a]};return(i,a,c,n,r,t=lift.shaft)=>{const s=Math.ceil(Math.abs(a-i)*8);for(let f=0;f<s;f++){const u=i+(a-i)*f/s,l=i+(a-i)*(f+1)/s,x=[e(u,c,t),e(l,c,t),e(l,n,t),e(u,n,t)];for(const d of[0,1,2,0,2,3])o.push(...x[d],r)}}};function et(){const{shaft:o,door:e,tall:i,up:a,top:c}=lift,n=[],r=paned(n);for(const t of V)r(t*e,t*(p-e),.04,c,0);return r(-e,e,i+.1,c,0),r(p-e,p+e,.04,a-.02,0),r(p-e,p+e,a+i+.1,c,0),[2,3,4,5].forEach((t,s)=>{const f=s<2?0:a,u=s<2?0:p;r(u,u+(s%2?e:-e),f+.06,f+i-.04,t,o-.045)}),new Float32Array(n)}export function liftPass(o,e,i=et()){const a=O(o,C,D),c=o.createVertexArray(),n=Object.fromEntries(["seer","stature","lift","scale","hoist"].map(r=>[r,o.getUniformLocation(a,r)]));return o.bindVertexArray(c),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,i,o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,4,o.FLOAT,!1,0,0),o.bindVertexArray(null),o.bindBuffer(o.ARRAY_BUFFER,null),o.useProgram(e.program),(r,t,s,f)=>{o.useProgram(a),o.uniform4f(n.seer,...r.slice(0,4)),o.uniform1f(n.stature,r[4]),o.uniform1f(n.lift,s),o.uniform2f(n.scale,...t),o.uniform3f(n.hoist,...f.slice(0,3)),o.bindVertexArray(c),o.drawArrays(o.TRIANGLES,0,i.length/4),o.bindVertexArray(null),o.useProgram(e.program)}}export function galleryPath(o,e){const i=G(o,e),[a,c]=fromLift(o,e);return i>ring.inner+.42&&i<ring.outer-.55?!0:Math.abs(a)<.3&&c>lift.r-.25&&c<ring.inner+.6}
