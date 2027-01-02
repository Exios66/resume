// The water of the two long pools outside the museum, worked out ray by ray. At the water a line of sight is split by Fresnel's law.
// One part is mirrored, and meets the rim, the hedge, the lamps, the fountains, the trees, the building or the sky. The other is
// bent by Snell's law into the pool, and ends on its tiles or its walls. On its way the water takes the red out of it, and the
// lamps in the water light the haze it passes. facade.js draws it. The building and the trees stand in a picture that is taken
// of them once (mirrored()), and a ray looks itself up there from where it strikes.
import { pools, jets, posts, globes } from "./portico.js";
import { trees, hedges } from "./grove.js";
const { sqrt, sin, cos, exp, PI, hypot, max } = Math;

const n = v => "("+Number(v).toFixed(4)+")", list = (type, rows) => type+"["+rows.length+"]("+rows.map(row => type+"("+row.map(n).join(",")+")").join(",")+")";
export const basin = { level:-.16, floor:-.98, middle:(pools.inner+pools.outer)/2, ring:.56, lamp:-.66 };
// How much light is lost to each metre of water, and how much the haze gives back.
export const loss = [.50,.105,.075], haze = .050, bends = 1.333;

// --- The waves ---
// What the night air does to the water: the way each wave runs, its length in metres and its height. Long ones run faster.
export const waves = [[.92,.39,1.70,.0042],[-.47,.88,1.13,.0030],[.21,-.98,.71,.0016],[-.97,-.23,.47,.0011],[.66,-.75,.31,.00060],[.36,.93,.205,.00036],[-.79,.61,.143,.00022]];
const gravity = 9.81, tension = 7.3e-5;
export const pace = long => { const k = 2*PI/long; return sqrt(gravity*k+tension*k**3); };
// Where the jets fall back, rings run out and die away.
export const rings = { long:.19, high:.0030, dies:1.15 };
// How high the water stands at a place, above its level.
export function height(x, y, time) {
  let sum = 0;
  for (const [u,v,long,high] of waves) sum += high*sin(2*PI/long*(u*x+v*y)-pace(long)*time);
  for (const [u,v] of jets) { const r = hypot(x-u,y-v); if (r < 6) sum += ringed(r,time); }
  return sum;
}
const ringed = (r, time) => rings.high*sin(2*PI/rings.long*r-pace(rings.long)*time)*exp(-max(0,r-basin.ring)*rings.dies)*Math.min(1,r/basin.ring);
// How much of the light is mirrored by still water: the exact law, for light that is not polarised. c: the cosine of its angle to upright.
export function mirrors(c) {
  const t = sqrt(1-(1-c*c)/(bends*bends)), a = (c-bends*t)/(c+bends*t), b = (t-bends*c)/(t+bends*c);
  return (a*a+b*b)/2;
}

// The tree that a mirrored ray is tried against at turn i, so that near ones cover far ones. The list has the cypresses from the
// south to the north, then the oaks, which stand behind them.
const cypresses = trees.filter(({ kind }) => kind==="cypress").length;
export const inTurn = (i, north) => north ? trees.length-1-i : (i+cypresses)%trees.length;

// --- The picture of what stands round the pools ---
// Its lower half is the building as it looks from the middle of the court. The upper half has a tile for each tree.
export const sheet = { wide:1024, high:1024, eye:[0,-14.5,.55], scale:[1/2.25,2/1.5], sink:.06, across:10, tile:[1024/10,256] };
export const lowered = -1+sheet.sink*sheet.scale[1];
export const framed = trees.map(({ x, y, broad, tall, kind }) => [x,y,kind==="oak" ? broad*1.18 : broad*1.62+.25,tall*1.09+.5]);
export const southernmost = -2.3;

export const pool = `
uniform sampler2D mirrored;
uniform highp sampler3D net;
const float LEVEL=${n(basin.level)}, FLOOR=${n(basin.floor)}, INNER=${n(pools.inner)}, OUTER=${n(pools.outer)}, SOUTH=${n(pools.south)}, NORTH=${n(pools.north)}, MIDDLE=${n(basin.middle)};
const vec3 LOSS=vec3(${loss.map(n).join(",")});
float linear(float c) { return pow(c,2.2); }
vec3 linear(vec3 c) { return pow(max(c,0.),vec3(2.2)); }
// The slope of the water. foot: how much of it one point of the picture covers, across and along the line of sight. Waves too short
// to be seen apart are left out of the slope, and what they would have added to its spread goes into rough.
vec2 slopes(vec2 p, vec2 dir, vec2 foot, out float rough) {
  vec2 sum=vec2(0.);
  rough=0.;
  // Gusts: the breeze roughens the pool in patches.
  float gust=.55+1.1*texture(grains,p*.021+vec2(.0021,.0013)*clockTime).r;
  ${waves.map(([u,v,long,high]) => { const k = 2*PI/long; return `{ vec2 w=vec2(${n(u)},${n(v)}); float s=dot(w,dir), f=${n(k)}*length(vec2(foot.x*sqrt(max(0.,1.-s*s)),foot.y*s)), keep=exp(-f*f*.18), a=${n(k*high)}*gust;
    sum+=w*(a*keep*cos(${n(k)}*dot(w,p)-${n(pace(long))}*clockTime)); rough+=a*a*(1.-keep*keep); }`; }).join("\n  ")}
  float j=clamp(floor((p.y-${n(jets[0][1])})/${n(jets[1][1]-jets[0][1])}+.5),0.,5.);
  for (float i=-1.;i<2.;i++) {
    vec2 q=p-vec2(MIDDLE,${n(jets[0][1])}+(j+i)*${n(jets[1][1]-jets[0][1])});
    if (j+i<0. || j+i>5.) continue;
    float r=length(q)+1e-4, k=${n(2*PI/rings.long)}, s=dot(q/r,dir), f=k*length(vec2(foot.x*sqrt(max(0.,1.-s*s)),foot.y*s)), keep=exp(-f*f*.18);
    float a=k*${n(rings.high)}*exp(-max(0.,r-${n(basin.ring)})*${n(rings.dies)})*min(1.,r/${n(basin.ring)});
    // Where the drops land the water is broken.
    vec2 broken=(texture(grains,q*1.9+vec2(.31,-.27)*clockTime).rg-.5)*.55*exp(-pow(abs(r-${n(basin.ring)})*6.,2.));
    sum+=q/r*a*keep*cos(k*r-${n(pace(rings.long))}*clockTime)+broken; rough+=a*a*(1.-keep*keep);
  }
  rough=sqrt(rough);
  return sum;
}
float fresnel(float c) {
  float t=sqrt(1.-(1.-c*c)*${n(1/(bends*bends))}), a=(c-${n(bends)}*t)/(c+${n(bends)}*t), b=(t-${n(bends)}*c)/(t+${n(bends)}*c);
  return (a*a+b*b)*.5;
}
const int NORTHWARD[${trees.length}]=int[](${trees.map((_,i) => inTurn(i,true)).join()}), SOUTHWARD[${trees.length}]=int[](${trees.map((_,i) => inTurn(i,false)).join()});
const vec4 STANDS[${trees.length}]=${list("vec4",framed)};
const vec2 POSTS[${posts.length}]=${list("vec2",posts)};
const vec3 GLOBES[${globes.length}]=${list("vec3",globes)};
// What a mirrored ray meets, as light. p is where it leaves the water and r which way it goes. soft: how far the ray is spread by
// waves too short to see.
vec3 meets(vec3 p, vec3 r, float soft, vec3 near) {
  float flat_=max(1e-4,length(r.xy)), climb=r.z/flat_, side=p.x<0. ? -1. : 1.;
  vec2 go=r.xy/flat_;
  vec3 c=linear(heavens(r).rgb);
  // The building: where the ray meets the plane of its columns, or the dome behind them, is looked up in the picture.
  if (r.y>.02) {
    float t=(4.4-p.y)/r.y, top=p.z+r.z*t;
    t=(4.4+13.*smoothstep(13.5,21.,top)-p.y)/r.y;
    vec3 q=p+r*t-vec3(${sheet.eye.map(n).join(",")});
    vec2 uv=vec2(q.x*${n(sheet.scale[0])},q.z*${n(sheet.scale[1])})/q.y+vec2(0.,${n(lowered)});
    if (q.y>0. && abs(uv.x)<1. && uv.y<1.) {
      vec4 wall=textureLod(mirrored,vec2(uv.x*.5+.5,max(uv.y*.25+.25,.004)),log2(1.+soft*420.));
      c=mix(c,linear(wall.rgb/max(.02,wall.a)),wall.a);
    }
  }
  // The trees on the side it goes to, the far ones first. Each is a picture that faces the ray.
  for (int i=0;i<${trees.length};i++) {
    int k=go.y>0. ? NORTHWARD[i] : SOUTHWARD[i];
    vec4 tree=STANDS[k];
    vec2 to=tree.xy-p.xy;
    float along=dot(to,go), aside=to.x*go.y-to.y*go.x;
    if (along<.5 || abs(aside)>tree.z) continue;
    float up=(p.z+climb*along)/tree.w;
    if (up<0. || up>1.) continue;
    vec2 tile=vec2(k%${sheet.across},k/${sheet.across});
    vec2 uv=(tile+vec2(.5-aside/tree.z*.5,up))*vec2(${n(sheet.tile[0]/sheet.wide)},${n(sheet.tile[1]/sheet.high)})+vec2(0.,.5);
    vec4 leaf=textureLod(mirrored,uv,clamp(log2(1.+soft*along*${n(sheet.tile[1]/8)}),0.,4.));
    c=mix(c,linear(leaf.rgb/max(.02,leaf.a)),smoothstep(.25,.75,leaf.a));
  }
  // The clipped hedge on its own side.
  if (r.x*side>0.) {
    float t=(side*${n(hedges.inner)}-p.x)/r.x, z=p.z+r.z*t, y=p.y+r.y*t;
    if (z<${n(hedges.high)} && y>${n(hedges.south)} && y<${n(hedges.north)}) {
      float leaf=texture(grains,vec2(y,z)*.9).b;
      c=mix(vec3(.010,.022,.010),vec3(.058,.088,.034),leaf*leaf)*(.5+1.5*max(0.,z));
    }
  }
  // Lamp posts, and their globes, which the ripples draw out into paths of light.
  for (int i=0;i<${posts.length};i++) {
    vec2 to=POSTS[i]-p.xy;
    float along=dot(to,go), aside=to.x*go.y-to.y*go.x, z=p.z+climb*along, blur=.012+soft*along;
    if (along<.3 || abs(aside)>1.4+blur*3.) continue;
    c=mix(c,vec3(.085,.055,.028),(1.-smoothstep(.055,.085+blur,abs(aside)))*step(z,3.6)*step(0.,z));
    for (int k=0;k<${globes.length};k++) {
      vec3 globe=GLOBES[k];
      vec2 o=vec2(aside+globe.x*go.y-globe.y*go.x,z+climb*dot(globe.xy,go)-globe.z);
      float wide=.205+blur, d=length(o*vec2(1.,1./sqrt(1.+climb*climb)));
      c=mix(c,vec3(6.5,4.9,3.2),(1.-smoothstep(wide*.72,wide*1.12,d))*.042/(wide*wide));
      c+=vec3(.50,.33,.17)*exp(-d*d*2.2)*.10;
    }
  }
  // The rim of the pool, close above the water.
  vec2 wall=vec2((r.x*side>0. ? OUTER : INNER)*side,r.y>0. ? NORTH : SOUTH), t2=(wall-p.xy)/(r.xy+vec2(1e-5));
  float t=min(t2.x,t2.y), z=p.z+r.z*t;
  if (z<${n(pools.high)}) c=mix(c,vec3(.52,.44,.34)*near*(.55+1.1*smoothstep(-.16,.2,z)),1.-smoothstep(${n(pools.high-.02)},${n(pools.high)},z));
  return c;
}
// The floor: small tiles of glazed blue with a border, a wave scroll and a star under each fountain.
vec3 tiled(vec2 p, float wide) {
  vec2 q=vec2(abs(p.x)-INNER,p.y-SOUTH), size=vec2(OUTER-INNER,NORTH-SOUTH);
  vec2 cell=floor(p*18.), f=abs(fract(p*18.)-.5);
  float seen_=1.-smoothstep(.010,.040,wide), own=mix(.5,hash(cell),seen_), edge=min(min(q.x,size.x-q.x),min(q.y,size.y-q.y));
  vec3 blue=mix(vec3(.022,.100,.170),vec3(.050,.235,.300),own), c=blue;
  // The border runs round the pool: a bronze line, green marble and a running wave of ivory.
  float s=q.x<q.y*size.x/size.y && q.x<size.x*.5 || size.x-q.x<min(q.y,size.y-q.y) ? q.y : q.x, e=wide*1.2+.004;
  float scroll=.34+.055*sin(s*${n(2*PI/.55)})+.028*sin(s*${n(4*PI/.55)}+1.1);
  c=mix(c,vec3(.50,.45,.34),smoothstep(-e,e,.024-abs(edge-scroll)));
  c=mix(c,vec3(.028,.110,.070),smoothstep(-e,e,.20-edge));
  c=mix(c,vec3(.40,.25,.09),smoothstep(-e,e,.011-abs(edge-.21))+smoothstep(-e,e,.011-abs(edge-.49)));
  // A star of sixteen rays round the foot of each fountain.
  float j=clamp(floor((p.y-${n(jets[0][1])})/${n(jets[1][1]-jets[0][1])}+.5),0.,5.);
  vec2 o=vec2(abs(p.x)-MIDDLE,p.y-${n(jets[0][1])}-j*${n(jets[1][1]-jets[0][1])});
  float r=length(o), a=abs(mod(atan(o.x,o.y)+${n(PI/16)},${n(PI/8)})-${n(PI/16)}), ray=.34+.80*max(0.,1.-a*9.);
  c=mix(c,mix(vec3(.50,.45,.34),vec3(.40,.25,.09),step(r,.36)),smoothstep(-e,e,ray-r));
  c=mix(c,vec3(.40,.25,.09),smoothstep(-e,e,.011-abs(r-1.22)));
  return c*mix(1.,1.-.28*smoothstep(.44,.5,max(f.x,f.y)),seen_)*(.86+.28*own);
}
// What lies under the water where the line of sight, already bent, goes down from p in the direction d. over: the lamps' light that comes from above.
vec3 sunken(vec3 p, vec3 d, vec3 over, float wide) {
  float side=p.x<0. ? -1. : 1.;
  vec3 t3=(vec3((d.x*side>0. ? OUTER : INNER)*side,d.y>0. ? NORTH : SOUTH,FLOOR)-p)/(d+vec3(1e-5,1e-5,-1e-5));
  float t=min(t3.x,min(t3.y,t3.z));
  vec3 h=p+d*t, n=t==t3.z ? vec3(0.,0.,1.) : t==t3.x ? vec3(-sign(d.x),0.,0.) : vec3(0.,-sign(d.y),0.);
  vec3 c;
  float j=clamp(floor((p.y+d.y*t*.5-${n(jets[0][1])})/${n(jets[1][1]-jets[0][1])}+.5),0.,5.), step_=${n(jets[1][1]-jets[0][1])};
  if (n.z>.5) c=tiled(h.xy,wide);
  else {
    // The walls: ivory over a course of green marble, in large tiles.
    float s=n.x!=0. ? h.y : h.x, e=wide+.003, line=min(abs(fract(s/.42)-.5),.5)*.42;
    c=mix(vec3(.42,.37,.28),vec3(.028,.110,.070),smoothstep(-e,e,-.80-h.z)+smoothstep(-e,e,h.z+.30)*.0);
    c*=1.-.35*smoothstep(.204,.209,line)*(1.-smoothstep(.006,.02,wide));
  }
  // The stem that carries the fountain.
  vec2 foot=vec2(side*MIDDLE,${n(jets[0][1])}+j*step_)-p.xy;
  float a=dot(d.xy,d.xy), b=dot(foot,d.xy), off=dot(foot,foot)-.0484, q=b*b-a*off;
  if (q>0. && a>1e-5) { float s=(b-sqrt(q))/a; if (s>0. && s<t) { t=s; h=p+d*t; n=vec3((h.xy-foot-p.xy)/.22,0.); c=vec3(.16,.10,.045); } }
  // The lamps stand round each stem. Their light is spread by the waves above into a net, and thins on its way through the water.
  vec3 light=vec3(0.), glow=vec3(0.);
  float webs=texture(net,vec3(h.xy*.62+vec2(.11,.07)*clockTime*.1,clockTime*.055),log2(1.+wide*80.)).r;
  for (float i=-1.;i<2.;i++) {
    if (j+i<0. || j+i>5.) continue;
    vec3 lamp=vec3(side*MIDDLE,${n(jets[0][1])}+(j+i)*step_,${n(basin.lamp)}), to=lamp-h;
    float d2=dot(to,to), far=sqrt(d2);
    light+=exp(-LOSS*far)*vec3(.95,.98,.86)*max(.10,dot(n,to)/far)*.95/(d2+.10);
    // What the haze between throws towards the eye: the sum of 1/distance² along the line.
    vec3 o=p-lamp;
    float s=-dot(o,d), low=sqrt(max(.016,dot(o,o)-s*s));
    glow+=exp(-LOSS*(s+low))*(atan((t-s)/low)+atan(s/low))/low;
  }
  light=light*(.45+2.2*webs)+over*exp(LOSS*h.z*1.3)*(.55+1.3*webs)*max(.25,n.z);
  return c*light*exp(-LOSS*t)+glow*vec3(.30,.78,.86)*${n(haze)}+vec3(.0011,.0045,.0068)*(1.-exp(-t*1.6));
}
vec4 pool(vec3 view, vec3 straight) {
  float far=length(world-vec3(eye.xy,stature)), wide=far*pixel, steep=max(.02,-view.z), rough;
  vec2 tip=slopes(vec2(abs(world.x),world.y),normalize(vec2(world.x<0. ? -view.x : view.x,view.y)+1e-5),vec2(wide,wide/steep),rough);
  if (world.x<0.) tip.x=-tip.x;
  vec3 n=normalize(vec3(-tip,1.)), r=reflect(view,n);
  // A mirrored ray that would go back into the water leaves along it instead.
  r.z=abs(r.z)+.004;
  r=normalize(r);
  float c=max(.02,-dot(view,n)), part=fresnel(c);
  vec3 over=lamps+vec3(.018,.026,.050)*sky, above=meets(vec3(world.xy,LEVEL),r,rough*1.6+wide*.3/far,over), below=sunken(vec3(world.xy,LEVEL),refract(view,n,${n(1/bends)}),over,wide/max(.2,steep));
  vec3 both=above*part+below*(1.-part);
  return vec4(shown(both),.5*smoothstep(1.2,3.,both.g));
}
`;
