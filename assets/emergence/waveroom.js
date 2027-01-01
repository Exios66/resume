// Draws the wave room. The other rooms are meshes; this one is worked out along every line of sight, because what
// makes it is light on water and glazed tile: a line meets the hall, then goes on once more, off the tile or off the
// water and, through the water, down to the floor of the pool. Its plan is in poolroom.js and its water in ripples.js.
import { begin, compile, complete, waterLight } from "./render-passes.js";
import { hall, pool, alcoves, bench, doorway, piers, pierRadius, desk, hours, between } from "./poolroom.js";
import { water, across, along } from "./ripples.js";
import { throughGlass, overheadUnit } from "./firmament.js";

const f = v => Number(v).toFixed(4), v2 = (...v) => "vec2("+v.map(f).join()+")", v3 = (...v) => "vec3("+v.map(f).join()+")", v4 = (...v) => "vec4("+v.map(f).join()+")";
// The floor at the door, a field of small tiles: rings spread from two touches on still water, and cross. Where two crests
// meet, the water stands highest. touches: where. rings: how fast a wave turns over along its way, in radians to the metre.
export const touches = [[-.6,-6.0],[.6,-6.0]], rings = 2*Math.PI/.27;
const field = { half:1.2, from:-6.9, to:-5.1 };
const nooks = [...alcoves,doorway], count = nooks.length, walls = { n:0, w:1, e:2, s:3 };
const colours = ["tile","floor","grout","plaster","ceiling","basin","water","absorb","warm","cool","accent","air","haze","lamp","high","low","dusk","glowing","pink","blue","desk","screen"];
const amounts = ["cove","alcove","sun","neon","lamps","shimmer","mist","sky","bright","cloud","stars"];
// The middle of an opening, from which its light comes, and which way that light goes.
const mouths = nooks.map(({ wall, at, spring, half }) => {
  const z = spring*.72, out = { n:[0,-1], s:[0,1], w:[1,0], e:[-1,0] }[wall];
  return { z, out, at:wall==="n" ? [at,hall.y[1]] : wall==="s" ? [at,hall.y[0]] : [wall==="w" ? hall.x[0] : hall.x[1],at], wide:2*half*(spring+half*.7) };
});
// The computer's own frame: right and front of it, on the plan.
const [fx,fy] = desk.facing;

const vertex = `#version 300 es
void main() { gl_Position=vec4(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.,0.,1.); }`;
const fragment = `#version 300 es
precision highp float;
uniform vec4 eye;
uniform float stature, lift, clockTime;
uniform vec2 scale, extent;
uniform sampler2D surface, screen;
uniform vec3 hue[${colours.length}], shine[${count}];
uniform float amount[${amounts.length}];
out vec4 color;
${waterLight}
${colours.map((name,i) => "#define c_"+name+" hue["+i+"]").join("\n")}
${amounts.map((name,i) => "#define a_"+name+" amount["+i+"]").join("\n")}
const vec3 lo=${v3(hall.x[0],hall.y[0],0)}, hi=${v3(hall.x[1],hall.y[1],hall.z)};
const vec2 poolLo=${v2(pool.x[0],pool.y[0])}, poolHi=${v2(pool.x[1],pool.y[1])};
const float waterZ=${f(pool.level)}, bedZ=${f(pool.floor)}, treadY=${f(pool.tread)}, riseZ=${f(pool.rise)};
// Middle along the wall, half width, spring, depth; then the wall each is in, and whether it has a bench.
const vec4 nook[${count}]=vec4[](${nooks.map(n => v4(n.at,n.half,n.spring,n.deep)).join()});
const int side[${count}]=int[](${nooks.map(n => walls[n.wall]).join()});
const bool seat[${count}]=bool[](${nooks.map(n => !!n.bench).join()});
const vec3 mouth[${count}]=vec3[](${mouths.map(m => v3(...m.at,m.z)).join()});
const vec2 outward[${count}]=vec2[](${mouths.map(m => v2(...m.out)).join()});
const float wide[${count}]=float[](${mouths.map(m => f(m.wide)).join()});
const vec2 pier[${piers.length}]=vec2[](${piers.map(p => v2(...p)).join()});
const vec3 station=${v3(desk.x,desk.y,desk.top)};
const vec2 front=${v2(fx,fy)}, right=${v2(-fy,fx)};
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
    float edge=b.w-${f(bench.deep)};
    if (e.y>0. && (s=(edge-p.y)/e.y)>0. && s<h.t && p.z+e.z*s<${f(bench.high)}) { h.t=s; n=vec3(0.,-1.,0.); h.kind=BENCH; stays=true; }
    if (e.z<0. && (s=(${f(bench.high)}-p.z)/e.z)>0. && s<h.t && p.y+e.y*s>edge-.03) { h.t=s; n=vec3(0.,0.,1.); h.kind=CUSHION; stays=true; }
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
  float top=box(p+vec3(0.,0.,.028),vec3(${f(desk.half[0])},${f(desk.half[1])},.028),.022);
  vec3 q=vec3(abs(p.x)-${f(desk.half[0]-.10)},p.y,p.z+${f(desk.top/2+.02)});
  return min(top,box(q,vec3(.035,${f(desk.half[1]-.06)},${f(desk.top/2-.03)}),.025));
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
    for (int i=0;i<${count};i++) if (side[i]==w && abs(inward(w,o).x-nook[i].x)<=nook[i].y+.01) {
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
    for (int i=0;i<${count};i++) if (side[i]==w && outside(vec2(q.x-nook[i].x,q.z),nook[i])<0.) {
      float before=h.t;
      within(p,d,i,h);
      h.t+=before;
      break;
    }
  }
  for (int i=0;i<${piers.length};i++) {
    vec2 c=o.xy-pier[i];
    float A=dot(d.xy,d.xy), B=dot(c,d.xy), D=B*B-A*(dot(c,c)-${f(pierRadius**2)});
    if (D<=0.) continue;
    float t=(-B-sqrt(D))/A;
    if (t>0. && t<h.t) { h.t=t; h.n=vec3((c+d.xy*t)/${f(pierRadius)},0.); h.kind=PIER; h.room=i; }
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
  for (int i=0;i<${count};i++) {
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
  for (int i=0;i<${piers.length};i++) if (n.z>.5) sum*=1.-.42*exp(-3.2*max(0.,length(p.xy-pier[i])-${f(pierRadius)}));
  if (n.z>.5 && p.z<.1) {
    vec2 q=abs(vec2(dot(p.xy-station.xy,right),dot(p.xy-station.xy,front)))-vec2(${f(desk.half[0])},${f(desk.half[1])});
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
${throughGlass}
float billows(vec2 p) { return .52*noise(p)+.27*noise(p*2.07+5.)+.14*noise(p*4.3+11.)+.07*noise(p*8.9+3.); }
// The open sky over the hall, seen through the glass of its roof. fine: how much of it a pixel holds.
vec3 above(vec3 d, float fine) {
  vec3 e=normalize(d);
  vec3 sky=mix(c_glowing,c_dusk,smoothstep(.05,.90,e.z));
  vec2 q=e.xy/(e.z+.22)*1.7+clockTime*vec2(.006,.003);
  float puff=billows(q), thick=smoothstep(.45,.68,puff), side=billows(q+vec2(.10,.16));
  sky+=aloft(d,fine)*a_stars*1.15*(1.-thick*.8);
  vec3 lit=mix(mix(c_low,c_high,.45),vec3(1.)*1.05,1.-min(1.,a_sun*1.2)*.85);
  vec3 face=mix(sky*.55+lit*.22,lit,clamp(.45+(puff-side)*3.4,0.,1.));
  return mix(sky,face,thick*a_cloud);
}
// The roof light: a long pane with round ends, over the middle of the pool. Below 0 inside it.
float pane(vec2 p) { return length(vec2(p.x,max(0.,abs(p.y-4.2)-4.2)))-2.35; }
// What lies beyond the great alcove: a bay at the hour the computer keeps, its headlands, and the sun going down behind
// it, cut by bars that broaden as it sinks. d: the line of sight, which moves what is far off against the arch.
vec3 evening(vec2 p, vec3 d, float blur, inout float glow) {
  const float r=2.28, mid=2.45, sea=.98;
  p+=clamp(d.xz/max(.2,d.y),vec2(-1.6),vec2(1.6))*1.5;
  bool under_=p.y<sea;
  // The water gives back what stands above it, broken by ripples that close up toward the horizon.
  float down=max(0.,sea-p.y), ripple=0.;
  if (under_) {
    float away=1./(down+.05);
    ripple=noise(vec2(p.x*(2.+away*.8),away*5.+clockTime*.7))-.5;
    p=vec2(p.x+ripple*(.10+down*.9),sea+down*(1.5+ripple*.9));
  }
  vec3 sky=mix(c_glowing,c_dusk,smoothstep(.8,4.9,p.y))*1.1;
  sky+=aloft(vec3(p.x*.16,1.,(p.y-sea)*.17),blur*.2)*a_stars*1.6*smoothstep(1.6,3.2,p.y);
  float u=(p.y-mid)/r, far_=length(vec2(p.x,p.y-mid)), disc=1.-smoothstep(r-blur-.008,r+blur+.008,far_);
  float bar=(.30-u)*4.6, cut=u<.30 ? smoothstep(-.02-blur*3.,.02+blur*3.,fract(bar)-(1.-.115*(bar+.55))) : 0.;
  vec3 face=mix(c_low,c_high,smoothstep(-.75,.85,u))*2.3;
  float shown=min(1.,a_sun*1.25);
  sky+=mix(c_low,c_high,.35)*.55*exp(-1.6*max(0.,far_-r))*shown;
  float lit=disc*(1.-cut)*shown;
  sky=mix(sky,face,lit);
  // Clouds in long bars, bright beneath where a low sun catches them.
  vec2 q=vec2(p.x*.42+clockTime*.008,p.y*1.9);
  float puff=billows(q+vec2(0.,billows(q*.6)*.8)), thick=smoothstep(.50,.70,puff)*smoothstep(1.3,2.4,p.y)*(1.-.75*lit);
  vec3 edge_=mix(vec3(1.02),mix(c_low,c_high,.55)*1.5,shown);
  sky=mix(sky,mix(sky*.62,edge_,clamp(.42+(puff-billows(q+vec2(.03,.24)))*3.2,0.,1.)),thick*a_cloud*.85);
  // Two headlands, open in the middle, and at night the lights of a town along the nearer.
  float x=abs(p.x+.25), ridge=.30*noise(vec2(p.x*1.7+3.,1.))+.15*noise(vec2(p.x*4.3,7.))+.06*noise(vec2(p.x*11.,2.));
  float one=sea+(ridge+.12)*smoothstep(.55,2.6,x), two=sea+(ridge*1.7+.10*noise(vec2(p.x*7.,4.)))*smoothstep(1.7,3.4,x);
  float e=blur+.006;
  sky=mix(sky,mix(c_glowing,c_dusk,.42)*.62+mix(c_low,c_high,.3)*.10*shown,1.-smoothstep(one-e,one+e,p.y));
  float near_=1.-smoothstep(two-e,two+e,p.y);
  sky=mix(sky,c_dusk*.42+c_glowing*.07,near_);
  vec2 town=vec2(p.x*13.,(p.y-sea)*22.), cell=floor(town);
  float lamp=step(.80,hash(cell))*(1.-smoothstep(.10,.34+blur*8.,length(fract(town)-.5)));
  sky+=mix(c_high,c_pink,hash(cell+7.))*lamp*near_*a_stars*1.5;
  glow=max(glow,max(lit*.55,lamp*near_*a_stars*.4)*(under_ ? .35 : 1.));
  if (under_) sky=sky*(.60+.75*ripple)+mix(c_low,c_high,.6)*shown*pow(max(0.,ripple*2.),3.)*exp(-pow(abs(p.x)/(.55+down*.7),2.))*2.2+c_water*.05*(a_sky+a_cove);
  return sky;
}
// The rotunda beyond the door: warm light through brass bars.
// The museum's ivory and bronze round the door, as at every other (threshold.js). p: along the wall from the middle of the opening and up.
vec3 dressed(vec2 p, float spring, float gap, float blur) {
  float e=blur+.0015, up=p.y<spring ? p.y/spring*5. : 5.+atan(p.y-spring,p.x)*${f(9/Math.PI)}, tall=p.y<spring ? spring/5. : length(vec2(p.x,p.y-spring))*${f(Math.PI/9)};
  float cell=floor(up)+step(0.,p.x)*17., joint=(.5-abs(fract(up)-.5))*tall;
  vec3 stone=vec3(.93,.80,.63)*(.90+.14*hash(vec2(cell,3.))+.07*(noise(vec2(p.x*3.+cell,p.y*26.+noise(p*5.)*2.))-.5));
  stone=mix(vec3(.10,.22,.16),stone,smoothstep(.0025,.0025+e,joint));
  return mix(vec3(.66,.42,.19),stone,smoothstep(.030,.030+e,gap));
}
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
    if (rim<${f(pool.coping)}) { t=tiled(p.xy,.10,.008,blur); base=c_tile*1.04; }
    if (rim>.20 && rim<${f(pool.coping)}) base=mix(base,c_basin,.75);
    vec2 at_=abs(p.xy-vec2(0.,${f((field.from+field.to)/2)}))-vec2(${f(field.half)},${f((field.to-field.from)/2)});
    float in_=max(at_.x,at_.y);
    if (in_<0.) {
      t=tiled(p.xy,.05,.005,blur);
      vec2 waves=cos(${f(rings)}*vec2(distance(p.xy,vec2(${touches[0].map(f).join()})),distance(p.xy,vec2(${touches[1].map(f).join()})))), crest;
      float soft=.06+blur*${f(rings*.8)};
      crest=mix(smoothstep(.52-soft,.52+soft,waves),vec2(.32),smoothstep(.8,2.4,blur*${f(rings)}));
      base=mix(c_tile*1.06,mix(c_basin,c_water,.3)*.80,max(crest.x,crest.y));
      base=mix(base,c_basin*.40,max(crest.x*crest.y,smoothstep(-.050-blur,-.050+blur,in_)));
    }
    // The sill.
    if (abs(p.x)<${f(doorway.half+.23)} && p.y<-6.95) { base=vec3(.66,.42,.19); t.joint=0.; t.lean*=0.; }
    up=vec3(0.,1.,0.);
    k.gloss=.62;
  } else if (h.kind==KERB) {
    vec2 q=vec2(abs(n.x)>.5 ? p.y : p.x,p.z);
    t=tiled(q,.10,.008,blur);
    base=c_tile;
    along1=abs(n.x)>.5 ? vec3(0.,1.,0.) : along1;
    k.gloss=.3;
  } else if (h.kind==PIER) {
    float a=atan(n.y,n.x)*${f(pierRadius)};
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
    for (int i=0;i<${count};i++) if (side[i]==w) { float g=outside(vec2(q.x-nook[i].x,q.y),nook[i]); if (g<gap) { gap=g; near=i; } }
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
    if (w==3 && near==${count-1}) base=mix(base,dressed(vec2(q.x-nook[near].x,q.y),nook[near].z,gap,blur),band);
    base*=1.-.30*band*(1.-smoothstep(.0,.018+e,abs(gap-.215)))-.16*band*(w==3 ? 0. : 1.)*(1.-smoothstep(0.,.02+e,abs(gap-.10)));
    // The moulding under the ceiling.
    bool ours=w==3 && near==${count-1};
    float m=hi.z-q.y;
    if (m<.42) { base=mix(c_plaster,c_ceiling,.5)*(1.05-.35*(1.-smoothstep(.0,.10,abs(fract(m/.14)-.5)*.14-.045))); t.joint=0.; }
    vec3 r=reflect(d,n);
    if (near>=0) {
      // A tube of light follows the arch, a hand's breadth outside it, and lights the wall round it.
      vec3 tube=near%2==0 ? c_pink : c_blue;
      float g=abs(gap-.34), on=a_neon*(w==3 ? 0. : 1.), core=1.-smoothstep(.016-blur*.5,.026+blur,g);
      vec3 wash=tube*on*(.030/(.012+g*g*1.6+g*.10))*.16;
      light=lit(p,n,r,k.gloss,spark)+wash*3.2;
      // The museum's stone keeps its own colour at every hour.
      if (ours) light=mix(light,vec3(1.75*dot(light,vec3(.34,.40,.26))),.72*band);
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
    float in_=k1==3 && h.kind==CEILING ? pane(p.xy) : 1.;
    if (in_<0.) {
      // Up through a deep curb to the glass, and the bronze bars that carry it.
      vec2 q=p.xy+d.xy/max(.05,d.z)*.42;
      float rim=pane(q), e=blur+.006;
      if (rim>0.) { k.n=vec3(0.,0.,-1.); k.rgb=mix(c_ceiling,vec3(.9),.4)*(above(vec3(d.xy*.3,1.),.02)*.75+c_cool*a_cove*.5+.06)*(1.-.35*smoothstep(0.,.5,rim)); return k; }
      float bar=min(min(abs(q.x),abs(fract(q.y/1.4)-.5)*1.4),-rim);
      float open=smoothstep(.035-e,.035+e,bar);
      k.n=vec3(0.,0.,-1.);
      k.rgb=mix(mix(c_ceiling,c_grout,.6)*.16+c_cool*a_cove*.05,above(d,spread),open);
      return k;
    }
    base=c_ceiling;
    light=lit(p,n,d,0.,spark);
    float wash=k1==0 ? 0. : h.kind==LEDGE ? .75 : exp(-1.05*(edge-from));
    light+=(c_cool*.8+c_air*.5+c_accent*.12)*(a_cove*1.25+.16)*wash;
    // A pale moulding about the roof light, and the light it lets down.
    light+=above(vec3(0.,.2,1.),.05)*.55*exp(-1.6*max(0.,in_))*step(in_,.9999);
    base=mix(base,vec3(.95),.55*(1.-smoothstep(.12-blur,.13+blur,abs(in_-.06))));
    if (k1==0) { float s=abs(edge-.93); light*=1.-.22*(1.-smoothstep(.0,.05+blur,s)); }
    k.n=n;
    k.rgb=base*light;
    return k;
  } else {
    // An alcove, from here on.
    int i=h.room;
    vec4 b=nook[i];
    vec3 q=h.at;
    bool door=i==${count-1};
    int w=side[i];
    vec3 m=turned(w,n);
    if (h.kind==BACK && door) { k.n=n; k.rgb=beyond(q.xz,b,blur,k.glow); return k; }
    if (h.kind==BACK) t=tiled(q.xz,.20,.012,blur);
    else if (h.kind==CUSHION || h.kind==BENCH) t=tiled(h.kind==BENCH ? q.xz : q.xy,h.kind==BENCH ? .15 : .56,.012,blur);
    else { float a=q.z>b.z ? b.z+atan(q.z-b.z,abs(q.x))*b.y : q.z; t=tiled(vec2(q.y,a),.15,.012,blur); }
    if (door && h.kind==INNER) { t.joint=0.; t.lean*=0.; }
    base=door ? dressed(q.xz,b.z,.2,blur) : mix(c_tile,vec3(.92,.91,.88),.5);
    k.gloss=.35;
    if (h.kind==CUSHION) { base=mix(c_accent,c_desk,.45); t.lean*=.4; t.joint*=.5; k.gloss=0.; }
    light=door ? vec3(1.1,.75,.40)*(.35+.65*q.y/b.w) : nookLight(q,m,i);
    if (h.kind==CUSHION || h.kind==BENCH) light*=h.kind==BENCH ? .62+.38*q.z/${f(bench.high)} : 1.-.35*exp(-5.*(b.w-q.y));
    k.n=n;
    k.rgb=mix(base*t.shade,mix(c_grout,base,.45),t.joint)*light;
    if (i==0 && h.kind==BACK) { float glow=0.; k.rgb=evening(q.xz,turned(w,d),blur,glow); k.glow=glow; k.gloss=0.; }
    return k;
  }
  // The floor of an alcove is the hall's own, lit from within.
  vec3 m=normalize(n+along1*t.lean.x+up*t.lean.y), r=reflect(d,m);
  light=lit(p,m,r,k.gloss,spark);
  if (h.kind==FLOOR && h.room>=0) {
    float deep=smoothstep(0.,1.3,h.at.y);
    light=mix(light,h.room==${count-1} ? vec3(1.1,.75,.4) : nookLight(h.at,vec3(0.,0.,1.),h.room),deep);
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
  for (int k=1;k<=${pool.steps};k++) {
    float y=treadY*float(${pool.steps}-k+1), z=waterZ-riseZ*float(${pool.steps}-k+1)+${f(pool.rise*.55)}, s=(z-p.z)/min(d.z,-1e-3);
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
}`;

// The picture is one large triangle, so its edges are smoothed afterwards: along each edge, never across it.
const smoothing = `#version 300 es
precision highp float;
uniform sampler2D image;
uniform vec2 texel;
out vec4 color;
${waterLight}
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
}`;
export const waveSources = [[vertex,fragment],[vertex,smoothing]];

// What the old computer shows. Left alone it plays the screen saver of the owner's Wave Gen films: their name in
// chrome over a setting sun, which drifts from wall to wall and takes the next pair of colours at each one. While
// somebody uses it, it shows the session they opened.
const setting = { width:320, height:240 };
const suns = [["#ffb1da","#be89f9"],["#a8f1ff","#c79cff"],["#ffd9c2","#e498f1"],["#e7d4ff","#a894f4"]];
const chrome = [[0,"#9488ed"],[.25,"#baedff"],[.46,"#ffffff"],[.53,"#6f4193"],[.60,"#ffcef6"],[1,"#ac6fe4"]];
const bounce = t => 1-Math.abs(2*(t-Math.floor(t))-1), size = { w:210, h:105, edge:13 };
export function saver(time) {
  const u = time*.062, v = time*.0484+.3;
  return { x:size.edge+(setting.width-2*size.edge-size.w)*bounce(u), y:size.edge+(setting.height-2*size.edge-size.h)*bounce(v), sun:(Math.floor(2*u)+Math.floor(2*v))%suns.length };
}
function monitor(ctx, time, awake) {
  const { width:w, height:h } = setting;
  ctx.fillStyle = "#04060f"; ctx.fillRect(0,0,w,h);
  if (awake) {
    ctx.font = "700 17px monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ["Morningstar Unlimited","mounting /museum","wave room"].forEach((text,k) => {
      ctx.fillStyle = "#fcd34d"; ctx.fillText("OK",20,48+k*30);
      ctx.fillStyle = "#eee8f8"; ctx.fillText(text,52,48+k*30);
    });
    ctx.fillStyle = "#c4b5fd"; ctx.fillText("museum:~$",20,162);
    if (time%1.1<.65) { ctx.fillStyle = "#eee8f8"; ctx.fillRect(118,152,11,20); }
    return;
  }
  const { x, y, sun } = saver(time), cx = x+size.w/2, cy = y+size.h/2, r = size.h*.47;
  const disc = ctx.createLinearGradient(0,cy-r,0,cy+r);
  suns[sun].forEach((colour,k) => disc.addColorStop(k,colour));
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(cx,cy,r,0,2*Math.PI); ctx.fill();
  ctx.fillStyle = "#04060f";
  for (let k=0;k<5;k++) { const half = r*(.018+.012*k); ctx.fillRect(cx-r-1,cy+r*(.12+.18*k)-half,2*r+2,2*half); }
  ctx.save();
  ctx.translate(cx,cy);
  ctx.transform(1,0,-.24,1,0,0);
  ctx.font = "900 40px Arial, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  const k = size.w*.90/ctx.measureText("WAVE GEN").width;
  ctx.scale(k,k*1.12);
  const face = ctx.createLinearGradient(0,-15,0,15);
  chrome.forEach(stop => face.addColorStop(...stop));
  ctx.lineJoin = "round"; ctx.lineWidth = 7; ctx.strokeStyle = "#0d0a2c"; ctx.strokeText("WAVE GEN",0,14);
  ctx.fillStyle = face; ctx.fillText("WAVE GEN",0,14);
  ctx.restore();
}

// Texture units no other pass touches.
const surfaceUnit = 16, screenUnit = 17, imageUnit = 18, blendLasts = 5;
export function wavePass(gl, scene) {
  let sheet, set, smooth, picture, buffer, wide = 0, high = 0;
  const pond = water(), glass = document.createElement("canvas"), page = glass.getContext("2d");
  Object.assign(glass,setting);
  let hour = 1, from = hours[hour], since = -blendLasts, shown = null, awake = false, last = null;
  const now = time => { const u = Math.max(0,Math.min(1,(time-since)/blendLasts)); return between(from,hours[hour],u*u*(3-2*u)); };
  function texture(unit) {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,made);
    for (const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,way,gl.LINEAR);
    return made;
  }
  function locate(program, names) {
    const at = { program };
    for (const name of names) at[name] = gl.getUniformLocation(program,name);
    return at;
  }
  function open() {
    if (set) return;
    set = locate(compile(gl,...waveSources[0]),["eye","stature","lift","clockTime","scale","extent","hue","shine","amount","surface","screen","overhead"]);
    smooth = locate(compile(gl,...waveSources[1]),["image","texel"]);
    gl.useProgram(set.program);
    gl.uniform1i(set.surface,surfaceUnit);
    gl.uniform1i(set.screen,screenUnit);
    gl.uniform1i(set.overhead,overheadUnit);
    gl.useProgram(smooth.program);
    gl.uniform1i(smooth.image,imageUnit);
    sheet = { surface:texture(surfaceUnit), screen:texture(screenUnit) };
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    pond.settle();
  }
  function release() {
    if (picture) { gl.deleteTexture(picture); gl.deleteFramebuffer(buffer); }
    picture = buffer = undefined;
    wide = high = 0;
  }
  function frame(w, h) {
    if (w===wide && h===high) return;
    release();
    picture = texture(imageUnit);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
    buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,picture,0);
    // A picture the device has no memory for is reported, and the museum falls back.
    complete(gl);
    [wide,high] = [w,h];
  }
  // How much light each opening gives the hall at this hour.
  function openings(look) {
    return Float32Array.from(nooks.flatMap(({ wall },i) => {
      if (wall==="s") return [.55,.36,.17];
      const tube = i%2 ? look.blue : look.pink, warm = look.alcove*(i ? .62 : .62*(1-.85*Math.min(1,look.sun)));
      return [0,1,2].map(k => look.warm[k]*warm+tube[k]*look.neon*.42+(i ? 0 : (look.low[k]*.55+look.high[k]*.45)*look.sun*1.9));
    }));
  }
  return {
    release,
    // The hour the computer keeps, and the next one. Without a clock to blend by it changes at once.
    get hour() { return hour; },
    // The water's own clock, which the sounds of the room keep to.
    get time() { return pond.time; },
    turn(time, at = (hour+1)%hours.length, soon = false) {
      from = now(time);
      hour = at;
      since = soon ? time-blendLasts : time;
      return hours[hour];
    },
    // Whether somebody is at the computer. Its screen saver plays while nobody is.
    wake(on) { awake = on; },
    touch(x, y, depth, breadth) { pond.touch(x,y,depth,breadth); },
    height: pond.height,
    draw({ time, camera, zoom, lift, w, h }, target) {
      open();
      if (last !== null && time>last) pond.run(Math.min(.15,time-last));
      last = time;
      frame(w,h);
      const look = now(time);
      gl.disable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE0+surfaceUnit);
      gl.bindTexture(gl.TEXTURE_2D,sheet.surface);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,across,along,0,gl.RGBA,gl.FLOAT,pond.draw());
      gl.activeTexture(gl.TEXTURE0+screenUnit);
      gl.bindTexture(gl.TEXTURE_2D,sheet.screen);
      // Fifteen pictures a second are enough for an old tube.
      const beat = Math.floor(time*15)*2+awake;
      if (shown!==beat) {
        monitor(page,time,awake);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,glass);
        gl.generateMipmap(gl.TEXTURE_2D);
        shown = beat;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.viewport(0,0,w,h);
      gl.useProgram(set.program);
      gl.uniform4f(set.eye,...camera.slice(0,4));
      gl.uniform1f(set.stature,camera[4]);
      gl.uniform1f(set.lift,lift);
      gl.uniform1f(set.clockTime,time);
      gl.uniform2f(set.scale,...zoom);
      gl.uniform2f(set.extent,w,h);
      gl.uniform3fv(set.hue,colours.flatMap(name => look[name]));
      gl.uniform1fv(set.amount,amounts.map(name => look[name]));
      gl.uniform3fv(set.shine,openings(look));
      gl.drawArrays(gl.TRIANGLES,0,3);
      // Smoothed into the finishing pass, or straight to the screen.
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);
      gl.activeTexture(gl.TEXTURE0+imageUnit);
      gl.bindTexture(gl.TEXTURE_2D,picture);
      gl.useProgram(smooth.program);
      gl.uniform2f(smooth.texel,1/w,1/h);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindTexture(gl.TEXTURE_2D,null);
      // Everything drawn after this expects the first unit.
      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST);
    }
  };
}
