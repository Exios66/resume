import{builder as S,stations as q,spine as j}from"./mesh.js?v=a93bda2098";const{sin:h,cos:m,PI:D,hypot:P,min:A,max:T,floor:w,abs:J}=Math,B=D*2,M=e=>{const o=T(0,A(1,e));return o*o*(3-2*o)},L=e=>{const o=T(0,A(1,e));return o*o*o*(o*(6*o-15)+10)};export const swarm=60,chorus=96;const g=.1,I=70;let b;function E(){if(b)return b;const e=Math.round(chorus/g),o=new Float64Array(swarm),t=new Float64Array(swarm),c=new Float64Array(swarm);let r=7;const n=()=>(r=r*16807%2147483647)/2147483647;for(let s=0;s<swarm;s++)o[s]=t[s]=n(),c[s]=.42*(1+.1*(n()+n()-1));b=new Float32Array((e+1)*swarm);for(let s=0;s<=e;s++){const p=s*g;let a=0,l=0;for(let i=0;i<swarm;i++)b[s*swarm+i]=o[i],a+=m(o[i]*B),l+=h(o[i]*B);const d=P(a,l)/swarm,x=Math.atan2(l,a),f=.1*M((p-6)/24);for(let i=0;i<swarm;i++)o[i]+=g*(c[i]+f*d*h(x-o[i]*B))}for(let s=0;s<swarm;s++){const p=b[e*swarm+s],a=t[s]+Math.round(p-t[s]);for(let l=Math.round(I/g);l<=e;l++)b[l*swarm+s]+=(a-p)*M((l*g-I)/(chorus-I))}return b}export function beat(e,o){const t=E(),c=(o%chorus+chorus)%chorus/g,r=A(w(c),t.length/swarm-2),n=t[r*swarm+e],s=n+(t[(r+1)*swarm+e]-n)*(c-r);return s-w(s)}const F=15,W=8.1,k=.3;export function croaks(e){const o=w(e/F),t=e-o*F,c=Math.round(W/k);return o*c+A(c,w(t/k)+1)}export const caller=e=>(e-1)%3;export function puff(e,o){const t=o-w(o/F)*F-e*k,c=w(t/(3*k)),r=t-c*3*k;return t<0||c*3+e>=W/k?0:M(r/.09)*(1-M((r-.12)/.34))}export function train(e){const o=e/52-w(e/52);return L((o-.24)/.07)*(1-L((o-.86)/.09))}const G=e=>[m(e),h(e)];function u(e,o,t,c){const r=o.length;e.loft(o.map((n,s)=>{const p=o[A(r-1,s+1)],a=o[T(0,s-1)],l=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],d=P(...l),[x,f,i]=l.map(z=>z/d),y=P(x,f),v=y>.05?[-f/y,x/y,0]:[0,1,0],C=[f*v[2]-i*v[1],i*v[0]-x*v[2],x*v[1]-f*v[0]];return{c:n.slice(0,3),u:v.map(z=>z*n[3]),v:C.map(z=>z*n[3])}}),t,c)}export function peacock(){const e=S();e.loft(j(q([[-.34,.02,.03,.5],[-.24,.075,.085,.51],[-.06,.125,.135,.52],[.1,.125,.14,.545],[.2,.09,.11,.6],[.25,.03,.05,.64]],17)),16,41),u(e,q([[.17,0,.6,.088],[.235,0,.7,.066],[.245,0,.82,.044],[.235,0,.94,.036],[.25,0,1.03,.036],[.285,0,1.075,.046],[.33,0,1.075,.032],[.35,0,1.068,.014]],22),12,41),u(e,[[.335,0,1.072,.017],[.375,0,1.062,.011],[.405,0,1.04,.002]],7,43);for(const t of[-1,1]){e.ellipsoid([.298,t*.036,1.085],[.01,.006,.01],32,4,7),u(e,[[-.02,t*.06,.44,.04],[-.035,t*.065,.3,.02],[.005,t*.07,.16,.011],[0,t*.07,.02,.011]],7,43);for(const c of[-.5,0,.5])u(e,[[0,t*.07,.022,.01],[.05*m(c),t*.07+.05*h(c),.014,.008],[.1*m(c),t*.07+.1*h(c),.004,.002]],5,43);e.fin([[.16,t*.115,.62],[.02,t*.165,.62],[-.3,t*.1,.55]],[[.12,t*.1,.47],[-.06,t*.15,.45],[-.3,t*.1,.55]],.018,41,7,7)}for(let t=-3;t<=3;t++){const c=t*.17,r=.285-.05*m(c*2)+.02,n=.075*h(c*1.6),s=1.115+.085*m(c);u(e,[[.285,0,1.11,.003],[r,n,s,.002]],3,43),e.ellipsoid([r,n,s+.006],[.01,.01,.012],41,3,5)}const o=Array.from(e.mesh());for(const[t,c,r]of[[0,31,.074],[1,25,.066],[2,18,.058]])for(let n=0;n<c;n++){const s=2*(n+.5)/c-1,p=[0,.3,.62,.76,.9,1].map((a,l)=>[a+10*t,[.006,.03,.042,.95*r,r,.45*r][l]]);for(let a=1;a<p.length;a++)for(const l of[-1,1]){const[d,x]=p[a-1],[f,i]=p[a],y=[[d,s,0],[f,s,0],[f,s,l*i],[d,s,0],[f,s,l*i],[d,s,l*x]];for(const v of y)o.push(...v,42,0,0,1)}}return new Float32Array(o)}export function frog(){const e=S();e.loft(j(q([[-.42,.05,.03,.1],[-.3,.17,.09,.15],[-.05,.25,.17,.23],[.18,.23,.16,.31],[.36,.19,.1,.35],[.46,.1,.045,.345],[.49,.02,.012,.34]],17)),14,44),e.ellipsoid([.26,0,.235],[.15,.15,.1],45,7,12);for(const o of[-1,1]){e.ellipsoid([.285,o*.155,.425],[.062,.05,.058],44,6,9),e.ellipsoid([.305,o*.178,.432],[.04,.034,.04],46,5,8),u(e,[[-.26,o*.15,.17,.08],[-.02,o*.31,.17,.075],[.1,o*.36,.1,.05],[-.14,o*.35,.045,.036],[-.26,o*.33,.03,.024]],8,44);for(const t of[-.35,.05,.45])u(e,[[-.24,o*.33,.026,.018],[-.24+.2*m(t),o*(.33+.2*h(t)),.016,.012],[-.24+.24*m(t),o*(.33+.24*h(t)),.018,.024]],5,44);u(e,[[.2,o*.19,.22,.055],[.25,o*.27,.13,.036],[.29,o*.24,.03,.026]],7,44);for(const t of[-.5,.1,.7])u(e,[[.29,o*.24,.026,.016],[.29+.11*m(t),o*(.24+.11*h(t)),.014,.011],[.29+.14*m(t),o*(.24+.14*h(t)),.016,.021]],5,44)}return e.mesh()}export function moonMoth(){const e=S();e.loft(j(q([[-.3,.03,.03,0],[-.16,.075,.07,0],[.02,.08,.085,.01],[.16,.075,.08,.015],[.25,.05,.05,.01],[.29,.008,.01,0]],12)),9,48);for(const c of[-1,1])e.fin([[.24,c*.03,.03],[.36,c*.09,.05],[.42,c*.2,.05]],[[.21,c*.04,.03],[.27,c*.12,.05],[.42,c*.2,.05]],.004,48,4,5,G);const o=Array.from(e.mesh()),t=[[[.06,.03],[.22,.05],[.42,.36],[.52,.7],[.5,.98],[.36,.86],[.1,.72],[-.06,.42],[-.04,.05]],[[-.02,.04],[-.02,.4],[-.16,.58],[-.36,.56],[-.52,.42],[-.78,.36],[-1.06,.44],[-1.26,.5],[-1.3,.4],[-1.1,.32],[-.8,.22],[-.56,.2],[-.38,.1],[-.16,.03]]];for(const c of[-1,1])for(const[r,...n]of t)for(let s=0;s<n.length-1;s++)for(const[p,a]of[r,n[s],n[s+1]])o.push(p,c*a,0,47,0,0,1);return new Float32Array(o)}export const lights=[[-2.11,5.84,.95],[2.11,3.16,.95],[-2.2,12.7,.95],[2.2,16.1,.95],[-3.35,23.1,.6]],bearing=`
// A feather of the train: shut, it trails behind; raised, it stands in a fan that leans forward a little.
void feather(inout vec3 p, inout vec3 n, float open, float t) {
  float row=floor(p.x*.1), u=p.x-10.*row, a=p.y, reach=(row<.5 ? 1.34 : row<1.5 ? .98 : .66)*(1.-.10*a*a);
  float fan=a*(1.86-.10*row), shiver=.012*open*sin(t*31.+a*19.+row*2.);
  vec3 up=vec3(-.20+.05*row,sin(fan+shiver),cos(fan+shiver));
  vec3 back=vec3(-1.,a*(.13+.05*row),-.27+.035*row+.02*sin(a*40.));
  vec3 d=normalize(mix(back,up,open)), face=normalize(mix(vec3(-.25,0.,1.),vec3(1.,0.,.22),open));
  vec3 s=normalize(cross(face,d));
  vec3 root=vec3(-.27,.05*a,.545)+vec3(.0,0.,.035)*row;
  p=root+d*u*reach+s*p.z*mix(.62,1.,open)+face*(open*.16*u*u+.012*row);
  p.z=max(p.z,.02+.01*row);
  n=normalize(face-d*.25*u*open);
}`,plumage=`
// An eye-spot in a peacock's train: each ring is a thin film of its own thickness, so its colour slides
// toward blue as it is seen more aslant.
vec4 ocellus(vec3 q, float aslant) {
  float row=floor(q.x*.1), t=q.x-10.*row, across=q.z;
  float wide=row<.5 ? .074 : row<1.5 ? .066 : .058, reach=row<.5 ? 1.34 : row<1.5 ? .98 : .66;
  vec2 e=vec2((t-.875)*reach,across)/wide;
  float r=length(e*vec2(.78,1.)), quill=(1.-smoothstep(.002,.0045,abs(across)));
  // Loose barbs below the eye, close-set around it.
  float barb=fract((t*reach-abs(across)*1.35)*46.), closeSet=(1.-smoothstep(1.02,1.35,r));
  float solid=max(closeSet,max(quill,step(barb,.62)*step(abs(across),.012+.055*t)));
  float slide=.30*aslant;
  vec3 c=mix(vec3(.20,.42,.10),vec3(.58,.46,.13),.5+.5*sin(t*reach*26.+abs(across)*30.));
  c=mix(c,vec3(.10,.52,.34),slide*1.6);
  vec3 bronze=mix(vec3(.62,.30,.09),vec3(.34,.46,.12),slide*2.), teal=mix(vec3(.02,.60,.62),vec3(.05,.34,.86),slide*2.2), dark=mix(vec3(.05,.03,.36),vec3(.16,.02,.34),slide*2.);
  c=mix(c,vec3(.50,.62,.16),(1.-smoothstep(1.04,1.12,r))); c=mix(c,bronze,(1.-smoothstep(.86,.93,r))); c=mix(c,teal,(1.-smoothstep(.53,.60,r)));
  // The dark heart has a notch at its foot.
  c=mix(c,dark,(1.-smoothstep(.30,.36,length((e-vec2(.06,0.))*vec2(.9,1.))+.22*(1.-smoothstep(-.35,.0,e.x))*(1.-smoothstep(.0,.22,abs(e.y))))));
  c=mix(c,vec3(.72,.62,.42),quill*step(r,3.)*(smoothstep(.5,.8,r)));
  return vec4(c,solid);
}
// A blue neck, a scaled bronze-green back and barred wings.
vec3 peacockSkin(vec3 p, float aslant) {
  vec2 g=vec2(p.x*24.,p.y*26.);
  g.x+=.5*mod(floor(g.y),2.);
  float scale1=(1.-smoothstep(.30,.52,length(fract(g)-.5)));
  vec3 neck=mix(vec3(.01,.20,.78),vec3(.02,.62,.74),smoothstep(.15,.75,aslant)), back=mix(vec3(.06,.34,.16),vec3(.52,.50,.12),scale1);
  vec3 c=mix(back,neck,smoothstep(.10,.22,p.x+.35*max(0.,p.z-.6)));
  float wing=smoothstep(.115,.13,abs(p.y))*step(p.z,.63)*step(p.x,.13);
  c=mix(c,mix(vec3(.10,.08,.07),vec3(.72,.62,.46),step(.5,fract((p.x*.8+p.z)*17.+.25*sin(p.x*60.)))),wing);
  // Bare white skin above and below the eye.
  float cheek=max((1.-smoothstep(.012,.020,length((p.xz-vec2(.292,1.108))*vec2(.6,1.6)))),(1.-smoothstep(.014,.022,length((p.xz-vec2(.300,1.060))*vec2(.7,1.3)))));
  return mix(c,vec3(.93,.93,.88),cheek*step(.012,abs(p.y)));
}
vec3 frogSkin(vec3 p, int who) {
  float under=(1.-smoothstep(.08,.20,p.z+.12*abs(p.y))), mask=(1.-smoothstep(.015,.035,abs(p.z-.36+.25*(.30-p.x))))*step(.12,abs(p.y))*step(p.x,.44);
  vec3 c=mix(who==1 ? vec3(.46,.54,.20) : vec3(.26,.66,.16),vec3(.93,.90,.72),under);
  c*=.80+.34*noise(p.xy*17.+float(who)*9.);
  return mix(c,vec3(.16,.09,.05),mask*.9);
}
// Pale green, a maroon edge to the fore wing, a soft eye on each wing, and scales that fade to the tails.
vec3 moonWing(vec2 p, out float thin1) {
  vec3 c=mix(vec3(.62,.92,.66),vec3(.86,.98,.80),smoothstep(.1,.9,length(p)));
  float vein=(1.-smoothstep(.03,.10,abs(fract(atan(p.x+.05,p.y+.02)*3.4)-.5)));
  c*=1.-.13*vein;
  c=mix(c,vec3(.95,.85,.60),.6*(1.-smoothstep(-1.2,-.7,p.x)));
  // The leading edge runs from the shoulder to the wing tip.
  c=mix(c,vec3(.42,.10,.22),(1.-smoothstep(.03,.055,abs(p.x-(.20+.42*p.y-.10*p.y*p.y))))*step(.0,p.x)*step(p.y,.95));
  for (int k=0;k<2;k++) {
    float d=length(p-(k==0 ? vec2(.22,.52) : vec2(-.24,.34)));
    c=mix(c,vec3(.30,.08,.16),(1.-smoothstep(.06,.075,d))); c=mix(c,vec3(.98,.86,.40),(1.-smoothstep(.042,.055,d))); c=mix(c,vec3(.75,.95,.95),(1.-smoothstep(.014,.024,d)));
  }
  thin1=.55;
  return c;
}`;
