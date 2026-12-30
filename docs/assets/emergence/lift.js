import{compile as W}from"./render-passes.js?v=fa2a073c27";const{sin:w,cos:b,PI:p,hypot:G,min:U,max:I}=Math,A=p*2;export const lift={turn:p/6,r:4.95,shaft:.84,cab:.75,up:8.6,tall:2.45,top:11.3,door:.68,stand:3.3,clear:1.28};lift.x=lift.r*w(lift.turn),lift.y=lift.r*b(lift.turn);export const ring={inner:6.95,outer:10.4},byLift=(o,e)=>[o*b(lift.turn)+e*w(lift.turn),e*b(lift.turn)-o*w(lift.turn)],fromLift=(o,e)=>[o*b(lift.turn)-e*w(lift.turn),o*w(lift.turn)+e*b(lift.turn)],ride={doors:1.1,travel:8.5};export function risen(o){const e=I(0,U(1,o/ride.travel));return e*e*e*(e*(6*e-15)+10)}const Y=o=>{const e=I(0,U(1,o));return e*e*(3-2*e)};export function journey(o,e){const{doors:u,travel:l}=ride,a=risen(e-u),i=1-Y(e/u),r=Y((e-u-l)/u),t=lift.up*(o?a:1-a);return{hoist:o?[t,i,r]:[t,r,i],ground:t,inward:!o||e>u*.7&&e<u+l-2.6,done:e>=2*u+l}}const y=32,H=[64,96,128,160],J=192,V=[-1,1],T=2.7;function K(o){const e={...o,...Q(o)};for(const u of[X,Z,t0,o0,e0])u(e)}const{r:M,shaft:$,tall:_,top:R,up:k,door:P}=lift;function Q({curve:o,quad:e,tri:u}){const l=(t,n,s=$)=>[s*w(t),M-s*b(t),n];return{at:l,hoop:(t,n,s,f=$,c=0,h=A)=>o(Math.ceil((h-c)*5),d=>l(c+(h-c)*d,t,f),n,s),band:(t,n,s,f=$,c=0,h=A)=>{const d=Math.ceil((h-c)*5);for(let z=0;z<d;z++){const q=c+(h-c)*z/d,F=c+(h-c)*(z+1)/d;e(l(q,t,f),l(F,t,f),l(F,n,f),l(q,n,f),s)}},disc:(t,n,s,f=24)=>{for(let c=0;c<f;c++)u([0,M,t],l(c*A/f,t,n),l((c+1)*A/f,t,n),s)}}}function X({box:o,rod:e,at:u,hoop:l,band:a,disc:i}){a(0,.035,0,$+.07),l(.035,.022,0,$+.05),i(.012,$+.06,2);for(const r of[P,p/2,p-P].flatMap(t=>[t,-t])){e(u(r,0),u(r,R),.026,0);const[t,n]=u(r,0);o(t,n,.09,.11,.11,.18,0),o(t,n,.21,.08,.08,.06,1)}for(const r of[4.45,6.45])l(r,.02,0),l(r+.09,.012,0);for(const r of[0,k])a(r+_,r+_+.1,0,$+.012),l(r+_,.02,0,$+.02),l(r+_+.1,.02,0,$+.02);for(const r of V)for(let t=0;t<8;t++){const n=r*(P+(p-2*P)*t/8),s=r*(P+(p-2*P)*(t+1)/8);e(u(n,.06),u(s,.92),.007,0),e(u(s,.06),u(n,.92),.007,0)}for(const r of V)l(.92,.016,0,$,r>0?P:-p+P,r>0?p-P:-P)}function Z({box:o,quad:e,tri:u,bead:l}){const a=M-$-.075,i=14;for(let n=0;n<i;n++){const s=p*n/i,f=p*(n+1)/i,c=(h,d,z)=>[d*b(h),z,T+d*w(h)];u([0,a,T],c(s,.27,a),c(f,.27,a),1),e(c(s,.27,a-.02),c(f,.27,a-.02),c(f,.315,a-.02),c(s,.315,a-.02),0),e(c(s,.315,a-.02),c(f,.315,a-.02),c(f,.315,a+.12),c(s,.315,a+.12),0)}o(0,a,T-.022,.66,.05,.044,0);for(const n of[.16,.84])o(.215*b(p*n),a-.012,T+.215*w(p*n),.034,.014,.034,13);for(let n=1;n<6;n++){const s=p*(.16+.68*n/6);o(.225*b(s),a-.01,T+.225*w(s),.012,.012,.012,2)}const r=p*.84,t=[.2*b(r),a-.022,T+.2*w(r)];u([.016*w(r),a-.022,T-.016*b(r)],[-.016*w(r),a-.022,T+.016*b(r)],t,2+J),l(0,a-.022,T,.026,0)}function t0({rod:o,curve:e,limb:u,at:l,hoop:a,band:i}){i(R,R+.12,0,$+.015),a(R+.12,.026,0,$+.02);for(let r=0;r<12;r++){const t=r*A/12;e(7,s=>l(t,R+.12+.78*w(s*p/2),$*b(s*p/2)+.02),.013,0)}u([[0,M,R+.84],[0,M,R+.92],[0,M,R+1],[0,M,R+1.22]],[.05,.085,.035,.008],0,8),e(14,r=>[.2*w(r*A),M,R+.42+.2*b(r*A)],.018,0);for(let r=0;r<3;r++)o([.2*w(r*p/3),M,R+.42+.2*b(r*p/3)],[-.2*w(r*p/3),M,R+.42-.2*b(r*p/3)],.01,0);for(const r of V)o([r*.02,M,2.62],[r*.02,M,R+.42],.006,[2+y,2])}function o0({box:o,rod:e,tri:u,bead:l,at:a,hoop:i,band:r,disc:t}){const n=lift.cab;t(.05,n,2+y),r(-.06,.05,0+y,n),t(-.06,n,2+y);for(const[c,h]of[[.6,0],[.24,0]])i(.052,.008,h+y,c);for(let c=0;c<8;c++){const h=c*A/8;u(a(h,.056,.57),a(h+.16,.056,.27),a(h-.16,.056,.27),(c%2?3:1)+y)}for(const c of V){const h=c>0?.86:-p+.86,d=c>0?p-.86:-.86;i(.95,.02,0+y,n-.03,h,d),i(.2,.012,0+y,n-.03,h,d),r(.2,.62,12+y,n-.03,h,d),i(.62,.014,0+y,n-.03,h,d);for(const z of[c*.86,c*p/2,c*(p-.86)])e(a(z,.05,n-.03),a(z,2.3,n-.03),.016,0+y)}r(2.28,2.4,0+y,n),t(2.3,n,12+y),t(2.285,.3,0+y),t(2.275,.25,5+y),i(2.275,.016,0+y,.27);for(const[c,h,d]of[[2.4,2.46,.6],[2.46,2.52,.4],[2.52,2.62,.12]])r(c,h,0+y,d),t(h,d,0+y);t(2.4,n,2+y);const[s,f]=a(1.18,0,n-.16);e([s,f,.05],[s,f,.98],.022,0+y),o(s,f,1.02,.15,.15,.09,12+y),o(s,f,1.07,.17,.17,.018,0+y),e([s,f,1.07],[s-.05,f-.02,1.24],.01,0+y),l(s-.05,f-.02,1.25,.026,13+y)}function e0({rod:o,at:e,hoop:u}){H.forEach((l,a)=>{const i=a<2?0:k,r=a<2?0:p,t=a%2?1:-1,n=$-.045,s=r,f=r+t*P;for(const d of[s+t*.02,f-t*.02])o(e(d,i+.05,n),e(d,i+_-.03,n),.016,l);const[c,h]=[U(s,f),I(s,f)];for(const d of[.06,.92,1.02,_-.04])u(i+d,d===.06?.024:.013,l,n,c,h);for(let d=1;d<5;d++)o(e(s+t*.02,i+1.02,n),e(s+t*P*d/5,i+1.02+.62*w(p/2*(1-d/6)),n),.006,l);o(e(s+t*.07,i+1.06,n-.03),e(s+t*.07,i+1.4,n-.03),.013,l)})}function r0({quad:o,rod:e,curve:u,box:l,bead:a}){const{inner:i}=ring,r=8,{up:t}=lift,n=.66/i,s=96,f=(v,x,m)=>[x*w(v),x*b(v),m],c=(v,x,m,E,L,B,N)=>o(f(v,m,E),f(x,m,E),f(x,L,B),f(v,L,B),N);for(let v=0;v<s;v++){const x=v*A/s,m=(v+1)*A/s;if(c(x,m,i,t-.24,r,t-.24,2),c(x,m,i,t-.24,i,t-.05,3),c(x,m,i-.03,t-.05,i-.03,t,0),c(x,m,i-.03,t-.05,i,t-.05,0),c(x,m,i-.03,t,i+.3,t,1),c(x,m,i-.02,t-.24,i-.02,t-.2,0),c(x,m,i-.02,t-.2,i,t-.2,0),v%2){const[E,L]=f((x+m)/2,i-.012,0);l(E,L,t-.125,.05,.05,.05,0)}}const h=A-2*n,d=i+.09,z=h/22,q=v=>f(n+h*v,d,0);for(const[v,x,m]of[[1,.034,12],[.955,.014,0],[.1,.016,0]])u(110,E=>{const[L,B]=q(E);return[L,B,t+v]},x,m);for(let v=0;v<=22;v++){const[x,m]=q(v/22);if(e([x,m,t],[x,m,t+1.02],.03,0),l(x,m,t+.05,.12,.12,.1,1),a(x,m,t+1.07,.046,0),v%2&&a(x,m,t+1.17,.062,5),v===22)break;for(let N=1;N<6;N++){const[j,S]=q((v+N/6)/22);e([j,S,t+.1],[j,S,t+.95],.009,0)}const E=n+z*(v+.5),L=.56,B=.2;u(12,N=>{const j=E+B/d*b(N*A);return[...f(j,d,0).slice(0,2),t+L+B*w(N*A)]},.01,0)}const F=lift.r+lift.shaft-.03,g=.62;l(0,(F+i+.05)/2,t-.07,2*g,i+.05-F,.14,1),l(0,(F+i)/2,t-.15,2*g-.16,i-F,.05,2);for(const v of V){l(v*(g+.01),(F+i)/2,t-.07,.025,i-F,.15,0),e([v*(g-.02),F+.12,t+1],[v*(g-.02),d,t+1],.024,12),e([v*(g-.02),F+.12,t+.1],[v*(g-.02),d,t+.1],.012,0);for(let x=0;x<5;x++){const m=F+.12+(d-F-.12)*x/5;e([v*(g-.02),m,t],[v*(g-.02),m,t+1],x?.009:.022,0)}}}export const liftModel=o=>{K(o),r0(o)},hoisted=`
uniform vec3 hoist;
vec3 hoisted(vec3 p, int piece) {
  if (piece==1) p.z+=hoist.x;
  else if (piece==6) {
    // The hand turns in the plane of its dial, which faces the middle of the hall.
    const vec2 side=vec2(${b(lift.turn).toFixed(5)},${(-w(lift.turn)).toFixed(5)}), foot=vec2(${(lift.r*w(lift.turn)).toFixed(5)},${(lift.r*b(lift.turn)).toFixed(5)});
    float across=dot(p.xy-foot,side), high=p.z-${T.toFixed(2)}, a=-hoist.x*${(p*.68/lift.up).toFixed(5)}, c=cos(a), s=sin(a);
    p.xy+=side*(across*c-high*s-across);
    p.z=${T.toFixed(2)}+across*s+high*c;
  } else if (piece>1) {
    const vec2 middle=vec2(${lift.x.toFixed(5)},${lift.y.toFixed(5)});
    float a=(piece<4 ? hoist.y : hoist.z)*${(lift.door+.03).toFixed(3)}*((piece&1)==0 ? -1. : 1.), c=cos(a), s=sin(a);
    vec2 q=p.xy-middle;
    p.xy=middle+vec2(q.x*c-q.y*s,q.x*s+q.y*c);
  }
  return p;
}`,cabLight=`{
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
  }`;const C=o=>o.toFixed(4),D=`#version 300 es
layout(location=0) in vec4 point;
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
out vec3 world;
${hoisted}
void main() {
  world=hoisted(point.xyz,int(point.w));
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,O=`#version 300 es
precision highp float;
in vec3 world;
uniform vec4 eye;
uniform float stature;
uniform vec3 hoist;
out vec4 color;
void main() {
  vec3 view=normalize(vec3(eye.xy,stature)-world), side=vec3(world.xy-vec2(${C(lift.x)},${C(lift.y)}),0.);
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
  float close=smoothstep(.2,1.1,length(vec3(eye.xy,stature)-world));
  color=vec4(rgb,cover)*mix(.45,1.,close);
}`;export const liftSources=[D,O];function n0(){const{shaft:o,door:e,tall:u,up:l,top:a,r:i}=lift,r=[],t=(s,f,c)=>{const h=c*w(s),d=i-c*b(s);return[...byLift(h,d),f]},n=(s,f,c,h,d,z=o)=>{const q=Math.ceil(Math.abs(f-s)*8);for(let F=0;F<q;F++){const g=s+(f-s)*F/q,v=s+(f-s)*(F+1)/q,x=[t(g,c,z),t(v,c,z),t(v,h,z),t(g,h,z)];for(const m of[0,1,2,0,2,3])r.push(...x[m],d)}};for(const s of V)n(s*e,s*(p-e),.04,a,0);return n(-e,e,u+.1,a,0),n(p-e,p+e,.04,l-.02,0),n(p-e,p+e,l+u+.1,a,0),[2,3,4,5].forEach((s,f)=>{const c=f<2?0:l,h=f<2?0:p;n(h,h+(f%2?e:-e),c+.06,c+u-.04,s,o-.045)}),new Float32Array(r)}export function liftPass(o,e){const u=W(o,D,O),l=n0(),a=o.createVertexArray(),i=Object.fromEntries(["eye","stature","lift","scale","hoist"].map(r=>[r,o.getUniformLocation(u,r)]));return o.bindVertexArray(a),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,l,o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,4,o.FLOAT,!1,0,0),o.bindVertexArray(null),o.bindBuffer(o.ARRAY_BUFFER,null),o.useProgram(e.program),(r,t,n,s)=>{o.useProgram(u),o.uniform4f(i.eye,...r.slice(0,4)),o.uniform1f(i.stature,r[4]),o.uniform1f(i.lift,n),o.uniform2f(i.scale,...t),o.uniform3f(i.hoist,...s),o.bindVertexArray(a),o.drawArrays(o.TRIANGLES,0,l.length/4),o.bindVertexArray(null),o.useProgram(e.program)}}export function galleryPath(o,e){const u=G(o,e),[l,a]=fromLift(o,e);return u>ring.inner+.42&&u<ring.outer-.55?!0:Math.abs(l)<.3&&a>lift.r-.25&&a<ring.inner+.6}
