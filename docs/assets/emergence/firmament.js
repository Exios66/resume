import{compile as ye}from"./render-passes.js?v=1b2231f693";import{museumZone as be}from"./clock.js?v=7834006b44";import{entrance as ge}from"./bays.js?v=fdb1d84f5f";const{sin:R,cos:T,PI:L,log2:Se,max:de,min:te,hypot:ue}=Math,y=L/180,U=2*L;export const vistaUnit=20,galaxyUnit=21,namesUnit=22,overheadUnit=26,places={0:{vista:"observatory",lat:-72.01,hour:17.25,from:"Queen Maud Land in Antarctica, on a midwinter night",night:1.15,river:1.5,faint:!0,top:[.006,.009,.026],middle:[.012,.02,.052],low:[.05,.082,.105],glow:[262,60,[.085,.06,.03]],under:"clouds",drop:60,line:[1,.76,.42]},1:{vista:"airfield",lat:43.07,hour:6.4,from:"Madison, Wisconsin, on a clear January night",night:1,river:.42,top:[.01,.018,.056],middle:[.022,.046,.118],low:[.085,.135,.225],glow:[18,70,[.34,.2,.105]],under:"land",drop:4,line:[.62,.8,1],moon:{bearing:12.99,high:31.08,r:2.1,lit:.9,side:.6}},2:{vista:"grove",lat:35.6,hour:19.6,from:"the Great Smoky Mountains, on an August night",night:.95,river:.95,top:[.024,.01,.056],middle:[.078,.022,.104],low:[.235,.056,.18],glow:[348,80,[.26,.05,.085]],under:"water",drop:5,line:[1,.68,.86]},3:{vista:"fjord",lat:68.2,hour:4.2,from:"the Lofoten Islands in Norway, on a December night",night:1,river:.42,aurora:!0,top:[.006,.024,.052],middle:[.01,.062,.092],low:[.05,.185,.2],glow:[2,46,[.13,.24,.2]],under:"water",drop:3,line:[.62,1,.9],moon:{bearing:7,high:15.5,r:2.7,lit:.3,side:-2}},4:{vista:"metropolis",lat:40.71,hour:21.2,from:"New York, at dusk in October",night:.8,river:0,top:[.032,.022,.098],middle:[.18,.052,.19],low:[.74,.255,.17],glow:[352,74,[.62,.3,.06]],under:"water",drop:9,line:[1,.8,.66],moon:{bearing:24,high:24.6,r:2.5,lit:.25,side:-2.2}},5:{vista:"lattice",lat:-33.87,hour:12.9,from:"Sydney, on a night in May",night:.95,river:.75,grid:!0,top:[.004,.014,.024],middle:[.006,.038,.05],low:[.014,.125,.13],glow:[0,60,[.02,.17,.16]],under:"water",drop:7,line:[.5,1,.92]},7:{vista:"garden",lat:35.01,hour:12.4,from:"Kyoto, late on a night in April",night:.95,river:.3,top:[.008,.026,.048],middle:[.016,.068,.092],low:[.105,.225,.205],glow:[16,64,[.17,.2,.12]],under:"water",drop:2.6,line:[.9,.96,.74],moon:{bearing:327,high:47,r:2.2,lit:.94,side:.6},centre:[0,9]},8:{vista:"oldtown",lat:50.09,hour:.4,from:"Prague, on an October night",night:1,river:.6,top:[.013,.013,.054],middle:[.042,.034,.124],low:[.175,.105,.225],glow:[5,74,[.4,.17,.085]],under:"water",drop:10,line:[1,.82,.55]},[ge]:{vista:"forecourt",lat:43.07,tonight:!0,from:"Madison, Wisconsin, at ten this evening",night:1.05,river:.95,top:[.007,.013,.042],middle:[.016,.031,.088],low:[.07,.098,.18],glow:[0,84,[.27,.15,.095]],under:"land",drop:3,line:[1,.8,.5]},dome:{vista:"highland",lat:46.55,hour:19.4,from:"the Engadine in Switzerland, an hour after sunset in September",night:0,river:.55,top:[.005,.008,.03],middle:[.026,.022,.082],low:[.27,.098,.175],glow:[8,80,[.5,.2,.085]],under:"land",drop:0,line:[1,.8,.6]},skylight:{vista:"forecourt",lat:48.8,hour:20.3,from:"Versailles, on a clear night in August",night:1,river:1.05,faint:!0,top:[.01,.018,.05],middle:[.02,.038,.092],low:[.07,.1,.18],glow:[0,60,[.05,.05,.06]],under:"land",drop:3,line:[.7,.82,1]}},nightOver=e=>({9:"skylight",11:"dome",12:"skylight"})[e]??(e in places?e:void 0),overhead={wide:2560,high:968,aside:34},throughGlass=`
uniform sampler2D overhead;
vec3 aloft(vec3 d, float pixel) {
  d=normalize(d);
  return textureLod(overhead,vec2(atan(max(d.z,1e-3),d.y)*${(1/L).toFixed(6)},.5-asin(clamp(d.x,-1.,1.))*${(90/L/overhead.aside).toFixed(6)}),max(0.,log2(pixel*${(overhead.wide/L).toFixed(3)}))).rgb;
}`,windows={behind:2.6,size:12.4,low:-1.6,horizon:2.35,rooms:[0,1,2,3,4,5],pixels:896},openAir=e=>e in places,siderealHour=(e,o)=>((18.697374558+24.06570982441908*(e/864e5-10957.5)+o/15)%24+24)%24;const Ae=new Intl.DateTimeFormat("en-US",{timeZone:be,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"}),re=e=>{const o=Object.fromEntries(Ae.formatToParts(e).map(({type:r,value:a})=>[r,+a]));return Date.UTC(o.year,o.month-1,o.day,o.hour,o.minute,o.second)};export function thisEvening(e=Date.now()){const o=Math.floor(e/1e3)*1e3,r=Math.floor(re(o)/864e5)*864e5+22*36e5,a=o+r-re(o);return a+r-re(a)}const Te=e=>e.tonight?siderealHour(thisEvening(),-89.4):e.hour,Ee=U/7200;export function turnedSky(e,o,r=0){const a=o*U/24+r*Ee,c=e*y,p=R(a),f=T(a),x=R(c),g=T(c);return[-p,f,0,-f*x,-p*x,g,f*g,p*g,x]}export const skyOver=(e,o=0)=>turnedSky(places[e].lat,Te(places[e]),o),apply=(e,[o,r,a])=>[e[0]*o+e[1]*r+e[2]*a,e[3]*o+e[4]*r+e[5]*a,e[6]*o+e[7]*r+e[8]*a];const S=[-.0548755604,-.8734370902,-.4838350155,.4941094279,-.44482963,.7469822445,-.867666149,-.1980763734,.4559837762];function Re(e){const o=[];for(let r=0;r<3;r++)for(let a=0;a<3;a++)o.push(S[3*a]*e[3*r]+S[3*a+1]*e[3*r+1]+S[3*a+2]*e[3*r+2]);return o}export const strips={wide:4096,high:1152,clouds:[0,256,40],far:[256,384,34],near:[640,256,22.5],gutter:8};const s=e=>Number(e).toFixed(5),B=e=>"vec3("+e.map(s).join(",")+")",oe=([e,o,r])=>"vec3("+[e/strips.high,o/strips.high,r*y].map(s).join(",")+")",ne=(e,o)=>[R(e*y)*T(o*y),T(e*y)*T(o*y),R(o*y)];export const moonOver=e=>B(ne(places[e].moon.bearing,places[e].moon.high));const ae=e=>`
uniform sampler2D vista;
uniform vec4 vantage;
uniform float pixel, drifting;
const vec3 cloudStrip=${oe(strips.clouds)}, farStrip=${oe(strips.far)}, nearStrip=${oe(strips.near)};
vec4 stripAt(vec3 which, float turn, float up, float finer) {
  float k=max(0.,log2(pixel*finer*${s(strips.wide/U)})), v=up/which.z, edge=.5*exp2(ceil(k))/${s(strips.high)};
  if (v>1.) return vec4(0.);
  float x=fract(turn), row=0.;
  if (finer>1.) { row=step(.5,x); x=(${s(strips.gutter)}+(x*2.-row)*${s(strips.wide-2*strips.gutter)})/${s(strips.wide)}; }
  return textureLod(vista,vec2(x,which.x+which.y*row+clamp((1.-v)*which.y,edge,which.y-edge)),k);
}
// A layer of the horizon stands in a ring round the room, so it shifts as the visitor walks. Gives its bearing and height.
vec2 ringed(vec3 d, float r) {
  vec2 e=vantage.xy-vec2(${s(e.centre?.[0]??0)},${s(e.centre?.[1]??0)});
  float a=max(dot(d.xy,d.xy),1e-6), b=dot(e,d.xy), t=(sqrt(max(0.,b*b-a*(dot(e,e)-r*r)))-b)/a;
  vec2 at=e+d.xy*t;
  float z=vantage.z+${s(e.drop)}+d.z*t, high=atan(abs(z)-${s(e.drop)}*step(0.,z)*min(1.,40./r),r);
  return vec2(atan(at.x,at.y)*${s(1/U)},max(0.,high));
}
vec4 farBy(vec3 d) { vec2 p=ringed(d,900.); return stripAt(farStrip,p.x,p.y,1.); }
vec4 nearBy(vec3 d) { vec2 p=ringed(d,58.); return stripAt(nearStrip,p.x,p.y,2.); }
vec4 cloudsBy(vec3 d) { return stripAt(cloudStrip,atan(d.x,d.y)*${s(1/U)}+drifting,asin(clamp(d.z,0.,1.)),1.); }`,_e=({bearing:e,high:o,r,lit:a,side:c},p)=>{const f=ne(e,o),x=[T(e*y),-R(e*y),0],g=[-R(o*y)*R(e*y),-R(o*y)*T(e*y),T(o*y)],u=Math.acos(1-2*a),I=[R(u)*R(c),R(u)*T(c)*.55,-T(u)];return`
  {
    const vec3 m=${B(f)};
    float near=acos(clamp(dot(d,m),-1.,1.)), r=${s(r*y)};
    rgb+=vec3(1.,.90,.72)*(${s(.05+.16*a)}*exp(-near*${s(9-3*a)})+${s(.1+.25*a)}*exp(-pow(abs(near)/(r*2.4),2.)))*(1.-.4*cloudy.a);
    if (near<r*1.05) {
      vec2 q=vec2(dot(d,${B(x)}),dot(d,${B(g)}))/sin(r);
      float rr=dot(q,q), edge=1.-smoothstep(1.-2.4*pixel/r,1.,sqrt(rr));
      vec3 n=vec3(q,sqrt(max(0.,1.-rr)));
      // Dark plains, bright highlands and a few rays from young craters, lit from where the sun is.
      float plains=smoothstep(.42,.66,.6*noise(n.xy*2.1+vec2(3.1,7.4))+.4*noise(n.xy*4.7+1.3)), rough=noise(n.xy*17.)*.6+noise(n.xy*41.)*.4;
      float ray=pow(max(0.,1.-length(n.xy-vec2(-.12,-.68))*1.4),3.)*(.6+.4*noise(vec2(atan(n.y+.68,n.x+.12)*9.,2.)));
      float day=smoothstep(-.03,.22,dot(n,normalize(${B(I)})));
      vec3 face=mix(vec3(1.,.95,.84),vec3(.56,.55,.56),plains*.72)*(.80+.26*rough)+ray*.20;
      // The air before it is as bright as beside it, so its night side all but goes into the sky.
      rgb=mix(rgb,rgb*mix(.94,.55,day)+face*(.014+day*(.90+.14*n.z)),edge*(1.-.55*cloudy.a));
      glow=max(glow,day*edge*.34);
    }
  }`},ke=`
  if (d.z>.06 && d.z<.95) {
    vec2 way=d.xy/(d.z+.12);
    vec3 sum=vec3(0.);
    float t=clockTime*.006, shift=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for (int i=0;i<folds;i++) {
      float high=(float(i)+.5+(shift-.5)*.3)/float(folds);
      vec2 p=way*(1.+high*.85);
      vec2 bend=texture(grains,p*.031+vec2(t,-t*.7)).rg-.5;
      float fold=texture(grains,vec2(p.x*.043+bend.x*.30+t*.6,p.y*.10+bend.y*.34)).r;
      float band=exp(-pow(abs(fold-.52)*13.,2.))*(.35+1.3*texture(grains,p*vec2(.47,.05)+t*3.).g);
      sum+=band*exp(-high*2.7)*mix(vec3(.10,1.,.56),vec3(.42,.20,.86),smoothstep(.12,.85,high));
    }
    // Strongest over the north, and never so bright as to drown the stars.
    rgb+=sum*1.47/float(folds)*smoothstep(.06,.24,d.z)*(1.-smoothstep(.62,.95,d.z))*(.30+.70*smoothstep(-.35,.75,d.y/length(d.xy)));
  }`,ze=`
  {
    float turn=atan(d.x,d.y)*${s(1/U)}, up=asin(clamp(d.z,-1.,1.));
    vec2 g=vec2(turn*96.,up*${s(96/U)}), cell=floor(g), edge=abs(fract(g)-.5);
    float w=pixel*${s(96/U)}*.8, line=smoothstep(.5-.014-w,.5-.002,max(edge.x,edge.y)), pick=hash(cell+3.);
    float on=step(.86,hash(cell+floor(clockTime*.35+pick*9.)*vec2(13.,29.)))*(1.-smoothstep(.40,.46,max(edge.x,edge.y)));
    float fade=(1.-smoothstep(.08,.56,up))*smoothstep(-.02,.05,up);
    rgb+=(vec3(.02,.13,.13)*line+vec3(.02,.26,.25)*on*(.4+.6*pick))*fade;
    glow=max(glow,.16*on*fade);
  }`,Ue={water:()=>`
    float skim=1.-min(1.,-down*2.6);
    rgb=mix(deep,rgb*vec3(.74,.80,.86),.16+.76*skim*skim)+.05*crest*rgb;`,clouds:e=>`
    vec2 p=vantage.xy+true_.xy*(${s(e.drop)}/max(.004,-down));
    float far=length(p-vantage.xy), a=0., b=0., k=.012;
    p+=vec2(clockTime*.35,clockTime*.12);
    for (int i=0;i<4;i++) { float s=1./float(1<<i); a+=s*noise(p*k/s); b+=s*noise((p+vec2(-9.,14.)*s)*k/s); }
    float lit=clamp((a-b)*1.5+.5,0.,1.);
    vec3 tops=mix(vec3(.020,.030,.062),vec3(.190,.240,.340),a*.53*lit);
    rgb=mix(tops,low*.92,1.-exp(-far*.0011));`,land:()=>`
    rgb=mix(deep,low*.42,exp(down*26.));`};export function firmament(e,o=places[e].under){const r={...places[e],under:o},{night:a,river:c,top:p,middle:f,low:x,glow:[g,u,I],under:Y,moon:O}=r,C=ne(g,0);return`
uniform sampler2D galaxy;
uniform mat3 turned;
${ae(r)}
// How finely the aurora is looked through. Rippled water, which blurs it, asks for less.
int folds=26;
vec4 heavens(vec3 true_) {
  vec3 d=true_, low=${B(x)}, deep=${B(x.map((P,X)=>.16*P+.1*p[X]))};
  float down=min(0.,true_.z), crest=0.;
  if (down<0.) {
    ${Y==="water"?`// Where the line of sight meets the water, and how the ripples there tip it.
    vec2 at=vantage.xy+true_.xy*(vantage.z+${s(r.drop)})/max(.0035,-down);
    float far=length(at-vantage.xy), calm_=1./(1.+far*.018);
    vec2 a=textureLod(grains,at*vec2(.021,.046)+vec2(.004,-.006)*clockTime,log2(1.+far*.05)).rg-.5, b=textureLod(grains,at*vec2(.083,.17)+vec2(-.009,.007)*clockTime,log2(1.+far*.2)).rg-.5;
    vec2 tip=a*.6+b*.4;
    crest=tip.x*calm_;
    d=normalize(vec3(d.xy+tip.x*.07*calm_*vec2(d.y,-d.x),max(.0006,-d.z*(1.+1.5*tip.y)+abs(tip.y)*.035)));`:"d.z=1e-4; d=normalize(d);"}
  }
  float up=asin(clamp(d.z,0.,1.)), side=max(0.,dot(normalize(d.xy+1e-5),${"vec2("+C.slice(0,2).map(s).join(",")+")"})), glow=0.;
  // Thick air near the horizon, clear overhead.
  vec3 rgb=mix(low,${B(f)},smoothstep(0.,.42,up));
  rgb=mix(rgb,${B(p)},smoothstep(.16,1.25,up));
  rgb=mix(rgb,low,.55*exp(-up*13.));
  rgb+=${B(I)}*exp(-up*${s(7.5)})*pow(side,${s(90/u)});
  float clear=smoothstep(.02,.34,up);
  vec4 cloudy=cloudsBy(d);
  ${c?`{
    vec3 g=turned*d;
    vec2 uv=vec2(.5-atan(g.y,g.x)*${s(1/U)},.5-asin(clamp(g.z,-1.,1.))*${s(180/L/96)});
    if (uv.y>0. && uv.y<1.) {
      float level=max(0.,log2(pixel*float(textureSize(galaxy,0).x)*${s(1/U)}));
      vec3 milk=textureLod(galaxy,uv,level).rgb;
      ${e===0?`// The star of the show. A second, softer reading of it lies behind, as light scattered in the air.
      milk=milk*milk*.55+milk*.62+textureLod(galaxy,uv,level+4.5).rgb*.16;`:""}
      rgb+=milk*${s(c*.62)}*clear;
    }
  }`:""}
  ${r.aurora?ke:""}
  ${r.grid?ze:""}
  ${O?_e(O,r):""}
  rgb=rgb*(1.-cloudy.a)+cloudy.rgb;
  vec4 far=farBy(true_), near=nearBy(true_);
  rgb=rgb*(1.-far.a)+far.rgb;
  glow=max(glow*(1.-far.a),smoothstep(.62,.95,max(far.r,far.g))*.45);
  rgb=rgb*(1.-near.a)+near.rgb;
  glow=max(glow*(1.-near.a),smoothstep(.60,.95,max(near.r,near.g))*.55);
  if (down<0.) {
    ${Ue[Y](r)}
    glow*=.35;
  }
  return vec4(rgb,glow);
}`}export function unpacked(e){const o=e.byteLength/6,r=new DataView(e),a=new Float32Array(3*o),c=new Float32Array(2*o);for(let p=0;p<o;p++){let f=r.getUint16(6*p,!0)/65535*2-1,x=r.getUint16(6*p+2,!0)/65535*2-1;const g=1-Math.abs(f)-Math.abs(x);g<0&&([f,x]=[(1-Math.abs(x))*(f<0?-1:1),(1-Math.abs(f))*(x<0?-1:1)]);const u=ue(f,x,g);a.set([f/u,x/u,g/u],3*p),c.set([r.getUint8(6*p+4)/25-1.5,r.getUint8(6*p+5)/100-.4],2*p)}return{n:o,at:a,look:c}}const ie=`
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale, extent;
uniform vec3 boxAt, boxHalf;
// A direction as the lens shows it, set just inside the box the room's sky is painted on.
vec4 seen(vec3 d) {
  // Without a box it lies behind everything.
  if (boxHalf.x==0.) { float w=dot(d.xy,eye.zw); return vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*scale+vec2(0.,lift*w),w*.999999,w); }
  vec3 from=vec3(eye.xy,stature), t=(boxAt+sign(d)*boxHalf-from)/(d+(1.-step(1e-5,abs(d)))*1e-5);
  float far=.985*min(t.x,min(t.y,t.z)), z=dot(d.xy,eye.zw)*far;
  return vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*far*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`,$e=e=>[`#version 300 es
precision highp float;
layout(location=0) in vec3 at;
layout(location=1) in vec2 look;
uniform mat3 over;
uniform float clockTime, night, fine;
out vec3 tone;
out float core, halo;
${ie}
${ae(e)}
void main() {
  vec3 d=over*at;
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  tone=vec3(0.); core=halo=0.;
  if (d.z<.004) return;
  vec4 place=seen(d);
  if (place.w<=0. || max(abs(place.x),abs(place.y))>place.w*1.03) return;
  float m=look.x, light=1.75*pow(10.,-.155*(m-1.1))*night;
  // Air: stars redden, dim and flicker toward the horizon.
  float air=1./(d.z+.045), own=fract(at.x*917.3+at.y*431.7);
  light*=exp(-.055*(air-.95));
  light*=1.-min(.55,.035*air+.03)*(.5+.5*sin(clockTime*(2.+3.5*own)+own*80.))*step(m,6.6);
  light*=(1.-farBy(d).a)*(1.-nearBy(d).a)*(1.-.92*cloudsBy(d).a);
  if (light<.012) return;
  gl_Position=place;
  // From blue-white through white to orange, by the star's own colour.
  float b=look.y;
  tone=b<.4 ? mix(vec3(.62,.76,1.),vec3(1.,.98,.95),clamp((b+.3)/.7,0.,1.)) : mix(vec3(1.,.98,.95),vec3(1.,.66,.36),clamp((b-.4)/1.2,0.,1.));
  float size=(1.25+2.7*pow(10.,-.115*(m+.2)))*fine;
  halo=m<2.6 ? 1. : 0.;
  float wide=halo>0. ? size*(5.5-m) : size*2.2;
  core=size/wide;
  gl_PointSize=max(1.5,wide);
  // What is smaller than a pixel is dimmer instead.
  tone*=min(3.,light)*min(1.,size*size*.62);
}`,`#version 300 es
precision mediump float;
in vec3 tone;
in float core, halo;
out vec4 color;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float r=length(q);
  if (r>1.) discard;
  float light=exp(-pow(abs(r/core),2.)*1.8);
  // The brightest have a soft bloom and four faint spikes, as through an old lens.
  vec2 a=abs(q);
  if (halo>0.) light=min(1.2,light*1.15)+(.15*exp(-r*4.2)+.10*exp(-min(a.x,a.y)*34.)*exp(-r*3.4))*(1.-r);
  color=vec4(tone*light,min(1.,dot(tone,vec3(.33))*light*.55));
}`],Be=e=>[`#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in float whose;
uniform mat3 over;
uniform float fine, shown[88];
out vec2 along;
out float strength;
${ie}
${ae(e)}
void main() {
  vec3 from=over*a, to=over*b;
  gl_Position=vec4(2.,2.,2.,1.);
  along=vec2(0.); strength=shown[int(whose)];
  if (strength<.004) return;
  // Stop short of the stars, so each stands free.
  float far=acos(clamp(dot(from,to),-1.,1.)), gap=min(.30,.013/far);
  vec3 p=normalize(mix(from,to,gap)), q=normalize(mix(from,to,1.-gap));
  vec4 s=seen(p), e=seen(q);
  if (s.w<.4 || e.w<.4) return;
  vec2 way=normalize((e.xy/e.w-s.xy/s.w)*extent+1e-5), out_=vec2(-way.y,way.x);
  int k=gl_VertexID;
  float side=k%2==0 ? -1. : 1., wide=2.6*fine;
  vec4 at=k<2 ? s : e;
  vec3 d=k<2 ? p : q;
  gl_Position=at+vec4(out_*side*wide*2./extent*at.w,0.,0.);
  along=vec2(side*wide,fine);
  strength*=smoothstep(.0,.10,d.z)*(1.-farBy(d).a)*(1.-nearBy(d).a);
}`,`#version 300 es
precision mediump float;
in vec2 along;
in float strength;
uniform vec3 tone;
out vec4 color;
void main() {
  float x=abs(along.x)/along.y, light=(1.-smoothstep(.25,1.05,x))+.22*exp(-x*1.1);
  color=vec4(tone*light*strength,.18*light*strength);
}`],Ie=e=>[`#version 300 es
precision highp float;
layout(location=0) in vec3 at;
uniform mat3 over;
uniform float shown[88], tall;
uniform vec4 cells;
out vec2 uv;
out float strength;
${ie}
void main() {
  vec3 d=normalize(over*at);
  gl_Position=vec4(2.,2.,2.,1.);
  strength=shown[gl_InstanceID]*smoothstep(.06,.16,d.z);
  vec2 corner=vec2(gl_VertexID%2,gl_VertexID/2);
  uv=(vec2(mod(float(gl_InstanceID),cells.x),floor(float(gl_InstanceID)/cells.x))+vec2(corner.x,1.-corner.y))/cells.xy;
  if (strength<.01) return;
  vec4 p=seen(d);
  if (p.w<=.4) return;
  // Names hang a third nearer than the box, whose walls slant away from them and would cut off an end.
  if (boxHalf.x>0.) p.z-=.054;
  gl_Position=p+vec4((corner*2.-1.)*vec2(cells.z/cells.w,1.)*tall/extent*p.w,0.,0.);
}`,`#version 300 es
precision mediump float;
in vec2 uv;
in float strength;
uniform sampler2D names;
uniform vec3 tone;
out vec4 color;
void main() {
  float ink=texture(names,uv).r;
  color=vec4(mix(tone,vec3(1.),.45)*ink*strength,.12*ink*strength);
}`],N=6,M=[340,48];function De(e){const o=Object.assign(document.createElement("canvas"),{width:N*M[0],height:Math.ceil(e.length/N)*M[1]}),r=o.getContext("2d");return r.fillStyle="#000",r.fillRect(0,0,o.width,o.height),r.fillStyle="#fff",r.textAlign="center",r.textBaseline="middle",r.font="500 30px Newsreader, Georgia, 'Times New Roman', serif","letterSpacing"in r&&(r.letterSpacing="4px"),e.forEach(({name:a},c)=>r.fillText(a,(c%N+.5)*M[0],(Math.floor(c/N)+.52)*M[1],M[0]-14)),o}export async function fetched(e,o,r){const a=new AbortController,c=()=>a.abort(),p=setTimeout(c,3e4);r.addEventListener("abort",c);try{r.throwIfAborted();const f=await fetch(new URL(e,import.meta.url),{signal:a.signal});if(!f.ok)throw Error("The sky did not load");return await f[o]()}finally{clearTimeout(p),r.removeEventListener("abort",c)}}const K={stars:"firmament/stars.bin?v=2b0ce8185c",faint:"firmament/faint.bin?v=4b4a8d5f69",figures:"firmament/figures.json?v=e5aa91f5be",galaxy:"firmament/galaxy.webp?v=05d701766b",small:"firmament/galaxy-small.webp?v=a09940c76a",observatory:"firmament/observatory.webp?v=bd1d936384",airfield:"firmament/airfield.webp?v=3fd3987634",grove:"firmament/grove.webp?v=0d4faa40b2",fjord:"firmament/fjord.webp?v=775dfd1894",metropolis:"firmament/metropolis.webp?v=57e339c06e",lattice:"firmament/lattice.webp?v=88fafd596a",garden:"firmament/garden.webp?v=863b833a79",oldtown:"firmament/oldtown.webp?v=4cbe772529",forecourt:"firmament/forecourt.webp?v=78e50baea2",highland:"firmament/highland.webp?v=450e8420cd",overhead:"firmament/skylight.webp?v=db6ff8da26"};export function skyPass(e){const o=new AbortController,{signal:r}=o,a={},c={},p={};let f,x,g,u,I,Y,O;const C={},P=(t,n)=>C[t]??=n().catch(i=>{throw C[t]=void 0,i});async function X(t){const n=await fetched(K[t],"blob",r);if(self.createImageBitmap)return createImageBitmap(n,{premultiplyAlpha:"premultiply"});const i=new Image,v=URL.createObjectURL(n);return i.src=v,await i.decode().finally(()=>URL.revokeObjectURL(v)),i}function q(t,n){e.activeTexture(e.TEXTURE0+t);const i=e.createTexture();return e.bindTexture(e.TEXTURE_2D,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,n),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),n.close?.(),e.activeTexture(e.TEXTURE0),i}function Z({n:t,at:n,look:i}){const v=e.createVertexArray(),m=e.getParameter(e.ARRAY_BUFFER_BINDING);return e.bindVertexArray(v),[[n,3],[i,2]].forEach(([l,h],A)=>{e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),e.enableVertexAttribArray(A),e.vertexAttribPointer(A,h,e.FLOAT,!1,0,0)}),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,m),{own:v,n:t}}function me({figures:t},{at:n}){const i=e.createVertexArray(),v=e.createVertexArray(),m=e.getParameter(e.ARRAY_BUFFER_BINDING),l=[],h=[],A=b=>[n[3*b],n[3*b+1],n[3*b+2]];return t.forEach((b,w)=>{for(const[E,z]of b.lines)l.push(...A(E),...A(z),w);h.push(...b.at)}),e.bindVertexArray(i),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(l),e.STATIC_DRAW),[[3,0],[3,12],[1,24]].forEach(([b,w],E)=>{e.enableVertexAttribArray(E),e.vertexAttribPointer(E,b,e.FLOAT,!1,28,w),e.vertexAttribDivisor(E,1)}),e.bindVertexArray(v),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(h),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,0,0),e.vertexAttribDivisor(0,1),e.bindVertexArray(null),e.bindBuffer(e.ARRAY_BUFFER,m),{list:t,own:i,names:v,lines:l.length/7}}function he(t){const v=Object.assign(document.createElement("canvas"),{width:720,height:192}),m=v.getContext("2d",{willReadFrequently:!0});m.drawImage(t,0,0,720,192);const{data:l}=m.getImageData(0,0,720,192),h=[],A=[];let b=7919;const w=()=>(b=b*16807%2147483647)/2147483647;for(let E=0;E<26e4&&A.length<96e3;E++){const z=w(),_=w(),k=4*((_*192|0)*720+(z*720|0)),V=(l[k]+l[k+1]+l[k+2])/765,$=(.5-z)*U,F=(.5-_)*96*y;if(w()>.015+1.25*V**1.35)continue;const G=[T(F)*T($),T(F)*R($),R(F)];for(let D=0;D<3;D++)h.push(S[D]*G[0]+S[3+D]*G[1]+S[6+D]*G[2]);A.push(8.1+2*w()**.6,l[k]>l[k+2]?.7+.7*w():-.1+.7*w())}return Z({n:A.length/2,at:new Float32Array(h),look:new Float32Array(A)})}async function ve(t){if(t!=="skylight")return se(t);await P("overhead",async()=>{const n=await X("overhead");if(e.isContextLost())return;const i=q(overheadUnit,n);return e.activeTexture(e.TEXTURE0+overheadUnit),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.MIRRORED_REPEAT),e.activeTexture(e.TEXTURE0),i})}async function se(t){const n=places[t];if(!n)return;O=t;const[i,v,m,l]=await Promise.all([P("stars",()=>fetched(K.stars,"arrayBuffer",r)),P("figures",()=>fetched(K.figures,"json",r)),c[n.vista]?null:X(n.vista),n.river?P(n.faint?"galaxy":"small",async()=>q(galaxyUnit,await(async()=>{const h=await X(n.faint?"galaxy":"small");return n.faint&&(g=he(h)),h})())):null]);if(!e.isContextLost()){if(!f){const h=unpacked(i);f=Z(h),u=me(v,h),I=new Float32Array(u.list.length),await document.fonts?.load("500 30px Newsreader").catch(()=>{}),Y=q(namesUnit,De(u.list))}if(n.faint&&(x??=Z(unpacked(await P("faint",()=>fetched(K.faint,"arrayBuffer",r))))),m&&O!==t)m.close?.();else if(m){for(const h of Object.keys(c))e.deleteTexture(c[h]),delete c[h];c[n.vista]=q(vistaUnit,m)}a[t]=l}}function pe(t){return p[t]??=Object.fromEntries([["stars",$e],["lines",Be],["names",Ie]].map(([n,i])=>{const v=ye(e,...i(places[t])),m={program:v};for(const l of["eye","stature","lift","scale","extent","boxAt","boxHalf","over","clockTime","night","fine","vista","vantage","pixel","drifting","shown","tone","tall","cells","names"])m[l]=e.getUniformLocation(v,l);return[n,m]}))}for(const t of[vistaUnit,galaxyUnit,namesUnit,overheadUnit])e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST);e.activeTexture(e.TEXTURE0);const W={over:null,room:null,time:null},J=(t,n)=>((W.room!==t||W.time!==n)&&Object.assign(W,{room:t,time:n,over:skyOver(t,n)}),W.over),xe=t=>[t[0],t[3],t[6],t[1],t[4],t[7],t[2],t[5],t[8]],ce=t=>t*11e-5,le=(t,n)=>2/(n*t[0]);let Q=null,ee=-1,H=0,fe=!0;return{prepare:ve,whole:se,close:()=>o.abort(),ready:t=>!places[t]||!!(f&&c[places[t].vista]),get figures(){return u?.list},bind(t,n,{camera:i,zoom:v,w:m,time:l}){!t.turned&&!t.vista||(e.uniformMatrix3fv(t.turned,!1,Re(J(n,l))),e.uniform4f(t.vantage,i[0],i[1],i[4],0),e.uniform1f(t.pixel,le(v,m)),e.uniform1f(t.drifting,ce(l)),e.uniform1i(t.vista,vistaUnit),e.uniform1i(t.galaxy,galaxyUnit),a[n]&&(e.activeTexture(e.TEXTURE0+galaxyUnit),e.bindTexture(e.TEXTURE_2D,a[n]),e.activeTexture(e.TEXTURE0)))},nearest(t,{camera:n,zoom:i,lift:v,time:m},l=0,h=0,A=.55){if(!u)return-1;const b=J(t,m),w=[n[2]+l/i[0]*n[3],n[3]-l/i[0]*n[2],(h-v)/i[1]],E=ue(...w);let z=-1,_=T(A);return u.list.forEach(({at:k},V)=>{const $=apply(b,k),F=($[0]*w[0]+$[1]*w[1]+$[2]*w[2])/E;$[2]>.12&&F>_&&(_=F,z=V)}),z},look(t,n,i=!0){ee=t,H=n,fe=i},draw(t,{camera:n,zoom:i,lift:v,w:m,h:l,time:h},[A,b]=[[0,0,0],[0,0,0]],w){if(!f)return;const{stars:E,lines:z,names:_}=pe(t),k=places[t],V=xe(J(t,h)),$=de(.8,te(3.2,te(m,l*1.4)/900)),F=Q===null?9:de(0,te(.2,(performance.now()-Q)/1e3)),G=w?1:1-Math.exp(-F*3.2);Q=performance.now();const D=d=>{e.useProgram(d.program),e.uniform4f(d.eye,...n.slice(0,4)),e.uniform1f(d.stature,n[4]),e.uniform1f(d.lift,v),e.uniform2f(d.scale,...i),e.uniform2f(d.extent,m,l),e.uniform3f(d.boxAt,...A),e.uniform3f(d.boxHalf,...b),e.uniformMatrix3fv(d.over,!1,V),e.uniform1f(d.clockTime,h),e.uniform1f(d.fine,$),e.uniform1i(d.vista,vistaUnit),e.uniform4f(d.vantage,n[0],n[1],n[4],0),e.uniform1f(d.pixel,le(i,m)),e.uniform1f(d.drifting,ce(h))},we=e.getParameter(e.ARRAY_BUFFER_BINDING);e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.depthMask(!1),D(E),e.uniform1f(E.night,k.night);for(const d of[f,...k.faint?[x,g]:[]])d&&(e.bindVertexArray(d.own),e.drawArrays(e.POINTS,0,d.n));u.list.forEach((d,j)=>{I[j]+=((j===ee?.3+.7*H:.09+.23*H)-I[j])*G}),D(z),e.uniform1fv(z.shown,I),e.uniform3f(z.tone,...k.line),e.bindVertexArray(u.own),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,u.lines),H>.02&&fe&&(D(_),e.uniform1fv(_.shown,I.map((d,j)=>j===ee?d:d*1.7)),e.uniform3f(_.tone,...k.line),e.uniform1f(_.tall,21*$),e.uniform4f(_.cells,N,Math.ceil(u.list.length/N),...M),e.uniform1i(_.names,namesUnit),e.bindVertexArray(u.names),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,u.list.length)),e.bindVertexArray(null),e.depthMask(!0),e.disable(e.BLEND),e.bindBuffer(e.ARRAY_BUFFER,we)}}}
