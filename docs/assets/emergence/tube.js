import{compile as z}from"./render-passes.js?v=7a6e15e7db";const{sin:c,cos:T}=Math,w=`#version 300 es
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
uniform vec3 middle, across, rise;
out vec2 uv;
out float dist;
void main() {
  uv=vec2(gl_VertexID%2,gl_VertexID/2);
  vec3 at=middle+across*(uv.x*2.-1.)+rise*(uv.y*2.-1.);
  vec2 delta=at.xy-eye.xy;
  float z=dot(delta,eye.zw);
  dist=z;
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),at.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,_=`#version 300 es
precision highp float;
uniform sampler2D screen;
uniform vec3 dark;
uniform float rows;
in vec2 uv;
in float dist;
out vec4 color;
void main() {
  vec2 s=uv*2.-1.;
  // The tube bulges: its picture draws in toward the corners.
  s*=1.+.035*dot(s.yx,s.yx);
  vec3 picture=texture(screen,vec2(.5+.5*s.x,.5-.5*s.y)).rgb;
  float lines=uv.y*rows, scan=1.-.16*(.5+.5*cos(lines*6.2832))*(1.-smoothstep(.25,.6,fwidth(lines)));
  vec2 rim=1.-smoothstep(.93,1.01,abs(s));
  // Its glass gives back a little of the room.
  float sheen=.05*smoothstep(.2,1.,uv.y-.35*uv.x);
  vec3 rgb=(dark+picture*1.12)*scan*rim.x*rim.y+vec3(.55,.80,1.)*sheen;
  color=vec4(rgb,.34*dot(picture,vec3(.3,.5,.2))*rim.x*rim.y*(1.-smoothstep(5.,16.,dist)));
}`;export const tubeSources=[w,_];const x=e=>e.toFixed(4),b=e=>"vec3("+e.map(x).join()+")";export const tubeLight=({at:e,turn:i,light:n})=>`{
    vec3 to=${b(e)}-world;
    float far=dot(to,to), before=dot(to.xy,vec2(${x(c(i))},${x(T(i))}));
    rgb+=base*${b(n)}*max(0.,.2+dot(n,to*inversesqrt(far)))*smoothstep(-.02,.12,before)*.055/(.05+far);
  }`;const R=19;export function tubePass(e,i,n){const u=z(e,w,_),P=e.createVertexArray(),f={},o=Object.fromEntries(["eye","stature","lift","scale","screen","middle","across","rise","dark","rows"].map(t=>[t,e.getUniformLocation(u,t)]));e.useProgram(u),e.uniform1i(o.screen,R),e.useProgram(i.program);function A(t){const s=Object.assign(document.createElement("canvas"),n[t].setting),r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r);for(const a of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,a,e.CLAMP_TO_EDGE);return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),{sheet:s,page:s.getContext("2d"),texture:r,awake:!1}}function U(t,s){e.activeTexture(e.TEXTURE0+R);const r=f[t]??=A(t);e.bindTexture(e.TEXTURE_2D,r.texture);const a=Math.floor(s*15)*2+r.awake;r.shown!==a&&(n[t].show(r.page,s,r.awake),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r.sheet),e.generateMipmap(e.TEXTURE_2D),r.shown=a),e.activeTexture(e.TEXTURE0)}return{wake(t,s){f[t]&&(f[t].awake=s)},draw(t,s,r,a,D){const m=n[t];if(!m)return;U(t,s);const{turn:E,glass:[p,v],lean:d=0,light:I,setting:X}=m,h=c(E),y=T(E);e.useProgram(u),e.uniform4f(o.eye,...r.slice(0,4)),e.uniform1f(o.stature,r[4]),e.uniform1f(o.lift,D),e.uniform2f(o.scale,...a),e.uniform3f(o.middle,...m.at),e.uniform3f(o.across,y*p,-h*p,0),e.uniform3f(o.rise,h*c(d)*v,y*c(d)*v,T(d)*v),e.uniform3f(o.dark,...I.map(k=>k*.04)),e.uniform1f(o.rows,X.height/2),e.bindVertexArray(P),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.bindVertexArray(null),e.useProgram(i.program)}}}
