import{compile as X}from"./render-passes.js?v=18b5862ddc";const{sin:k,cos:L}=Math;export const helm={x:-1.12,y:4.05,turn:-.42,clear:.66,z:1.17};const[w,P]=[k(helm.turn),L(helm.turn)],A=[.235,.176],M=.205;helm.screen=[helm.x-M*w,helm.y-M*P,helm.z],helm.keys={x:helm.x-1.12*w,y:helm.y-1.12*P,face:helm.turn};export function helmModel({box:e,quad:t,rod:s}){e(0,0,.045,.5,.44,.07,12),e(0,0,.42,.27,.25,.72,12),e(0,0,.12,.31,.29,.03,0),e(0,0,.74,.31,.29,.03,0),e(0,-.04,.8,.76,.6,.045,12),e(0,-.343,.8,.78,.012,.06,0);for(const r of[-1,1])e(r*.384,-.04,.8,.012,.6,.06,0);e(0,-.255,.835,.44,.13,.026,2);for(let r=0;r<4;r++)for(let y=0;y<12;y++)e(-.187+y*.034,-.297+r*.028,.852,.026,.02,.012,10);e(0,.02,.852,.36,.3,.06,2);const i=-.17,o=.315,f=.885,l=1.43,v=.27,c=.18,n=.97,p=1.34,h=[[-o,i,f],[o,i,f],[o,i,l],[-o,i,l]],E=h.map(([r,,y])=>[r,.03,y]),m=[[-c,v,n],[c,v,n],[c,v,p],[-c,v,p]];for(const[r,y]of[[h,E],[E,m]])for(let R=0;R<4;R++)t(r[R],r[(R+1)%4],y[(R+1)%4],y[R],10);t(...m,10),t(...h,2);const[u,a]=A,d=helm.z,T=-.195;e(0,T,d+a+.035,2*o,.05,.08,10),e(0,T,(f+d-a)/2,2*o,.05,d-a-f,10);for(const r of[-1,1])e(r*(u+o)/2,T,d,o-u,.05,2*a+.01,10);e(0,-.07,l,2*o-.03,.19,.012,2),t([-.29,.03,l+.004],[.29,.03,l+.004],[.165,.265,p+.006],[-.165,.265,p+.006],2),e(-.235,T-.026,.935,.022,.008,.012,4),e(.14,T-.026,.935,.17,.006,.012,2);for(let r=0;r<5;r++)e(0,-.08+r*.035,l+.003,.34,.012,.008,2);s([.2,.24,1],[.2,.1,.05],.012,2)}const S={width:320,height:240},b=(e,t,s)=>Math.sin(e*.021+t*.9-s*.9)*.62+Math.sin(e*.047-t*1.7+s*1.25)*.28+Math.sin(e*.011+t*.37+s*.5)*.5;export function sea(e,t,s){const{width:i,height:o}=S,f=84,l=13,v=e.createLinearGradient(0,0,0,f+30);v.addColorStop(0,"#020a16"),v.addColorStop(1,"#0d4a66"),e.fillStyle=v,e.fillRect(0,0,i,o);for(let c=0;c<l;c++){const n=((c+1)/l)**1.6,p=f+n*(o-f+6),h=2+12*n,E=.35+.9*n,m=u=>p-h*b((u-i/2)/E+400,c,t);c===6&&$(e,i*.5+46*Math.sin(t*.07),m,t),e.beginPath(),e.moveTo(-4,m(-4));for(let u=4;u<=i+4;u+=8)e.lineTo(u,m(u));e.strokeStyle="hsl("+(196-14*n)+" 85% "+(38+34*n)+"%)",e.lineWidth=1+1.8*n,e.lineTo(i+4,o+20),e.lineTo(-4,o+20),e.closePath(),e.fillStyle="hsl("+(205-8*n)+" 82% "+(9+9*n)+"%)",e.fill(),e.stroke()}e.textAlign="center",e.textBaseline="middle",e.font="900 29px Arial, Helvetica, sans-serif",e.fillStyle="#e6fbff",e.fillText("WAVE LAB",i/2,34),e.font="700 14px monospace",e.fillStyle="#7fe3f5",(s||t%2.4<1.7)&&e.fillText(s?"under way":"press to set sail",i/2,60)}function $(e,t,s,i){e.save(),e.translate(t,(s(t-16)+s(t+16))/2+2),e.rotate(Math.atan2(s(t+16)-s(t-16),32)*.7+.02*Math.sin(i*1.3)),e.fillStyle="#f2643d",e.beginPath(),e.moveTo(-31,-10),e.lineTo(35,-10),e.lineTo(27,5),e.lineTo(-27,5),e.closePath(),e.fill(),e.fillStyle="#f7f3e6",e.fillRect(-26,-27,13,17),["#ffc857","#5fd0c5","#e98ab8","#ffc857"].forEach((o,f)=>{e.fillStyle=o,e.fillRect(-10+f*10,-18,9,8)}),e.restore()}const _=e=>e.toFixed(4),z=e=>"vec3("+e.map(_).join()+")",U=`#version 300 es
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
out vec2 uv;
out float dist;
void main() {
  uv=vec2(gl_VertexID%2,gl_VertexID/2);
  vec3 at=${z(helm.screen)}+vec3(${_(P*A[0])},${_(-w*A[0])},0.)*(uv.x*2.-1.)+vec3(0.,0.,${_(A[1])})*(uv.y*2.-1.);
  vec2 delta=at.xy-eye.xy;
  float z=dot(delta,eye.zw);
  dist=z;
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),at.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,D=`#version 300 es
precision highp float;
uniform sampler2D screen;
in vec2 uv;
in float dist;
out vec4 color;
void main() {
  vec2 s=uv*2.-1.;
  // The tube bulges: its picture draws in toward the corners.
  s*=1.+.035*dot(s.yx,s.yx);
  vec3 picture=texture(screen,vec2(.5+.5*s.x,.5-.5*s.y)).rgb;
  float lines=uv.y*120., scan=1.-.16*(.5+.5*cos(lines*6.2832))*(1.-smoothstep(.25,.6,fwidth(lines)));
  vec2 rim=1.-smoothstep(.93,1.01,abs(s));
  // Its glass gives back a little of the evening above the sea.
  float sheen=.05*smoothstep(.2,1.,uv.y-.35*uv.x);
  vec3 rgb=(vec3(.004,.030,.045)+picture*1.12)*scan*rim.x*rim.y+vec3(.55,.80,1.)*sheen;
  color=vec4(rgb,.34*dot(picture,vec3(.3,.5,.2))*rim.x*rim.y*(1.-smoothstep(5.,16.,dist)));
}`;export const helmSources=[U,D],helmLight=`{
    vec3 to=${z(helm.screen)}-world;
    float far=dot(to,to), before=dot(to.xy,vec2(${_(w)},${_(P)}));
    rgb+=base*vec3(.16,.75,1.)*max(0.,.2+dot(n,to*inversesqrt(far)))*smoothstep(-.02,.12,before)*.055/(.05+far);
  }`;const I=19;export function helmPass(e,t){const s=X(e,U,D),i=e.createVertexArray(),o=document.createElement("canvas"),f=o.getContext("2d");Object.assign(o,S);const[l,v,c,n,p]=["eye","stature","lift","scale","screen"].map(a=>e.getUniformLocation(s,a));let h,E,m=!1;e.useProgram(s),e.uniform1i(p,I),e.useProgram(t.program);function u(a){if(e.activeTexture(e.TEXTURE0+I),!h){h=e.createTexture(),e.bindTexture(e.TEXTURE_2D,h);for(const T of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,T,e.CLAMP_TO_EDGE);e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR)}e.bindTexture(e.TEXTURE_2D,h);const d=Math.floor(a*15)*2+m;E!==d&&(sea(f,a,m),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,o),e.generateMipmap(e.TEXTURE_2D),E=d),e.activeTexture(e.TEXTURE0)}return{wake(a){m=a},draw(a,d,T,r){u(a),e.useProgram(s),e.uniform4f(l,...d.slice(0,4)),e.uniform1f(v,d[4]),e.uniform1f(c,r),e.uniform2f(n,...T),e.bindVertexArray(i),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.bindVertexArray(null),e.useProgram(t.program)}}}
