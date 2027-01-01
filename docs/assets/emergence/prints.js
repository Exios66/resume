import{compile as O}from"./render-passes.js?v=d8f84de2c0";import{typefaces as G}from"./lettering.js?v=dff1eba656";const{sin:x,cos:h,ceil:D,min:w,max:C}=Math,F=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec4 leaf;
layout(location=2) in vec3 pool;
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
out vec2 uv;
out vec2 lamp;
out vec3 spread;
void main() {
  spread=pool;
  uv=leaf.xy;
  lamp=leaf.zw;
  vec2 delta=point.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),point.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,W=`#version 300 es
precision highp float;
in vec2 uv;
in vec2 lamp;
in vec3 spread;
uniform sampler2D sheet;
uniform vec3 tint;
out vec4 color;
void main() {
  // A little sharper than the default, which suits lettering.
  vec4 ink=texture(sheet,uv,-.45);
  // What is cut out of a print is not there at all, so a lit sign can stand on a pole or hang in the air.
  if (ink.a<.45) discard;
  vec3 rgb=ink.rgb/ink.a;
  // The lamp over a print pools on its upper half and falls off toward the corners.
  float lit=lamp.x*(1.+spread.z*(.10-.50*dot(spread.xy*vec2(.8,.7)-vec2(0.,.4),spread.xy*vec2(.8,.7)-vec2(0.,.4))));
  color=vec4(rgb*mix(tint*lit,vec3(max(lamp.x,1.)),min(1.,lamp.y*1.4)),lamp.y*max(rgb.r,max(rgb.g,rgb.b)));
}`,y=8;export function arranged(e,o=4096,n=1100){for(let d=n;;d*=.94){const i=e.map((u,f)=>({i:f,w:D(u.w*(u.fine??1)*d),h:D(u.h*(u.fine??1)*d)})),s=[];let m=y,E=y,c=0;for(const{i:u,w:f,h:A}of[...i].sort((U,t)=>t.h-U.h))m+f+y>o&&(m=y,E+=c+y,c=0),s[u]={x:m,y:E,w:f,h:A},m+=f+y,c=C(c,A);if(E+c+y<=o&&i.every(({w:u})=>u+2*y<=o))return Object.assign(s,{high:E+c+y})}}export function onto({at:e,face:o,lean:n=0}){const d=[-h(o),x(o),0],i=[-x(o)*x(n),-h(o)*x(n),h(n)],s=[x(o)*h(n),h(o)*h(n),x(n)];return(m,E,c=0)=>e.map((u,f)=>u+m*d[f]+E*i[f]+c*s[f])}export function corners(e){const o=onto(e),{w:n,h:d}=e;return[[-1,1],[1,1],[-1,-1],[1,-1]].map(([i,s])=>o(i*n/2,s*d/2))}export function printPass(e,o,n,d=()=>{}){const i=w(e.getParameter(e.MAX_TEXTURE_SIZE),w(innerWidth,innerHeight)*w(2,devicePixelRatio)<1e3?2048:4096),s=O(e,F,W),m=new Map,E=Object.fromEntries(["eye","stature","lift","scale","tint","sheet"].map(t=>[t,e.getUniformLocation(s,t)])),c=e.getExtension("EXT_texture_filter_anisotropic");e.useProgram(s),e.uniform1i(E.sheet,0),e.useProgram(o.program);let u=!1;function f(t,{w:r,h:a}){const p=Object.assign(document.createElement("canvas"),{width:r,height:a}),T=p.getContext("2d");return T.scale(r/1e3,r/1e3),T.textBaseline="alphabetic",t.draw(T,1e3,1e3*t.h/t.w),p}function A(t,r){e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texSubImage2D(e.TEXTURE_2D,0,r.x,r.y,e.RGBA,e.UNSIGNED_BYTE,t),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1)}function U(t){const{prints:r}=n[t],a=arranged(r,i),p=[],T=e.createTexture(),_=e.createVertexArray();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,T),e.texStorage2D(e.TEXTURE_2D,8,e.RGBA8,i,a.high),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),c&&e.texParameterf(e.TEXTURE_2D,c.TEXTURE_MAX_ANISOTROPY_EXT,w(16,e.getParameter(c.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),r.forEach((P,b)=>{const R=a[b],M=corners(P),{light:L=1,glow:I=0,fall:S=.3}=P;A(f(P,R),R);const z=[R.x+.5,R.x+R.w-.5].map(v=>v/i),B=[R.y+.5,R.y+R.h-.5].map(v=>v/a.high),N=v=>[...M[v],z[v%2],B[v>>1],L,I,v%2?1:-1,v<2?1:-1,S];for(const v of[0,2,1,1,2,3])p.push(...N(v))}),e.generateMipmap(e.TEXTURE_2D),e.bindVertexArray(_),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(p),e.STATIC_DRAW);for(const[P,b,R]of[[0,3,0],[1,4,12],[2,3,28]])e.enableVertexAttribArray(P),e.vertexAttribPointer(P,b,e.FLOAT,!1,40,R);e.bindVertexArray(null);const X={texture:T,vao:_,spots:a,count:6*r.length};return m.set(t,X),u||G().then(()=>{u=!0,!e.isContextLost()&&(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,T),r.forEach((P,b)=>A(f(P,a[b]),a[b])),e.generateMipmap(e.TEXTURE_2D),d())}),X}return{draw({room:t,camera:r,zoom:a,lift:p}){if(!n[t])return;const{texture:T,vao:_,count:X}=m.get(t)??U(t);e.useProgram(s),e.uniform4f(E.eye,...r.slice(0,4)),e.uniform1f(E.stature,r[4]),e.uniform1f(E.lift,p),e.uniform2f(E.scale,...a),e.uniform3f(E.tint,...n[t].tint),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,T),e.bindVertexArray(_),e.drawArrays(e.TRIANGLES,0,X),e.bindVertexArray(null),e.useProgram(o.program)},redraw(t,r,a){const{prints:p}=n[t],T=p.findIndex(X=>X.name===r),_=m.get(t);p[T].draw=a,_&&(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,_.texture),A(f(p[T],_.spots[T]),_.spots[T]),e.generateMipmap(e.TEXTURE_2D))}}}export function hitsPrint(e,o,n){const{at:d,face:i,lean:s=0,w:m,h:E}=e,c=(r,a)=>r.reduce((p,T,_)=>p+T*a[_],0),u=[x(i)*h(s),h(i)*h(s),x(s)],f=c(u,n);if(f>=-1e-5)return!1;const A=o.map((r,a)=>r-d[a]),U=-c(u,A)/f;if(U<=0||U>7)return!1;const t=A.map((r,a)=>r+U*n[a]);return Math.abs(c(t,[-h(i),x(i),0]))<=m/2&&Math.abs(c(t,[-x(i)*x(s),-h(i)*x(s),h(s)]))<=E/2}
