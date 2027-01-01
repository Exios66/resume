// Draws the museum's entrance: the stone of portico.js in the light worked out for it beforehand, under tonight's sky (firmament.js).
// The walk's lens sees fifty metres and the building is larger than that, so it is drawn at half its size, from half as high.
import { compile } from "./render-passes.js";
import { firmament } from "./firmament.js";
import * as plan from "./portico.js";
import { entrance } from "./bays.js";
const { max, min, exp } = Math;

// Texture units nothing else in the museum uses.
export const lightUnit = 23, namingUnit = 24, insideUnit = 25;
const n = v => "("+Number(v).toFixed(4)+")", is = m => "m=="+m;
const shared = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime, open;
uniform vec2 scale, extent;`;
// The point of the picture where a place in the court is seen.
const lens = `
vec4 lensed(vec3 p) {
  vec3 q=p-vec3(eye.xy,stature);
  float z=dot(q.xy,eye.zw);
  return vec4(vec2(dot(q.xy,vec2(eye.w,-eye.z)),q.z)*scale+vec2(0.,lift*z),z*1.002-.2,z);
}`;
const chance = `
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}`;

const built = [`${shared}
layout(location=0) in vec3 at;
layout(location=1) in vec4 normal;
layout(location=2) in float kind;
uniform highp sampler2D daylight;
uniform int half_;
out vec3 world, facing, lamps;
out float sky, sunk;
flat out int m;
${lens}
void main() {
  m=int(kind+.5);
  int k=gl_VertexID, third=k/3;
  // The lamps' light on this corner, and its share of the sky (make-entrance.mjs).
  vec3 c=texelFetch(daylight,ivec2(k%512,k/512),0).rgb;
  lamps=c*c*3.;
  sky=texelFetch(daylight,ivec2(third%512,half_+third/512),0)[k%3];
  world=at; facing=normal.xyz;
  // How deep in its frame a panel of the doors lies.
  sunk=clamp((at.y-${n(plan.door.y+.42-.07)})/.07,0.,1.);
  if (${is(plan.leftDoor)} || ${is(plan.rightDoor)}) {
    // The leaves turn inward on their hinges.
    float s=${is(plan.leftDoor)} ? -1. : 1., a=-s*open*1.52;
    vec2 hinge=vec2(s*${n(plan.door.half)},${n(plan.door.y+.52)}), q=at.xy-hinge;
    mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
    world.xy=hinge+r*q; facing.xy=r*normal.xy;
  }
  gl_Position=lensed(world);
}`,`${shared}
uniform sampler2D grains, naming, inside_;
in vec3 world, facing, lamps;
in float sky, sunk;
flat in int m;
out vec4 color;
${chance}
${firmament(entrance)}
// How strongly a line w wide shows at a distance d from its middle, for a pixel p across.
float ruled(float d, float w, float p) { return (1.-smoothstep(w-p*.5,w+p*.7,abs(d)))*min(1.,w*1.6/p); }
vec3 shown(vec3 c) { c*=.94; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
float star(vec2 p, float points, float inner, float outer) {
  float a=atan(p.x,p.y)*points/6.28318, k=abs(fract(a+.5)-.5)*2.;
  return length(p)-mix(outer,inner,pow(k,.72));
}
// The carpet that runs up the steps to the doors: crimson, with two gold bands on either side.
vec3 carpet(float x) {
  float a=abs(x), weave=.80+.40*noise(world.xy*vec2(90.,70.)+world.z*60.);
  float band=max(step(1.30,a)*step(a,1.42),step(1.20,a)*step(a,1.235));
  return mix(vec3(.215,.012,.024),vec3(.70,.44,.15),band)*weave;
}
void main() {
  vec3 view=world-vec3(eye.xy,stature), n=normalize(facing);
  float far=length(view);
  view/=far;
  // Which wall it is seen from does not matter: thin pieces are lit alike on both sides.
  if (dot(n,view)>.35) n=-n;
  float wide=far*pixel;
  vec3 low=${"vec3(.070,.098,.180)"}, ambient=vec3(.030,.042,.082)*sky*(.75+.35*n.z), light=lamps+ambient, rgb;
  // The hall's light falls out through the open doors.
  if (open>0. && world.z>1.9 && world.y<${n(plan.door.y+.2)}) {
    vec3 q=world-vec3(0.,${n(plan.door.y)},${n(plan.podium+2.6)});
    float r=length(q);
    light+=open*vec3(1.,.66,.36)*2.3*max(0.,-q.y/r)*max(.12,dot(n,-q/r))/(1.+r*r*.10)*(1.-smoothstep(1.,2.6,abs(q.x)/(1.-q.y*.7)));
  }
  float glow=0.;
  vec4 grain=texture(grains,world.xy*.23+world.z*vec2(.19,.27)), broad=texture(grains,world.xy*.041+world.z*vec2(.05,.033));
  vec3 bounce=reflect(view,n);
  if (${is(plan.stone)} || ${is(plan.tread)} || ${is(plan.letters)} || ${is(plan.ashlar)}) {
    vec3 body=mix(vec3(.80,.72,.59),vec3(.70,.63,.53),broad.b)*(.90+.16*grain.b);
    body*=1.-.16*grain.a-.10*smoothstep(.55,.9,noise(vec2(dot(world.xy,vec2(1.3,.9)),world.z*.35)));
    float gloss=0.;
    if (${is(plan.ashlar)}) {
      // Dressed blocks in courses, each its own shade, with a fine sunk joint.
      vec2 mid=world.xy-vec2(0.,22.5);
      float round_=length(mid);
      float along=world.z>18.5 ? atan(mid.x,mid.y)*8.55 : dot(world.xy,normalize(vec2(-n.y,n.x)+1e-5)), row=(world.z-.05)/.535, course=floor(row);
      float block=along/1.18+.5*mod(course,2.), up=abs(fract(row)-.5), side=abs(fract(block)-.5);
      float joint=max(ruled((.5-up)*.535,.013,wide),ruled((.5-side)*1.18,.012,wide));
      body*=.86+.24*hash(vec2(floor(block),course));
      light*=1.-.62*joint;
      // The upper edge of each block catches a little light from below, its lower edge the shade.
      light*=1.+.20*ruled(fract(row)*.535-.030,.014,wide)-.12*ruled((1.-fract(row))*.535-.030,.014,wide);
    }
    if (${is(plan.tread)}) { gloss=n.z>.5 ? .10 : 0.; float y=fract((world.y-${n(plan.steps.foot)})/${n(plan.steps.deep)}); if (n.z>.5) light*=1.+.35*ruled(y*${n(plan.steps.deep)}-.02,.018,wide); body*=1.-.25*ruled(fract(world.x/1.72+.5*mod(floor((world.y-${n(plan.steps.foot)})/${n(plan.steps.deep)}+.01),2.))*1.72,.008,wide); }
    if (${is(plan.letters)}) {
      vec2 uv=vec2((world.x+8.4)/16.8,(world.z-${n(10.7+2*.35)})/.6), e=vec2(.0007,-.022);
      float ink=texture(naming,vec2(uv.x,1.-uv.y)).a, above=texture(naming,vec2(uv.x,1.-uv.y)-e).a, shade=texture(naming,vec2(uv.x,1.-uv.y)+e*1.6).a;
      // Gold on lapis, in a gilded border.
      vec2 rim=min(vec2(world.x+8.4,world.z-11.4),vec2(8.4-world.x,12.-world.z));
      ink=max(ink,ruled(min(rim.x,rim.y)-.035,.014,wide));
      rgb=vec3(.030,.055,.170)*(.7+.9*grain.b)*(1.-.5*max(0.,above-ink))*light;
      vec3 gold=vec3(1.,.70,.28)*(light*1.2+.12)*(1.+.7*max(0.,ink-shade));
      rgb=mix(rgb,gold,ink);
      glow=ink*.12;
    } else rgb=body*light;
    // Light goes a little way into limestone: its shadows are never cold.
    rgb+=body*vec3(.012,.007,.004);
    if (${is(plan.tread)}) rgb=mix(rgb,carpet(world.x)*light*(n.z>.5 ? 1. : .72),1.-smoothstep(1.55-wide*.5,1.55+wide*.5,abs(world.x)));
  } else if (${is(plan.paving)}) {
    vec2 p=world.xy;
    vec3 warm=vec3(.44,.38,.32), dark=vec3(.115,.115,.135), pale=vec3(.66,.60,.51), body;
    float brass=0., edge;
    if (world.z>1.9) {
      // The portico's floor: squares set on their corners in a border.
      vec2 q=vec2(p.x+p.y,p.x-p.y)*.72, c=floor(q);
      body=mix(pale,dark,mod(c.x+c.y,2.));
      vec2 b=min(fract(q),1.-fract(q));
      edge=ruled(min(b.x,b.y)/.72,.006,wide);
      float rim=min(9.3-abs(p.x),p.y-${n(plan.stairHead+.25)});
      if (rim<.62) { body=rim<.10 || rim>.52 ? dark : pale*.8; edge=0.; }
      brass=max(ruled(rim-.10,.012,wide),ruled(rim-.52,.012,wide));
    } else {
      // The court: long slabs on either side of a carpet of stone that leads from a compass of stars to the steps.
      float a=abs(p.x);
      vec2 s=p/vec2(1.24,.62), row=vec2(0.,floor(s.y));
      s.x+=.5*mod(row.y,2.);
      vec2 cell=vec2(floor(s.x),row.y), b=min(fract(s),1.-fract(s))*vec2(1.24,.62);
      body=mix(warm,warm*vec3(.80,.84,.92),hash(cell))*(.84+.3*hash(cell+7.));
      edge=ruled(min(b.x,b.y),.007,wide);
      if (a<3.3 && p.y>-37.) {
        vec2 q=p/.86, c=floor(q+.5), f=abs(fract(q+.5)-.5);
        body=mix(pale,warm*.85,mod(c.x+c.y,2.))*(.9+.16*hash(c));
        edge=ruled((.5-max(f.x,f.y))*.86,.006,wide);
        // A small dark stone where four corners meet.
        float d=(1.-f.x-f.y)*.86;
        if (a<2.6) { if (d<.13) { body=dark; edge=0.; } brass=max(brass,ruled(d-.13,.007,wide)); }
        if (a>2.75) { body=dark; edge=0.; }
        brass=max(brass,max(ruled(a-2.75,.016,wide),ruled(a-3.26,.016,wide)));
        // The compass: sixteen points of two stones on a night-blue ground, with the houses of the sky round it.
        vec2 o=p-vec2(0.,-23.4); float r=length(o);
        if (r<2.62) {
          float t=atan(o.x,o.y);
          body=vec3(.045,.060,.135)*(1.+.6*grain.b); edge=0.; brass=0.;
          float small=star(vec2(o.x*cos(.3927)-o.y*sin(.3927),o.x*sin(.3927)+o.y*cos(.3927)),8.,.62,1.55), main=star(o,4.,.40,2.02), diag=star(vec2(o.x-o.y,o.x+o.y)*.7071,4.,.40,1.72);
          float half_=step(0.,sin(t*8.));
          if (small<0.) body=mix(warm*.7,dark,half_);
          if (diag<0.) body=mix(pale*.8,vec3(.30,.12,.09),step(0.,sin(4.*t+3.14159)));
          if (main<0.) body=mix(pale*1.08,vec3(.10,.13,.24),step(0.,sin(4.*t)));
          brass=max(ruled(small,.010,wide)*step(0.,min(diag,main)),max(ruled(diag,.012,wide)*step(0.,main),ruled(main,.014,wide)));
          brass=max(brass,max(ruled(r-2.10,.018,wide),max(ruled(r-2.50,.020,wide),ruled(r-.34,.016,wide))));
          float hour=abs(fract(t*24./6.28318+.5)-.5)*6.28318/24.*r;
          if (r>2.10 && r<2.50) brass=max(brass,ruled(hour,.010,wide));
          if (r<.34) body=vec3(.80,.55,.22)*.7;
        }
      }
    }
    body*=.82+.34*grain.b;
    // It rained earlier: the stone is dark and shines where it lies low.
    float wet=world.z<1.9 ? smoothstep(.40,.72,noise(p*.33)*.6+noise(p*1.1+4.)*.4) : .4;
    if (world.z>1.9 && abs(p.x)<1.55) { body=carpet(p.x); wet=brass=edge=0.; }
    light*=1.-.55*edge;
    rgb=body*light*(1.-.28*wet);
    float graze=pow(1.-clamp(-dot(view,n),0.,1.),4.);
    rgb=mix(rgb,vec3(.78,.50,.20)*(light*.9+.035)+vec3(.9,.6,.25)*light*pow(max(0.,1.-abs(bounce.x)),3.)*.3,brass*.85);
    rgb+=(low*.55+light*vec3(.10,.09,.08))*graze*(.25+.75*wet)*.5;
  } else if (${is(plan.lapis)}) {
    // A mosaic of night in the gable, with a star here and there.
    vec2 g=world.xz*9.5, c=floor(g), b=abs(fract(g)-.5), s=world.xz*2.1, k=floor(s);
    rgb=vec3(.026,.052,.170)*(.55+.9*hash(c))*(.7+.5*noise(world.xz*.9));
    rgb*=1.-.5*ruled(.5-max(b.x,b.y),.045,wide*9.5);
    vec2 o=fract(s)-.3-.4*vec2(hash(k),hash(k+3.));
    float lit=step(.45,hash(k+8.))*(1.-smoothstep(.02,.05,star(o,5.,.035,.10)));
    rgb=mix(rgb,vec3(.95,.66,.27),lit)*(light*1.1+.03);
    glow=.12*lit;
  } else if (${is(plan.lawn)}) {
    float blade=noise(world.xy*vec2(23.,17.))*.5+noise(world.xy*61.)*.5, mown=step(.5,fract(world.x/2.4));
    rgb=vec3(.075,.130,.040)*(.55+.9*blade)*(.86+.24*mown)*(light*1.5+.010);
  } else if (${is(plan.leaf)}) {
    // Clipped sprays: clumps, and the points of leaves on them.
    vec3 w=n*n; vec2 p=world.yz, q=world.xz, r=world.xy;
    float clump=dot(w,vec3(noise(p*4.3),noise(q*4.3),noise(r*4.3)))*.6+dot(w,vec3(noise(p*9.7),noise(q*9.7),noise(r*9.7)))*.4;
    float tips=dot(w,vec3(noise(p*vec2(33.,21.)),noise(q*vec2(33.,21.)),noise(r*27.)))*.55+dot(w,vec3(noise(p*vec2(71.,49.)),noise(q*vec2(71.,49.)),noise(r*60.)))*.45;
    float a=clump*.55+tips*.45;
    rgb=mix(vec3(.010,.026,.012),vec3(.085,.135,.050),smoothstep(.22,.80,a))*(light*1.35+.012)*(.45+.95*clump);
  } else if (${is(plan.copper)}) {
    // Copper gone green, streaked by the rain, with its seams drawn from foot to crown.
    vec2 mid=world.xy-(abs(world.x)>20. ? vec2(sign(world.x)*30.4,14.1) : vec2(0.,22.5));
    float t=atan(mid.x,mid.y), streak=noise(vec2(t*46.,world.z*.42))*.6+noise(vec2(t*130.,world.z*1.3))*.4;
    vec3 green=mix(vec3(.17,.36,.31),vec3(.36,.58,.49),streak), brown=vec3(.21,.13,.08);
    vec3 body=mix(green,brown,smoothstep(.62,.92,noise(vec2(t*19.,world.z*.9))+.18*grain.b)*.75);
    float sheet=world.z>20. || abs(world.x)>20. ? ruled(fract(world.z/.78)*.78,.010,wide)*.8 : 0.;
    light*=1.-.4*sheet;
    float rim=pow(1.-min(1.,abs(dot(view,n))),3.);
    rgb=body*light*1.18+rim*(low*.42+light*.10);
  } else if (${is(plan.gilt)} || ${is(plan.relief)} || ${is(plan.bronze)} || ${is(plan.leftDoor)} || ${is(plan.rightDoor)}) {
    // Metal shows what stands round it: the lit court below, the glow at the horizon, the dark above.
    bool gold=${is(plan.gilt)} || ${is(plan.relief)};
    vec3 tone=gold ? vec3(1.,.69,.27) : ${is(plan.bronze)} ? vec3(.34,.22,.13) : vec3(.60,.35,.17);
    float up=bounce.z, flash=exp(-pow(abs(up+.10)*3.2,2.))*.85+.30*(1.-smoothstep(-.7,.15,up))+.10*max(0.,up);
    float e=max(light.r,max(light.g,light.b));
    rgb=tone*(light*(.42+1.35*flash)+low*.30*exp(-up*up*9.));
    rgb+=mix(tone,vec3(1.),.35)*e*pow(1.-min(1.,abs(dot(view,n))),4.)*.45;
    if (${is(plan.leftDoor)} || ${is(plan.rightDoor)}) rgb*=mix(1.12,.66,sunk);
    if (!gold) rgb=mix(rgb,vec3(.10,.19,.15)*light,.20*smoothstep(.5,.8,broad.b+.3*grain.b));
    glow=gold ? .10*min(1.,e) : 0.;
  } else if (${is(plan.glass)}) {
    // Lit rooms behind leaded panes. Every window has its own evening.
    float along=dot(world.xy,normalize(vec2(-n.y,n.x)+1e-5)), own=hash(floor(world.xy*.34)+11.);
    vec2 pane=vec2(along,world.z)/vec2(.34,.42), b=min(fract(pane),1.-fract(pane))*vec2(.34,.42);
    float lead=max(ruled(b.x,.014,wide),ruled(b.y,.014,wide));
    vec3 warm=mix(vec3(1.,.47,.13),vec3(1.,.62,.27),own);
    float deep=.60+.40*noise(vec2(along*1.1+own*30.,world.z*.7))+.10*hash(floor(pane)+own);
    rgb=warm*deep*(.52+.26*own)*(1.-.86*lead);
    glow=.20*(1.-lead);
  } else if (${is(plan.lamp)}) {
    float edge=abs(dot(view,n));
    bool fire=abs(abs(world.x)-9.32)<.5 && world.z>3.9;
    if (fire) { float f=noise(vec2(atan(world.x,world.y)*9.+world.z*5.,world.z*4.-clockTime*3.1)); rgb=mix(vec3(1.5,.44,.08),vec3(1.7,1.05,.42),f*edge); }
    else rgb=mix(vec3(1.15,.72,.36),vec3(1.7,1.42,1.02),edge);
    glow=.85;
  } else if (${is(plan.water)}) {
    // Black water that gives the sky back, with lamps under it.
    vec2 p=world.xy;
    vec2 a=texture(grains,p*.09+vec2(.006,-.009)*clockTime).rg-.5, b=texture(grains,p*.31+vec2(-.017,.012)*clockTime).rg-.5, tip=(a*.6+b*.4)*.12;
    // Rings run out from each jet.
    float mid=abs(p.x)-${n((plan.pools.inner+plan.pools.outer)/2)}, step_=${n((plan.pools.north-plan.pools.south-4.4)/5)}, j=clamp(floor((p.y-${n(plan.pools.south+2.2)})/step_+.5),0.,5.);
    vec2 q=vec2(mid,p.y-${n(plan.pools.south+2.2)}-j*step_); float r=length(q);
    tip+=normalize(q+1e-4)*sin(r*17.-clockTime*6.)*.050*exp(-r*1.7);
    vec3 up=normalize(vec3(bounce.xy+tip*2.,abs(bounce.z)+.02));
    float graze=.05+.95*pow(1.-clamp(-view.z,0.,1.),4.);
    vec3 bed=vec3(.055,.15,.19)*(lamps*1.0+.02)*(.7+.6*texture(grains,p*.55+tip*2.).b);
    vec4 above=heavens(up);
    color=vec4(shown(bed*(1.-graze))+above.rgb*(.30+.70*graze),above.a*.3);
    return;
  } else if (${is(plan.within)}) {
    // Through the doors one looks into the hall itself: its own picture, on a ball about its middle.
    vec3 c=vec3(0.,${n(plan.door.y+plan.door.deep+8.4)},${n(plan.podium+1.75)}), o=world-c, d=view;
    float b=dot(o,d), t=-b+sqrt(max(0.,b*b-dot(o,o)+81.));
    vec3 s=normalize(o+d*t);
    vec2 uv=vec2(.5+atan(s.x,s.y)*.1591549,.5-asin(clamp(s.z,-1.,1.))*.3183099);
    vec3 hall=textureLod(inside_,uv,0.).rgb;
    color=vec4(hall*1.08+vec3(.05,.03,.015),.10+.25*smoothstep(.7,1.,hall.r));
    return;
  } else rgb=mix(vec3(.16,.15,.16),vec3(.26,.24,.22),broad.b)*light;
  // The night air between.
  rgb=mix(rgb,low*low*1.2,1.-exp(-far*.0022));
  color=vec4(shown(rgb),glow);
}`];

const above = [`${shared}
out vec2 ndc;
void main() { ndc=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.); gl_Position=vec4(ndc,1.,1.); }`,`${shared}
uniform sampler2D grains;
in vec2 ndc;
out vec4 color;
${chance}
${firmament(entrance)}
void main() {
  vec2 q=(ndc-vec2(0.,lift))/scale;
  color=heavens(normalize(vec3(eye.zw+vec2(eye.w,-eye.z)*q.x,q.y)));
}`];

// A soft light round every lamp, turned to the visitor.
const haloed = [`${shared}
layout(location=0) in vec4 at;
layout(location=1) in vec3 hue;
out vec2 q;
out vec3 tone;
${lens}
void main() {
  q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  vec4 p=lensed(at.xyz);
  float flick=1.-.10*step(3.9,at.z)*step(at.z,5.)*sin(clockTime*9.+at.x*3.)*sin(clockTime*5.3+at.x);
  tone=hue*flick;
  // Drawn a little nearer than its lamp, so the lamp does not cut it.
  gl_Position=p+vec4(q*at.w*scale,-1.4,0.);
}`,`${shared}
in vec2 q;
in vec3 tone;
out vec4 color;
void main() { float r=length(q); if (r>1.) discard; float k=1.-r; color=vec4(tone*(.34*k*k*k+.10*exp(-r*r*22.)),0.); }`];

// The jets: drops thrown up in a narrow plume that fall back under their own weight.
const drops = 110;
const jets = [`${shared}
out float tone;
${lens}
float hash1(float k) { return fract(sin(k*91.73+3.1)*47453.5); }
void main() {
  int jet=gl_VertexID/${drops}, k=gl_VertexID%${drops};
  float s=jet<6 ? -1. : 1., own=float(gl_VertexID), life=1.02+.10*hash1(own), t=fract(clockTime/life*.62+hash1(own+.5))*life;
  float out_=.05+.20*hash1(own+9.)*hash1(own+4.), a=6.28318*hash1(own+2.), fast=4.35+.55*hash1(own+7.);
  vec3 p=vec3(s*${n((plan.pools.inner+plan.pools.outer)/2)},${n(plan.pools.south+2.2)}+float(jet%6)*${n((plan.pools.north-plan.pools.south-4.4)/5)},.17);
  p+=vec3(vec2(cos(a),sin(a))*out_*t*1.5,fast*t-4.9*t*t);
  gl_Position=p.z<-.16 ? vec4(2.,2.,2.,1.) : lensed(p);
  float size=.050*scale.y*extent.y/max(1.,gl_Position.w);
  gl_PointSize=clamp(size,1.,9.);
  tone=.42*min(1.,size)*(1.-.35*t/life)*(.5+.5*exp(-p.z*.7));
}`,`${shared}
in float tone;
out vec4 color;
void main() { float r=length(gl_PointCoord*2.-1.); if (r>1.) discard; color=vec4(vec3(.72,.88,1.)*tone*(1.-r*r),tone*.12); }`];

// The museum's name, cut and gilded.
function naming() {
  const sheet = Object.assign(document.createElement("canvas"),{ width:2688, height:96 }), pen = sheet.getContext("2d"), words = "MVSEVM · OF · EMERGENCE";
  pen.fillStyle = "#fff"; pen.textBaseline = "alphabetic";
  pen.font = "600 100px Newsreader, 'Times New Roman', serif";
  const wide = [...words].map(c => pen.measureText(c).width), gap = 34, all = wide.reduce((a,b) => a+b+gap,-gap);
  let x = (sheet.width-all)/2;
  [...words].forEach((c,i) => { pen.fillText(c,x,82); x += wide[i]+gap; });
  return sheet;
}

// given: the light on the stone and the hall's own picture, both decoded, and the sky's renderer.
export const facadePass = ({ light, hall, sky }) => gl => {
  const set = (source, own = []) => { const program = compile(gl,...source), at = { program }; for (const name of ["eye","stature","lift","scale","extent","clockTime","open","grains",...own]) at[name] = gl.getUniformLocation(program,name); return at; };
  const heavenly = ["turned","vista","galaxy","vantage","pixel","drifting"];
  const stones = set(built,["daylight","half_","naming","inside_",...heavenly]), over = set(above,heavenly), halo = set(haloed), spray = set(jets);
  const picture = (unit, source, smooth) => {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,smooth ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    source.close?.();
    gl.activeTexture(gl.TEXTURE0);
  };
  const model = plan.entranceModel(), rows = Math.ceil(model.count/512);
  picture(lightUnit,light,false); picture(namingUnit,naming(),true); picture(insideUnit,hall,true);
  const before = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const buffer = data => { gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); };
  const body = gl.createVertexArray(), bare = gl.createVertexArray(), lights = gl.createVertexArray(), four = new Int8Array(4*model.count);
  for (let i=0;i<model.count;i++) four.set(model.normal.subarray(3*i,3*i+3),4*i);
  gl.bindVertexArray(body);
  [[model.at,3,gl.FLOAT,false],[four,4,gl.BYTE,true],[model.material,1,gl.UNSIGNED_BYTE,false]].forEach(([data,size,type,whole],k) => { buffer(data); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,type,whole,0,0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.index,gl.STATIC_DRAW);
  const halos = plan.halos();
  gl.bindVertexArray(lights);
  buffer(new Float32Array(halos.flat()));
  [[4,0],[3,16]].forEach(([size,from],k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,28,from); gl.vertexAttribDivisor(k,1); });
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,before);
  const state = { open:0, wanted:0 };
  let last = null;
  function common(at, { camera, zoom, lift, time, w, h }) {
    gl.useProgram(at.program);
    gl.uniform4f(at.eye,...camera.slice(0,4)); gl.uniform1f(at.stature,camera[4]); gl.uniform1f(at.lift,lift); gl.uniform2f(at.scale,...zoom);
    gl.uniform2f(at.extent,w,h); gl.uniform1f(at.clockTime,time); gl.uniform1f(at.open,state.open); gl.uniform1i(at.grains,5);
  }
  return {
    state,
    sheen:.34,
    // How far the view is raised to take in the whole height of it: less, the nearer the visitor comes, and level under the portico.
    raised:y => -.34*max(0,min(1,(3-y)/14)),
    // What the finishing pass is told: everything stands at half its size, and the pools lie below the court.
    halved:({ camera }) => ({ eye:[camera[0]/2,camera[1]/2,camera[2],camera[3],camera[4]/2], pools:true }),
    draw(shot, target) {
      const dt = last===null ? 0 : max(0,min(.15,(performance.now()-last)/1000));
      last = performance.now();
      state.open += (state.wanted-state.open)*(1-exp(-dt*1.7));
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.viewport(0,0,shot.w,shot.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      common(stones,shot); sky.bind(stones,entrance,shot);
      gl.uniform1i(stones.daylight,lightUnit); gl.uniform1i(stones.half_,rows); gl.uniform1i(stones.naming,namingUnit); gl.uniform1i(stones.inside_,insideUnit);
      gl.bindVertexArray(body);
      gl.drawElements(gl.TRIANGLES,model.index.length,gl.UNSIGNED_INT,0);
      common(over,shot); sky.bind(over,entrance,shot);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLES,0,3);
      sky.draw(entrance,shot,undefined,shot.still);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false);
      common(halo,shot);
      gl.bindVertexArray(lights);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,halos.length);
      common(spray,shot);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.POINTS,0,12*drops);
      gl.depthMask(true); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS);
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
};
