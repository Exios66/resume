import{compile as J,complete as le,waterLight as Q}from"./render-passes.js?v=1b2231f693";import{hall as g,pool as r,alcoves as he,bench as A,doorway as de,piers as B,pierRadius as D,desk as d,hours as N,between as fe}from"./poolroom.js?v=3c6c03a27e";import{water as pe,across as me,along as ve}from"./ripples.js?v=3ca1df52c5";const o=e=>Number(e).toFixed(4),T=(...e)=>"vec2("+e.map(o).join()+")",U=(...e)=>"vec3("+e.map(o).join()+")",be=(...e)=>"vec4("+e.map(o).join()+")",E=[...he,de],l=E.length,ue={n:0,w:1,e:2,s:3},j=["tile","floor","grout","plaster","ceiling","basin","water","absorb","warm","cool","accent","air","haze","lamp","high","low","dusk","glowing","pink","blue","desk","screen"],M=["cove","alcove","sun","neon","lamps","shimmer","mist","sky","bright"],S=E.map(({wall:e,at:s,spring:f,half:i})=>{const u=f*.72,m={n:[0,-1],s:[0,1],w:[1,0],e:[-1,0]}[e];return{z:u,out:m,at:e==="n"?[s,g.y[1]]:e==="s"?[s,g.y[0]]:[e==="w"?g.x[0]:g.x[1],s],wide:2*i*(f+i*.7)}}),[ee,te]=d.facing,oe=`#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.,0.,1.); }`,xe=`#version 300 es
precision highp float;
uniform vec4 eye;
uniform float stature, lift, clockTime;
uniform vec2 scale, extent;
uniform sampler2D surface, screen;
uniform vec3 hue[${j.length}], shine[${l}];
uniform float amount[${M.length}];
out vec4 color;
${Q}
${j.map((e,s)=>"#define c_"+e+" hue["+s+"]").join(`
`)}
${M.map((e,s)=>"#define a_"+e+" amount["+s+"]").join(`
`)}
const vec3 lo=${U(g.x[0],g.y[0],0)}, hi=${U(g.x[1],g.y[1],g.z)};
const vec2 poolLo=${T(r.x[0],r.y[0])}, poolHi=${T(r.x[1],r.y[1])};
const float waterZ=${o(r.level)}, bedZ=${o(r.floor)}, treadY=${o(r.tread)}, riseZ=${o(r.rise)};
// Middle along the wall, half width, spring, depth; then the wall each is in, and whether it has a bench.
const vec4 nook[${l}]=vec4[](${E.map(e=>be(e.at,e.half,e.spring,e.deep)).join()});
const int side[${l}]=int[](${E.map(e=>ue[e.wall]).join()});
const bool seat[${l}]=bool[](${E.map(e=>!!e.bench).join()});
const vec3 mouth[${l}]=vec3[](${S.map(e=>U(...e.at,e.z)).join()});
const vec2 outward[${l}]=vec2[](${S.map(e=>T(...e.out)).join()});
const float wide[${l}]=float[](${S.map(e=>o(e.wide)).join()});
const vec2 pier[${B.length}]=vec2[](${B.map(e=>T(...e)).join()});
const vec3 station=${U(d.x,d.y,d.top)};
const vec2 front=${T(ee,te)}, right=${T(-te,ee)};
const float far=1e4;
// What a line of sight has met.
const int WALL=0, FLOOR=1, CEILING=2, LEDGE=3, WATER=4, KERB=5, PIER=6, INNER=7, BACK=8, BENCH=9, CUSHION=10, PROP=11;
struct Hit { float t; vec3 n; int kind; int room; vec3 at; };

vec3 inward(int w, vec3 p) { return w==0 ? vec3(p.x,p.y-hi.y,p.z) : w==1 ? vec3(p.y,lo.x-p.x,p.z) : w==2 ? vec3(p.y,p.x-hi.x,p.z) : vec3(p.x,lo.y-p.y,p.z); }
vec3 turned(int w, vec3 d) { return w==0 ? d : w==1 ? vec3(d.y,-d.x,d.z) : w==2 ? vec3(d.y,d.x,d.z) : vec3(d.x,-d.y,d.z); }
vec3 back(int w, vec3 n) { return w==0 ? n : w==1 ? vec3(-n.y,n.x,n.z) : w==2 ? vec3(n.y,n.x,n.z) : vec3(n.x,-n.y,n.z); }
// How far a point of a wall lies outside an arch cut in it: below 0 in the opening.
float outside(vec2 p, vec4 b) { return p.y>b.z ? length(vec2(p.x,p.y-b.z))-b.y : abs(p.x)-b.y; }

// Within an alcove. Gives false when the line leaves by its mouth, t away.
bool within(vec3 o, vec3 d, int i, inout Hit h) {
  vec4 b=nook[i];
  int w=side[i];
  vec3 p=inward(w,o), e=turned(w,d), n;
  p.x-=b.x;
  float s;
  bool stays=e.y>0.;
  h.t=stays ? (b.w-p.y)/e.y : max(0.,-p.y/e.y);
  n=vec3(0.,-1.,0.);
  h.kind=BACK;
  if (e.z<0. && (s=-p.z/e.z)<h.t) { h.t=s; n=vec3(0.,0.,1.); h.kind=FLOOR; stays=true; }
  s=((e.x>0. ? b.y : -b.y)-p.x)/e.x;
  if (s<h.t && p.z+e.z*s<b.z) { h.t=s; n=vec3(-sign(e.x),0.,0.); h.kind=INNER; stays=true; }
  vec2 c=vec2(p.x,p.z-b.z), g=e.xz;
  float A=dot(g,g), B=dot(c,g), D=B*B-A*(dot(c,c)-b.y*b.y);
  if (D>0. && A>1e-7) {
    s=(sqrt(D)-B)/A;
    if (s<h.t && c.y+g.y*s>=0.) { h.t=s; vec2 r=(c+g*s)/b.y; n=vec3(-r.x,0.,-r.y); h.kind=INNER; stays=true; }
  }
  if (seat[i]) {
    float edge=b.w-${o(A.deep)};
    if (e.y>0. && (s=(edge-p.y)/e.y)>0. && s<h.t && p.z+e.z*s<${o(A.high)}) { h.t=s; n=vec3(0.,-1.,0.); h.kind=BENCH; stays=true; }
    if (e.z<0. && (s=(${o(A.high)}-p.z)/e.z)>0. && s<h.t && p.y+e.y*s>edge-.03) { h.t=s; n=vec3(0.,0.,1.); h.kind=CUSHION; stays=true; }
  }
  h.at=p+e*h.t;
  h.n=back(w,n);
  h.room=i;
  return stays;
}

float box(vec3 p, vec3 b, float r) { vec3 q=abs(p)-b+r; return length(max(q,0.))+min(0.,max(q.x,max(q.y,q.z)))-r; }
// The desk and the computer, in their own frame: right, front, up from the desk's top.
float machine(vec3 p) {
  float body=box(p-vec3(-.02,-.10,.32),vec3(.255-.16*clamp((-.05-p.y)/.42,0.,1.),.27,.215-.13*clamp((-.05-p.y)/.42,0.,1.)),.03);
  // The bezel stands proud of the glass, which bulges a little.
  body=max(body,-box(p-vec3(-.02,.175,.335),vec3(.188,.045,.142),.02));
  body=min(body,length(p-vec3(-.02,-.87,.335))-1.012);
  body=max(body,box(p-vec3(-.02,-.10,.32),vec3(.255,.27,.215),.02));
  float stand=box(p-vec3(-.02,-.08,.055),vec3(.23,.22,.045),.015);
  float keys=box(vec3(p.x-.03,p.y-.31,p.z-.022-.12*(.31-p.y)*.3),vec3(.22,.075,.016),.010);
  return min(min(body,stand),keys);
}
float table(vec3 p) {
  float top=box(p+vec3(0.,0.,.028),vec3(${o(d.half[0])},${o(d.half[1])},.028),.022);
  vec3 q=vec3(abs(p.x)-${o(d.half[0]-.1)},p.y,p.z+${o(d.top/2+.02)});
  return min(top,box(q,vec3(.035,${o(d.half[1]-.06)},${o(d.top/2-.03)}),.025));
}
float things(vec3 p) { return min(machine(p),table(p)); }

// A line along an axis would divide by nothing where it meets a wall. It is turned by a hair, to the side it already leans.
vec3 steady(vec3 d) { return mix(d,mix(vec3(-1e-5),vec3(1e-5),step(0.,d)),1.-step(vec3(1e-5),abs(d))); }
Hit trace(vec3 o, vec3 d) {
  d=steady(d);
  Hit h;
  h.room=-1;
  float gone=0.;
  // A line can begin inside an alcove: from its bench, or off its tiles.
  if (o.x<lo.x || o.x>hi.x || o.y<lo.y || o.y>hi.y) {
    int w=o.y>hi.y ? 0 : o.x<lo.x ? 1 : o.x>hi.x ? 2 : 3;
    for (int i=0;i<${l};i++) if (side[i]==w && abs(inward(w,o).x-nook[i].x)<=nook[i].y+.01) {
      if (within(o,d,i,h)) return h;
      gone=h.t+1e-3;
      o+=d*gone;
      break;
    }
    h.room=-1;
  }
  vec3 s=(mix(lo,hi,step(0.,d))-o)/d, p;
  h.t=min(min(s.x,s.y),s.z);
  p=o+d*h.t;
  h.at=p;
  if (h.t==s.z) {
    h.n=vec3(0.,0.,-sign(d.z));
    if (d.z<0.) {
      h.kind=FLOOR;
      if (all(greaterThan(p.xy,poolLo)) && all(lessThan(p.xy,poolHi))) {
        // Down past the edge, to the water or to the inner face of the kerb.
        vec2 e=(mix(poolLo,poolHi,step(0.,d.xy))-p.xy)/d.xy;
        float down=waterZ/d.z, out1=min(e.x,e.y);
        if (down<out1) { h.kind=WATER; h.t+=down; }
        else { h.kind=KERB; h.t+=out1; h.n=e.x<e.y ? vec3(-sign(d.x),0.,0.) : vec3(0.,-sign(d.y),0.); }
      }
    } else {
      // The ceiling rises to the middle in three steps, each open to the one above it.
      h.kind=CEILING;
      vec2 in0=vec2(0.);
      float z=hi.z;
      for (int k=0;k<3;k++) {
        vec2 in1=in0+(k==0 ? vec2(1.05) : vec2(.62));
        if (any(lessThan(p.xy,lo.xy+in1)) || any(greaterThan(p.xy,hi.xy-in1))) break;
        float up=.30/d.z;
        vec2 e=(mix(lo.xy+in1,hi.xy-in1,step(0.,d.xy))-p.xy)/d.xy;
        float out1=min(e.x,e.y);
        h.room=k;
        if (out1<up) { h.t+=out1; h.kind=LEDGE; h.n=e.x<e.y ? vec3(-sign(d.x),0.,0.) : vec3(0.,-sign(d.y),0.); break; }
        h.t+=up;
        p=o+d*h.t;
        in0=in1;
      }
    }
  } else {
    h.kind=WALL;
    int w=h.t==s.y ? (d.y>0. ? 0 : 3) : (d.x<0. ? 1 : 2);
    h.n=back(w,vec3(0.,-1.,0.));
    vec3 q=inward(w,p);
    h.at=q;
    for (int i=0;i<${l};i++) if (side[i]==w && outside(vec2(q.x-nook[i].x,q.z),nook[i])<0.) {
      float before=h.t;
      within(p,d,i,h);
      h.t+=before;
      break;
    }
  }
  for (int i=0;i<${B.length};i++) {
    vec2 c=o.xy-pier[i];
    float A=dot(d.xy,d.xy), B=dot(c,d.xy), D=B*B-A*(dot(c,c)-${o(D**2)});
    if (D<=0.) continue;
    float t=(-B-sqrt(D))/A;
    if (t>0. && t<h.t) { h.t=t; h.n=vec3((c+d.xy*t)/${o(D)},0.); h.kind=PIER; h.room=i; }
  }
  // The computer is marched, and only by the lines that come near it.
  vec3 c=o-station-vec3(0.,0.,-.08);
  float B=dot(c,d), D=B*B-dot(c,c)+1.;
  if (D>0. && -B+sqrt(D)>0. && -B-sqrt(D)<h.t) {
    vec3 q=vec3(dot(o.xy-station.xy,right),dot(o.xy-station.xy,front),o.z-station.z), e=vec3(dot(d.xy,right),dot(d.xy,front),d.z);
    float t=max(0.,-B-sqrt(D)), end=min(h.t,-B+sqrt(D)), r=1.;
    for (int i=0;i<44 && t<end;i++) { r=things(q+e*t); if (r<.0012) break; t+=r*.92; }
    if (r<.004 && t<end) {
      q+=e*t;
      vec2 g=vec2(1.,-1.)*.0015;
      vec3 n=normalize(g.xyy*things(q+g.xyy)+g.yyx*things(q+g.yyx)+g.yxy*things(q+g.yxy)+g.xxx*things(q+g.xxx));
      h.t=t; h.kind=PROP; h.at=q; h.room=-1;
      h.n=vec3(right*n.x+front*n.y,n.z);
    }
  }
  h.t+=gone;
  return h;
}

// Square tiles of a size with a grout line between them, never finer than the picture can show. blur: how broad a pixel
// is there. Gives the tile's own shade, the share of grout, and how its edges lean.
struct Tile { float shade, joint; vec2 lean; };
Tile tiled(vec2 p, float size, float gap, float blur) {
  vec2 g=p/size, cell=floor(g), at=(fract(g)-.5)*size, edge=size*.5-abs(at);
  float line=min(edge.x,edge.y), e=blur*.75+.0006, plain=smoothstep(.35,1.1,blur/size);
  Tile t;
  t.joint=mix(1.-smoothstep(gap*.5-e,gap*.5+e,line),2.*gap/size,plain);
  vec2 r=vec2(hash(cell),hash(cell+19.7))-.5;
  t.shade=1.+.075*r.x*(1.-plain);
  // Each tile is set a hair out of true, and rounds off toward its edges.
  t.lean=(r*.026+sign(at)*(1.-smoothstep(gap*.5,gap*.5+size*.10,edge))*.34)*(1.-smoothstep(.10,.5,blur/size));
  return t;
}

vec4 sheet(vec2 p) { return texture(surface,(p-poolLo)/(poolHi-poolLo)); }
// The slope of the water: the swells and rings it carries, then ripples too fine for its cells, which level out far off.
vec2 slope(vec2 p, float away) {
  vec2 g=sheet(p).yz*1.15;
  float fine=exp(-away*.085), t=clockTime;
  g+=fine*(.020*vec2(.62,.78)*cos(dot(p,vec2(.62,.78))*5.3-t*2.1)+.017*vec2(-.83,.55)*cos(dot(p,vec2(-.83,.55))*8.1+t*2.7+1.3)+.012*vec2(.97,-.2)*cos(dot(p,vec2(.97,-.2))*12.7-t*3.4+4.));
  vec2 q=p*.27;
  float h=lightNet(q,t,1.4);
  return g+(.25+.75*fine)*.055*vec2(lightNet(q+vec2(.02,0.),t,1.4)-h,lightNet(q+vec2(0.,.02),t,1.4)-h);
}
// The light the moving water gathers and throws, at a place on it.
float gathered(vec2 p, float blur) {
  vec4 s=sheet(clamp(p,poolLo+.06,poolHi-.06));
  float n=lightNet(p*.19+s.yz*.55,clockTime,blur);
  return max(0.,n*n*1.25+n*.30-s.w*.05);
}

// What the pool throws up onto the walls, the vaults and the ceiling.
vec3 thrown(vec3 p, vec3 n) {
  vec2 q=clamp(p.xy,poolLo+.4,poolHi-.4), off=p.xy-q;
  vec3 v=vec3(q,waterZ)-p;
  float d=dot(v,v), facing=max(0.,dot(n,v*inversesqrt(d)));
  // A wall is lit from the water before it: the higher up, the further out.
  vec2 at=q-off*.7-off/(length(off)+.8)*p.z*.7;
  float net=gathered(at,1.3+.10*sqrt(d));
  return mix(c_water,c_lamp,.55)*a_shimmer*(.16+1.5*net)*(.14+.86*facing)*(n.z>.5 ? .4 : 1.)*2.1/(1.8+.13*d);
}
// Light on a surface from everything in the hall, and the highlights it leaves on a glaze. r: the line mirrored in it.
vec3 lit(vec3 p, vec3 n, vec3 r, float gloss, out vec3 spark) {
  float high=clamp(p.z/hi.z,0.,1.15);
  vec3 sum=c_air*a_sky*(.62+.38*n.z)+c_cool*a_cove*(.40+.60*max(0.,n.z)+.20*(1.-abs(n.z)))*(.50+.42*high*high);
  spark=vec3(0.);
  for (int i=0;i<${l};i++) {
    vec3 v=mouth[i]-p;
    float d=dot(v,v);
    v*=inversesqrt(d+1e-4);
    float leaves=max(0.,-dot(outward[i],v.xy));
    sum+=shine[i]*wide[i]*(.06+.94*max(0.,dot(n,v)))*(.10+.90*leaves)/(3.14*(d+wide[i]*.30));
    if (gloss>0.) spark+=shine[i]*pow(max(0.,dot(r,v)),60.)*leaves*.55;
  }
  sum+=thrown(p,n);
  // Corners hold a little less light.
  vec3 a=exp(-1.5*max(vec3(0.),min(p-lo,hi+vec3(0.,0.,.9)-p)))*(1.-abs(n));
  sum*=(1.-.30*a.x)*(1.-.30*a.y)*(1.-.36*a.z);
  for (int i=0;i<${B.length};i++) if (n.z>.5) sum*=1.-.42*exp(-3.2*max(0.,length(p.xy-pier[i])-${o(D)}));
  if (n.z>.5 && p.z<.1) {
    vec2 q=abs(vec2(dot(p.xy-station.xy,right),dot(p.xy-station.xy,front)))-vec2(${o(d.half[0])},${o(d.half[1])});
    sum*=1.-.60*exp(-4.5*max(0.,max(q.x,q.y)));
  }
  return sum;
}
// Light inside an alcove, from the lamp hidden over its mouth and from the hall before it. q: the place in its own frame.
vec3 nookLight(vec3 q, vec3 n, int i) {
  vec4 b=nook[i];
  vec3 v=vec3(0.,b.w*.30,b.z+b.y*.55)-q;
  float d=dot(v,v), facing=max(0.,dot(n,v*inversesqrt(d)));
  bool sunset=i==0;
  vec3 own=c_warm*a_alcove*(sunset ? 1.-.85*min(1.,a_sun) : 1.)*(.20+.95*facing)*4.2/(.9+d);
  if (sunset) own+=mix(c_low,c_high,.45)*a_sun*(.35+.8*max(0.,n.y*-.2+.4))*1.5;
  // What comes in at the mouth fades toward the back.
  vec3 hallway=(c_air*a_sky+c_cool*a_cove*.55+c_lamp*a_shimmer*.10)*exp(-.55*q.y);
  float deep=1.-.34*exp(-2.6*max(0.,b.w-q.y)), low=1.-.36*exp(-2.4*q.z);
  return (own+hallway)*(n.y<-.5 ? 1. : deep)*(n.z>.5 ? 1. : low);
}

struct Look { vec3 rgb; vec3 n; float gloss; float glow; };
// The sun on the back wall of the great alcove, cut by bars that broaden as it sinks.
vec3 evening(vec2 p, float blur, inout float glow) {
  const float r=2.28, mid=2.45;
  vec3 sky=mix(c_glowing,c_dusk,smoothstep(.2,5.,p.y))*1.1;
  float u=(p.y-mid)/r, d=length(vec2(p.x,p.y-mid)), disc=1.-smoothstep(r-blur-.008,r+blur+.008,d);
  float bar=(.30-u)*4.6, cut=u<.30 ? smoothstep(-.02-blur*3.,.02+blur*3.,fract(bar)-(1.-.115*(bar+.55))) : 0.;
  vec3 face=mix(c_low,c_high,smoothstep(-.75,.85,u))*2.3;
  sky+=mix(c_low,c_high,.35)*.55*exp(-1.6*max(0.,d-r));
  glow=max(glow,disc*(1.-cut)*.55*a_sun);
  return mix(sky,face,disc*(1.-cut));
}
// The rotunda beyond the door: warm light through brass bars.
vec3 beyond(vec2 p, vec4 b, float blur, inout float glow) {
  float e=blur+.004;
  vec2 q=vec2(p.x,p.y-b.z);
  float bar=q.y>0. ? min(abs(length(q)-.32)*1.,abs(sin(atan(q.y,q.x)*4.))*length(q)*.25) : min(abs(abs(q.x)-.44),abs(fract(p.y/.72+.5)-.5)*.72);
  bar=min(min(bar,abs(p.x)),abs(q.y));
  float pane=smoothstep(.016-e,.016+e,bar);
  glow=.45*pane;
  return mix(vec3(.30,.17,.05),vec3(1.5,1.02,.50),pane);
}

Look look(vec3 o, vec3 d, Hit h, float spread) {
  Look k;
  vec3 p=o+d*h.t, n=h.n, base, spark;
  k.glow=0.;
  k.gloss=0.;
  float slant=max(.06,abs(dot(n,d))), blur=h.t*spread/slant;
  if (h.kind==PROP) {
    vec3 q=h.at;
    bool wood=table(q)<machine(q);
    base=wood ? c_desk : vec3(.70,.56,.42);
    k.gloss=wood ? .5 : .06;
    k.n=n;
    // Keys in rows, on the board before the screen.
    if (!wood && q.y>.24 && n.z>.5) { vec2 g=vec2(q.x-.03,q.y-.31)/vec2(.0295,.030); g.x+=.3*floor(g.y); base*=mix(.52,1.12,(1.-smoothstep(.30,.40,max(abs(fract(g.x)-.5),abs(fract(g.y)-.5))))); }
    if (!wood && q.y>.10 && q.z<.10 && q.z>.02 && abs(q.x-.12)<.05 && abs(q.z-.055)<.006) base=vec3(.08);
    vec3 r=reflect(d,n);
    k.rgb=base*lit(p,n,r,1.,spark)*.9+spark*k.gloss*.35;
    vec2 s=vec2((q.x+.02)/.180,(q.z-.335)/.134);
    if (!wood && q.y>.10 && max(abs(s.x),abs(s.y))<1.02) {
      vec3 picture=texture(screen,vec2(.5+.5*s.x,.5-.5*s.y)).rgb;
      picture*=picture;
      float scan=.86+.14*sin(q.z*2600.)*(1.-smoothstep(.0006,.002,blur));
      float edge=(1.-smoothstep(.92,1.02,abs(s.x)))*(1.-smoothstep(.90,1.02,abs(s.y)));
      k.rgb=(c_screen*.22+picture*1.7)*scan*edge+spark*.10;
      k.glow=.16*edge*dot(picture,vec3(.4));
      k.gloss=.10;
    } else if (!wood || q.y>-.2) {
      // The glass lights its own bezel, the keys and the desk before it.
      vec3 v=vec3(-.02,.16,.335)-q;
      float e=dot(v,v);
      k.rgb+=base*mix(c_screen,c_accent,.35)*max(0.,.25+dot(vec3(dot(n.xy,right),dot(n.xy,front),n.z),v*inversesqrt(e)))*.05/(.04+e)*smoothstep(-.05,.1,q.y);
    }
    return k;
  }
  Tile t;
  vec3 light, along1=vec3(1.,0.,0.), up=vec3(0.,0.,1.);
  if (h.kind==FLOOR) {
    t=tiled(p.xy,.30,.012,blur);
    // The kerb round the pool is laid in small tiles, a border and a line of colour.
    vec2 e=max(poolLo-p.xy,p.xy-poolHi);
    float rim=max(e.x,e.y);
    base=mix(c_floor,c_tile,.35);
    if (rim<${o(r.coping)}) { t=tiled(p.xy,.10,.008,blur); base=c_tile*1.04; }
    if (rim>.20 && rim<${o(r.coping)}) base=mix(base,c_basin,.75);
    up=vec3(0.,1.,0.);
    k.gloss=.62;
  } else if (h.kind==KERB) {
    vec2 q=vec2(abs(n.x)>.5 ? p.y : p.x,p.z);
    t=tiled(q,.10,.008,blur);
    base=c_tile;
    along1=abs(n.x)>.5 ? vec3(0.,1.,0.) : along1;
    k.gloss=.3;
  } else if (h.kind==PIER) {
    float a=atan(n.y,n.x)*${o(D)};
    t=tiled(vec2(a,p.z),.1361,.012,blur);
    base=c_tile;
    along1=vec3(-n.y,n.x,0.);
    k.gloss=.5;
    // A plain ring at its head and its foot.
    if (abs(p.z-3.2)>2.95) { base=c_tile*.94; t.joint*=0.; t.lean*=0.; }
  } else if (h.kind==WALL) {
    int w=n.y<-.5 ? 0 : n.x>.5 ? 1 : n.x<-.5 ? 2 : 3;
    vec2 q=h.at.xz;
    t=tiled(q,.15,.012,blur);
    along1=back(w,vec3(1.,0.,0.));
    float gap=9.;
    int near=-1;
    for (int i=0;i<${l};i++) if (side[i]==w) { float g=outside(vec2(q.x-nook[i].x,q.y),nook[i]); if (g<gap) { gap=g; near=i; } }
    // Tile to shoulder height, a rail, then plaster; and round every arch a raised band.
    base=c_tile;
    k.gloss=.5;
    float e=blur+.003, plaster=smoothstep(1.95-e,1.95+e,q.y);
    base=mix(base,c_plaster,plaster);
    t.joint*=1.-plaster; t.lean*=1.-plaster; t.shade=mix(t.shade,1.,plaster);
    k.gloss*=1.-plaster;
    float rail=1.-smoothstep(.045-e,.045+e,abs(q.y-1.95));
    base=mix(base,c_basin*.9+.08,rail); t.joint*=1.-rail;
    float band=1.-smoothstep(.23-e,.23+e,gap);
    base=mix(base,c_tile*1.02,band); t.joint*=1.-band; t.lean*=1.-band;
    base*=1.-.30*band*(1.-smoothstep(.0,.018+e,abs(gap-.215)))-.16*band*(1.-smoothstep(0.,.02+e,abs(gap-.10)));
    // The moulding under the ceiling.
    float m=hi.z-q.y;
    if (m<.42) { base=mix(c_plaster,c_ceiling,.5)*(1.05-.35*(1.-smoothstep(.0,.10,abs(fract(m/.14)-.5)*.14-.045))); t.joint=0.; }
    vec3 r=reflect(d,n);
    if (near>=0) {
      // A tube of light follows the arch, a hand's breadth outside it, and lights the wall round it.
      vec3 tube=near%2==0 ? c_pink : c_blue;
      float g=abs(gap-.34), on=a_neon*(w==3 ? 0. : 1.), core=1.-smoothstep(.016-blur*.5,.026+blur,g);
      vec3 wash=tube*on*(.030/(.012+g*g*1.6+g*.10))*.16;
      light=lit(p,n,r,k.gloss,spark)+wash*3.2;
      k.n=normalize(n+along1*t.lean.x+up*t.lean.y);
      k.rgb=mix(base*t.shade,c_grout,t.joint)*light+spark*k.gloss*.4+wash*.10;
      k.rgb=mix(k.rgb,tube*2.6+on*.5,core*on);
      k.glow=max(core*on*.8,.05*on*exp(-g*6.));
      return k;
    }
  } else if (h.kind==CEILING || h.kind==LEDGE) {
    // Behind the lip of each step a light is hidden, which washes the step above it from the edge in.
    vec2 a=min(p.xy-lo.xy,hi.xy-p.xy);
    float edge=min(a.x,a.y);
    int k1=h.kind==LEDGE ? h.room+1 : h.room+1;
    float from=k1==0 ? 0. : k1==1 ? 1.05 : k1==2 ? 1.67 : 2.29;
    base=c_ceiling;
    light=lit(p,n,d,0.,spark);
    float wash=k1==0 ? 0. : h.kind==LEDGE ? .75 : exp(-1.05*(edge-from));
    light+=(c_cool*.8+c_air*.5+c_accent*.12)*(a_cove*1.25+.16)*wash;
    if (k1==0) { float s=abs(edge-.93); light*=1.-.22*(1.-smoothstep(.0,.05+blur,s)); }
    k.n=n;
    k.rgb=base*light;
    return k;
  } else {
    // An alcove, from here on.
    int i=h.room;
    vec4 b=nook[i];
    vec3 q=h.at;
    bool door=i==${l-1};
    int w=side[i];
    vec3 m=turned(w,n);
    if (h.kind==BACK && door) { k.n=n; k.rgb=beyond(q.xz,b,blur,k.glow); return k; }
    if (h.kind==BACK) t=tiled(q.xz,.20,.012,blur);
    else if (h.kind==CUSHION || h.kind==BENCH) t=tiled(h.kind==BENCH ? q.xz : q.xy,h.kind==BENCH ? .15 : .56,.012,blur);
    else { float a=q.z>b.z ? b.z+atan(q.z-b.z,abs(q.x))*b.y : q.z; t=tiled(vec2(q.y,a),.15,.012,blur); }
    base=door ? vec3(.75,.62,.50) : mix(c_tile,vec3(.92,.91,.88),.5);
    k.gloss=.35;
    if (h.kind==CUSHION) { base=mix(c_accent,c_desk,.45); t.lean*=.4; t.joint*=.5; k.gloss=0.; }
    light=door ? vec3(1.1,.75,.40)*(.35+.65*q.y/b.w) : nookLight(q,m,i);
    if (h.kind==CUSHION || h.kind==BENCH) light*=h.kind==BENCH ? .62+.38*q.z/${o(A.high)} : 1.-.35*exp(-5.*(b.w-q.y));
    k.n=n;
    k.rgb=mix(base*t.shade,mix(c_grout,base,.45),t.joint)*light;
    if (i==0 && h.kind==BACK) { float glow=0.; vec3 set=evening(q.xz,blur,glow); k.rgb=mix(k.rgb,set,min(1.,a_sun*1.25)); k.glow=glow; k.gloss=0.; }
    return k;
  }
  // The floor of an alcove is the hall's own, lit from within.
  vec3 m=normalize(n+along1*t.lean.x+up*t.lean.y), r=reflect(d,m);
  light=lit(p,m,r,k.gloss,spark);
  if (h.kind==FLOOR && h.room>=0) {
    float deep=smoothstep(0.,1.3,h.at.y);
    light=mix(light,h.room==${l-1} ? vec3(1.1,.75,.4) : nookLight(h.at,vec3(0.,0.,1.),h.room),deep);
    spark*=1.-deep;
  }
  k.n=m;
  k.gloss*=1.-.8*t.joint;
  k.rgb=mix(base*t.shade,c_grout,t.joint)*light+spark*k.gloss*.35;
  return k;
}

// Below the surface: the line bends, meets the steps, a wall or the bed, and loses its reds on the way.
vec3 under(vec3 p, vec3 d, float spread, float away) {
  d=steady(d);
  vec2 e=(mix(poolLo,poolHi,step(0.,d.xy))-p.xy)/d.xy;
  float down=(bedZ-p.z)/min(d.z,-1e-3), t=min(min(e.x,e.y),down);
  vec3 n=t==down ? vec3(0.,0.,1.) : e.x<e.y ? vec3(-sign(d.x),0.,0.) : vec3(0.,-sign(d.y),0.);
  for (int k=1;k<=${r.steps};k++) {
    float y=treadY*float(${r.steps}-k+1), z=waterZ-riseZ*float(${r.steps}-k+1)+${o(r.rise*.55)}, s=(z-p.z)/min(d.z,-1e-3);
    if (s>=0. && s<t && p.y+d.y*s<y) { t=s; n=vec3(0.,0.,1.); }
    s=(y-p.y)/d.y;
    if (d.y<0. && s>=0. && s<t && p.z+d.z*s<z) { t=s; n=vec3(0.,1.,0.); }
  }
  vec3 at=p+d*t;
  float blur=(away+t)*spread/max(.12,abs(dot(n,d)));
  vec2 q=n.z>.5 ? at.xy : abs(n.x)>.5 ? at.yz : at.xz;
  Tile tile=tiled(q,.15,.012,blur);
  float deep=waterZ-at.z;
  vec3 lose=-log(clamp(c_absorb,.05,.98))*1.05;
  // Daylight and the cove come down through the surface, gathered into a net; lamps shine along both long walls.
  float net=gathered(at.xy-d.xy*.2,.35+blur*3.);
  vec3 light=(c_cool*a_cove*.9+c_air*a_sky*1.2)*(.55+1.15*net)*exp(-lose*deep)*(n.z>.5 ? 1. : .62);
  float ly=(fract(at.y/3.+.5)-.5)*3., lx=min(at.x-poolLo.x,poolHi.x-at.x), lz=at.z-(waterZ-.52), lamp=ly*ly+lx*lx+lz*lz;
  light+=c_lamp*a_lamps*(1.15/(.30+lamp)+.24)*(.55+.9*net)*(n.z>.5 ? .55+.45*exp(-lx) : 1.);
  if (a_sun>0.) light+=mix(c_low,c_high,.4)*a_sun*.55*(.4+net);
  vec3 base=c_basin;
  if (n.z>.5 && at.z>bedZ+.01) {
    // The treads are pale, and each has a white lip to find with the foot.
    float lip=treadY-mod(at.y,treadY);
    base=mix(base,c_tile,.28+.60*(1.-smoothstep(.07,.08+blur,lip)));
  }
  vec3 rgb=mix(base*tile.shade,c_grout,tile.joint*.75)*light;
  if (abs(n.x)>.5 && a_lamps>.05) { float r=length(vec2(ly,lz)), g=1.-smoothstep(.10,.12+blur,r); rgb=mix(rgb,(c_lamp*1.5+.6)*min(1.6,a_lamps*1.6),g); }
  vec3 kept=exp(-lose*t);
  vec3 body=c_water*c_absorb*(c_cool*a_cove*.34+c_air*a_sky*.30+c_lamp*a_lamps*.20);
  return rgb*kept+body*(1.-exp(-t*.55));
}

// Tone: bright things ease toward white instead of clipping.
vec3 film(vec3 c) { c*=.92; return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }

void main() {
  vec2 ndc=gl_FragCoord.xy/extent*2.-1.;
  vec3 o=vec3(eye.xy,stature), ahead=vec3(eye.zw,0.), aside=vec3(eye.w,-eye.z,0.);
  vec3 d=normalize(ahead+aside*(ndc.x/scale.x)+vec3(0.,0.,(ndc.y-lift)/scale.y));
  float spread=2./(extent.y*scale.y);
  Hit h=trace(o,d);
  vec3 p=o+d*h.t, rgb;
  float glow=0.;
  if (h.kind==WATER) {
    vec2 g=slope(p.xy,h.t);
    vec3 n=normalize(vec3(-g,1.));
    float c=max(.02,-dot(n,d)), fresnel=.02+.98*pow(max(0.,1.-c),5.);
    vec3 r=reflect(d,n);
    r.z=max(r.z,.012);
    r=normalize(r);
    Hit m=trace(p+vec3(0.,0.,.02),r);
    Look k=look(p,r,m,spread*3.);
    vec3 below=under(p,refract(d,n,.7502),spread,h.t);
    rgb=mix(below,k.rgb,fresnel);
    glow=k.glow*fresnel*.55;
    // Where the water leaves the edge it is a hair brighter, as a film climbs the tile.
    vec2 e=min(p.xy-poolLo,poolHi-p.xy);
    rgb+=c_water*.10*(1.-smoothstep(0.,.035+h.t*spread*2.,min(e.x,e.y)))*(a_cove+a_sky);
  } else {
    Look k=look(o,d,h,spread);
    rgb=k.rgb;
    glow=k.glow;
    float c=max(0.,-dot(k.n,d)), share=k.gloss*(.045+.80*pow(max(0.,1.-c),4.));
    if (share>.022) {
      vec3 r=reflect(d,k.n);
      if (dot(r,h.n)<.01) r=normalize(r+h.n*(.02-dot(r,h.n)));
      vec3 from=p+h.n*.012;
      Hit m=trace(from,r);
      Look s;
      if (m.kind==WATER) s.rgb=c_water*c_basin*(c_cool*a_cove+c_air*a_sky+c_lamp*a_lamps*.6)*.7; else s=look(from,r,m,spread*6.);
      rgb=mix(rgb,s.rgb,share);
      glow=max(glow,s.glow*share*.5);
    }
  }
  // Warm air stands in the hall, thickest over the water, and drifts.
  float low=0.;
  if (d.z<.25) {
    float s=min(h.t,(poolHi.y-o.y)*.5/max(.05,abs(d.y)));
    vec2 q=o.xy+d.xy*min(h.t*.78,s+4.);
    vec2 e=smoothstep(vec2(-1.2),vec2(1.2),min(q-poolLo,poolHi-q));
    low=e.x*e.y*exp(-1.25*max(0.,o.z+d.z*h.t*.8))*(.35+.9*noise(q*.55+vec2(clockTime*.05,-clockTime*.08))*noise(q*1.3-clockTime*.06+7.))*(1.-exp(-h.t*.16));
  }
  vec3 mist=c_haze*(c_cool*a_cove*.55+c_air*a_sky+c_lamp*a_shimmer*.10)+mix(c_low,c_high,.4)*a_sun*.16*exp(-.10*max(0.,hi.y-p.y));
  rgb=mix(rgb,mist,min(.85,(1.-exp(-h.t*.010*(1.+a_mist*4.)))+low*a_mist*.85)*(1.-.6*min(1.,glow)));
  rgb=pow(film(rgb*a_bright),vec3(.4545));
  color=vec4(rgb,glow);
}`,ye=`#version 300 es
precision highp float;
uniform sampler2D image;
uniform vec2 texel;
out vec4 color;
${Q}
float light(vec2 p) { return dot(texture(image,p).rgb,vec3(.3,.59,.11)); }
void main() {
  vec2 p=gl_FragCoord.xy*texel;
  ivec2 size=textureSize(image,0);
  vec2 e=1./vec2(size);
  vec4 own=texture(image,p);
  float m=dot(own.rgb,vec3(.3,.59,.11)), a=light(p+e*vec2(-1.,1.)), b=light(p+e), c=light(p-e), d=light(p+e*vec2(1.,-1.));
  float least=min(m,min(min(a,b),min(c,d))), most=max(m,max(max(a,b),max(c,d)));
  if (most-least>max(.035,most*.09)) {
    vec2 way=vec2(c+d-a-b,a+c-b-d);
    way=clamp(way/(min(abs(way.x),abs(way.y))+max((a+b+c+d)*.031,.008)),-6.,6.)*e;
    vec3 near=.5*(texture(image,p-way/6.).rgb+texture(image,p+way/6.).rgb), wide1=.5*near+.25*(texture(image,p-way*.5).rgb+texture(image,p+way*.5).rgb);
    float l=dot(wide1,vec3(.3,.59,.11));
    own.rgb=l<least || l>most ? near : wide1;
  }
  color=vec4(pixelate(own.rgb),own.a);
}`;export const waveSources=[[oe,xe],[oe,ye]];const H={width:320,height:240},ae=[["#ffb1da","#be89f9"],["#a8f1ff","#c79cff"],["#ffd9c2","#e498f1"],["#e7d4ff","#a894f4"]],ge=[[0,"#9488ed"],[.25,"#baedff"],[.46,"#ffffff"],[.53,"#6f4193"],[.6,"#ffcef6"],[1,"#ac6fe4"]],ie=e=>1-Math.abs(2*(e-Math.floor(e))-1),b={w:210,h:105,edge:13};export function saver(e){const s=e*.062,f=e*.0484+.3;return{x:b.edge+(H.width-2*b.edge-b.w)*ie(s),y:b.edge+(H.height-2*b.edge-b.h)*ie(f),sun:(Math.floor(2*s)+Math.floor(2*f))%ae.length}}function we(e,s,f){const{width:i,height:u}=H;if(e.fillStyle="#04060f",e.fillRect(0,0,i,u),f){e.font="700 17px monospace",e.textAlign="left",e.textBaseline="middle",["Morningstar Unlimited","mounting /museum","wave room"].forEach((c,v)=>{e.fillStyle="#fcd34d",e.fillText("OK",20,48+v*30),e.fillStyle="#eee8f8",e.fillText(c,52,48+v*30)}),e.fillStyle="#c4b5fd",e.fillText("museum:~$",20,162),s%1.1<.65&&(e.fillStyle="#eee8f8",e.fillRect(118,152,11,20));return}const{x:m,y:k,sun:q}=saver(s),_=m+b.w/2,h=k+b.h/2,p=b.h*.47,$=e.createLinearGradient(0,h-p,0,h+p);ae[q].forEach((c,v)=>$.addColorStop(v,c)),e.fillStyle=$,e.beginPath(),e.arc(_,h,p,0,2*Math.PI),e.fill(),e.fillStyle="#04060f";for(let c=0;c<5;c++){const v=p*(.018+.012*c);e.fillRect(_-p-1,h+p*(.12+.18*c)-v,2*p+2,2*v)}e.save(),e.translate(_,h),e.transform(1,0,-.24,1,0,0),e.font="900 40px Arial, Helvetica, sans-serif",e.textAlign="center",e.textBaseline="alphabetic";const x=b.w*.9/e.measureText("WAVE GEN").width;e.scale(x,x*1.12);const R=e.createLinearGradient(0,-15,0,15);ge.forEach(c=>R.addColorStop(...c)),e.lineJoin="round",e.lineWidth=7,e.strokeStyle="#0d0a2c",e.strokeText("WAVE GEN",0,14),e.fillStyle=R,e.fillText("WAVE GEN",0,14),e.restore()}const G=16,O=17,X=18,W=5;export function wavePass(e,s){let f,i,u,m,k,q=0,_=0;const h=pe(),p=document.createElement("canvas"),$=p.getContext("2d");Object.assign(p,H);let x=1,R=N[x],c=-W,v=null,I=!1,L=null;const Z=t=>{const a=Math.max(0,Math.min(1,(t-c)/W));return fe(R,N[x],a*a*(3-2*a))};function F(t){const a=e.createTexture();e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,a);for(const n of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T])e.texParameteri(e.TEXTURE_2D,n,e.CLAMP_TO_EDGE);for(const n of[e.TEXTURE_MIN_FILTER,e.TEXTURE_MAG_FILTER])e.texParameteri(e.TEXTURE_2D,n,e.LINEAR);return a}function K(t,a){const n={program:t};for(const w of a)n[w]=e.getUniformLocation(t,w);return n}function ne(){i||(i=K(J(e,...waveSources[0]),["eye","stature","lift","clockTime","scale","extent","hue","shine","amount","surface","screen"]),u=K(J(e,...waveSources[1]),["image","texel"]),e.useProgram(i.program),e.uniform1i(i.surface,G),e.uniform1i(i.screen,O),e.useProgram(u.program),e.uniform1i(u.image,X),f={surface:F(G),screen:F(O)},e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),h.settle())}function V(){m&&(e.deleteTexture(m),e.deleteFramebuffer(k)),m=k=void 0,q=_=0}function se(t,a){t===q&&a===_||(V(),m=F(X),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,t,a),k=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,k),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,m,0),le(e),[q,_]=[t,a])}function re(t){return Float32Array.from(E.flatMap(({wall:a},n)=>{if(a==="s")return[.55,.36,.17];const w=n%2?t.blue:t.pink,z=t.alcove*(n?.62:.62*(1-.85*Math.min(1,t.sun)));return[0,1,2].map(y=>t.warm[y]*z+w[y]*t.neon*.42+(n?0:(t.low[y]*.55+t.high[y]*.45)*t.sun*1.9))}))}return{release:V,get hour(){return x},get time(){return h.time},turn(t,a=(x+1)%N.length,n=!1){return R=Z(t),x=a,c=n?t-W:t,N[x]},wake(t){I=t},touch(t,a,n,w){h.touch(t,a,n,w)},height:h.height,draw({time:t,camera:a,zoom:n,lift:w,w:z,h:y},ce){ne(),L!==null&&t>L&&h.run(Math.min(.15,t-L)),L=t,se(z,y);const C=Z(t);e.disable(e.DEPTH_TEST),e.activeTexture(e.TEXTURE0+G),e.bindTexture(e.TEXTURE_2D,f.surface),e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,me,ve,0,e.RGBA,e.FLOAT,h.draw()),e.activeTexture(e.TEXTURE0+O),e.bindTexture(e.TEXTURE_2D,f.screen);const Y=Math.floor(t*15)*2+I;v!==Y&&(we($,t,I),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,p),e.generateMipmap(e.TEXTURE_2D),v=Y),e.bindFramebuffer(e.FRAMEBUFFER,k),e.viewport(0,0,z,y),e.useProgram(i.program),e.uniform4f(i.eye,...a.slice(0,4)),e.uniform1f(i.stature,a[4]),e.uniform1f(i.lift,w),e.uniform1f(i.clockTime,t),e.uniform2f(i.scale,...n),e.uniform2f(i.extent,z,y),e.uniform3fv(i.hue,j.flatMap(P=>C[P])),e.uniform1fv(i.amount,M.map(P=>C[P])),e.uniform3fv(i.shine,re(C)),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,ce),e.activeTexture(e.TEXTURE0+X),e.bindTexture(e.TEXTURE_2D,m),e.useProgram(u.program),e.uniform2f(u.texel,1/z,1/y),e.drawArrays(e.TRIANGLES,0,3),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0),e.enable(e.DEPTH_TEST)}}}
