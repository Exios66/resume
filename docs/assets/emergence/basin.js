import{pools as n,jets as s,posts as f,globes as d}from"./portico.js?v=e3840f32d8";import{trees as i,hedges as p}from"./grove.js?v=a708211788";const{sqrt:g,sin:x,cos:S,exp:w,PI:c,hypot:y,max:b}=Math,e=t=>"("+Number(t).toFixed(4)+")",m=(t,o)=>t+"["+o.length+"]("+o.map(r=>t+"("+r.map(e).join(",")+")").join(",")+")";export const basin={level:-.16,floor:-.98,middle:(n.inner+n.outer)/2,ring:.56,lamp:-.66},loss=[.5,.105,.075],haze=.05,bends=1.333,waves=[[.92,.39,1.7,.0042],[-.47,.88,1.13,.003],[.21,-.98,.71,.0016],[-.97,-.23,.47,.0011],[.66,-.75,.31,6e-4],[.36,.93,.205,36e-5],[-.79,.61,.143,22e-5]];const $=9.81,z=73e-6;export const pace=t=>{const o=2*c/t;return g($*o+z*o**3)},rings={long:.19,high:.003,dies:1.15};export function height(t,o,r){let a=0;for(const[l,v,h,u]of waves)a+=u*x(2*c/h*(l*t+v*o)-pace(h)*r);for(const[l,v]of s){const h=y(t-l,o-v);h<6&&(a+=k(h,r))}return a}const k=(t,o)=>rings.high*x(2*c/rings.long*t-pace(rings.long)*o)*w(-b(0,t-basin.ring)*rings.dies)*Math.min(1,t/basin.ring);export function mirrors(t){const o=g(1-(1-t*t)/(bends*bends)),r=(t-bends*o)/(t+bends*o),a=(o-bends*t)/(o+bends*t);return(r*r+a*a)/2}const T=i.filter(({kind:t})=>t==="cypress").length;export const inTurn=(t,o)=>o?i.length-1-t:(t+T)%i.length,sheet={wide:1024,high:1024,eye:[0,-14.5,.55],scale:[1/2.25,2/1.5],sink:.06,across:10,tile:[1024/10,256]},lowered=-1+sheet.sink*sheet.scale[1],framed=i.map(({x:t,y:o,broad:r,tall:a,kind:l})=>[t,o,l==="oak"?r*1.18:r*1.62+.25,a*1.09+.5]),southernmost=-2.3,pool=`
uniform sampler2D mirrored;
uniform highp sampler3D net;
const float LEVEL=${e(basin.level)}, FLOOR=${e(basin.floor)}, INNER=${e(n.inner)}, OUTER=${e(n.outer)}, SOUTH=${e(n.south)}, NORTH=${e(n.north)}, MIDDLE=${e(basin.middle)};
const vec3 LOSS=vec3(${loss.map(e).join(",")});
float linear(float c) { return pow(c,2.2); }
vec3 linear(vec3 c) { return pow(max(c,0.),vec3(2.2)); }
// The slope of the water. foot: how much of it one point of the picture covers, across and along the line of sight. Waves too short
// to be seen apart are left out of the slope, and what they would have added to its spread goes into rough.
vec2 slopes(vec2 p, vec2 dir, vec2 foot, out float rough) {
  vec2 sum=vec2(0.);
  rough=0.;
  // Gusts: the breeze roughens the pool in patches.
  float gust=.55+1.1*texture(grains,p*.021+vec2(.0021,.0013)*clockTime).r;
  ${waves.map(([t,o,r,a])=>{const l=2*c/r;return`{ vec2 w=vec2(${e(t)},${e(o)}); float s=dot(w,dir), f=${e(l)}*length(vec2(foot.x*sqrt(max(0.,1.-s*s)),foot.y*s)), keep=exp(-f*f*.18), a=${e(l*a)}*gust;
    sum+=w*(a*keep*cos(${e(l)}*dot(w,p)-${e(pace(r))}*clockTime)); rough+=a*a*(1.-keep*keep); }`}).join(`
  `)}
  float j=clamp(floor((p.y-${e(s[0][1])})/${e(s[1][1]-s[0][1])}+.5),0.,5.);
  for (float i=-1.;i<2.;i++) {
    vec2 q=p-vec2(MIDDLE,${e(s[0][1])}+(j+i)*${e(s[1][1]-s[0][1])});
    if (j+i<0. || j+i>5.) continue;
    float r=length(q)+1e-4, k=${e(2*c/rings.long)}, s=dot(q/r,dir), f=k*length(vec2(foot.x*sqrt(max(0.,1.-s*s)),foot.y*s)), keep=exp(-f*f*.18);
    float a=k*${e(rings.high)}*exp(-max(0.,r-${e(basin.ring)})*${e(rings.dies)})*min(1.,r/${e(basin.ring)});
    // Where the drops land the water is broken.
    vec2 broken=(texture(grains,q*1.9+vec2(.31,-.27)*clockTime).rg-.5)*.55*exp(-pow(abs(r-${e(basin.ring)})*6.,2.));
    sum+=q/r*a*keep*cos(k*r-${e(pace(rings.long))}*clockTime)+broken; rough+=a*a*(1.-keep*keep);
  }
  rough=sqrt(rough);
  return sum;
}
float fresnel(float c) {
  float t=sqrt(1.-(1.-c*c)*${e(1/(bends*bends))}), a=(c-${e(bends)}*t)/(c+${e(bends)}*t), b=(t-${e(bends)}*c)/(t+${e(bends)}*c);
  return (a*a+b*b)*.5;
}
const int NORTHWARD[${i.length}]=int[](${i.map((t,o)=>inTurn(o,!0)).join()}), SOUTHWARD[${i.length}]=int[](${i.map((t,o)=>inTurn(o,!1)).join()});
const vec4 STANDS[${i.length}]=${m("vec4",framed)};
const vec2 POSTS[${f.length}]=${m("vec2",f)};
const vec3 GLOBES[${d.length}]=${m("vec3",d)};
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
    vec3 q=p+r*t-vec3(${sheet.eye.map(e).join(",")});
    vec2 uv=vec2(q.x*${e(sheet.scale[0])},q.z*${e(sheet.scale[1])})/q.y+vec2(0.,${e(lowered)});
    if (q.y>0. && abs(uv.x)<1. && uv.y<1.) {
      vec4 wall=textureLod(mirrored,vec2(uv.x*.5+.5,max(uv.y*.25+.25,.004)),log2(1.+soft*420.));
      c=mix(c,linear(wall.rgb/max(.02,wall.a)),wall.a);
    }
  }
  // The trees on the side it goes to, the far ones first. Each is a picture that faces the ray.
  for (int i=0;i<${i.length};i++) {
    int k=go.y>0. ? NORTHWARD[i] : SOUTHWARD[i];
    vec4 tree=STANDS[k];
    vec2 to=tree.xy-p.xy;
    float along=dot(to,go), aside=to.x*go.y-to.y*go.x;
    if (along<.5 || abs(aside)>tree.z) continue;
    float up=(p.z+climb*along)/tree.w;
    if (up<0. || up>1.) continue;
    vec2 tile=vec2(k%${sheet.across},k/${sheet.across});
    vec2 uv=(tile+vec2(.5-aside/tree.z*.5,up))*vec2(${e(sheet.tile[0]/sheet.wide)},${e(sheet.tile[1]/sheet.high)})+vec2(0.,.5);
    vec4 leaf=textureLod(mirrored,uv,clamp(log2(1.+soft*along*${e(sheet.tile[1]/8)}),0.,4.));
    c=mix(c,linear(leaf.rgb/max(.02,leaf.a)),smoothstep(.25,.75,leaf.a));
  }
  // The clipped hedge on its own side.
  if (r.x*side>0.) {
    float t=(side*${e(p.inner)}-p.x)/r.x, z=p.z+r.z*t, y=p.y+r.y*t;
    if (z<${e(p.high)} && y>${e(p.south)} && y<${e(p.north)}) {
      float leaf=texture(grains,vec2(y,z)*.9).b;
      c=mix(vec3(.010,.022,.010),vec3(.058,.088,.034),leaf*leaf)*(.5+1.5*max(0.,z));
    }
  }
  // Lamp posts, and their globes, which the ripples draw out into paths of light.
  for (int i=0;i<${f.length};i++) {
    vec2 to=POSTS[i]-p.xy;
    float along=dot(to,go), aside=to.x*go.y-to.y*go.x, z=p.z+climb*along, blur=.012+soft*along;
    if (along<.3 || abs(aside)>1.4+blur*3.) continue;
    c=mix(c,vec3(.085,.055,.028),(1.-smoothstep(.055,.085+blur,abs(aside)))*step(z,3.6)*step(0.,z));
    for (int k=0;k<${d.length};k++) {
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
  if (z<${e(n.high)}) c=mix(c,vec3(.52,.44,.34)*near*(.55+1.1*smoothstep(-.16,.2,z)),1.-smoothstep(${e(n.high-.02)},${e(n.high)},z));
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
  float scroll=.34+.055*sin(s*${e(2*c/.55)})+.028*sin(s*${e(4*c/.55)}+1.1);
  c=mix(c,vec3(.50,.45,.34),smoothstep(-e,e,.024-abs(edge-scroll)));
  c=mix(c,vec3(.028,.110,.070),smoothstep(-e,e,.20-edge));
  c=mix(c,vec3(.40,.25,.09),smoothstep(-e,e,.011-abs(edge-.21))+smoothstep(-e,e,.011-abs(edge-.49)));
  // A star of sixteen rays round the foot of each fountain.
  float j=clamp(floor((p.y-${e(s[0][1])})/${e(s[1][1]-s[0][1])}+.5),0.,5.);
  vec2 o=vec2(abs(p.x)-MIDDLE,p.y-${e(s[0][1])}-j*${e(s[1][1]-s[0][1])});
  float r=length(o), a=abs(mod(atan(o.x,o.y)+${e(c/16)},${e(c/8)})-${e(c/16)}), ray=.34+.80*max(0.,1.-a*9.);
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
  float j=clamp(floor((p.y+d.y*t*.5-${e(s[0][1])})/${e(s[1][1]-s[0][1])}+.5),0.,5.), step_=${e(s[1][1]-s[0][1])};
  if (n.z>.5) c=tiled(h.xy,wide);
  else {
    // The walls: ivory over a course of green marble, in large tiles.
    float s=n.x!=0. ? h.y : h.x, e=wide+.003, line=min(abs(fract(s/.42)-.5),.5)*.42;
    c=mix(vec3(.42,.37,.28),vec3(.028,.110,.070),smoothstep(-e,e,-.80-h.z)+smoothstep(-e,e,h.z+.30)*.0);
    c*=1.-.35*smoothstep(.204,.209,line)*(1.-smoothstep(.006,.02,wide));
  }
  // The stem that carries the fountain.
  vec2 foot=vec2(side*MIDDLE,${e(s[0][1])}+j*step_)-p.xy;
  float a=dot(d.xy,d.xy), b=dot(foot,d.xy), off=dot(foot,foot)-.0484, q=b*b-a*off;
  if (q>0. && a>1e-5) { float s=(b-sqrt(q))/a; if (s>0. && s<t) { t=s; h=p+d*t; n=vec3((h.xy-foot-p.xy)/.22,0.); c=vec3(.16,.10,.045); } }
  // The lamps stand round each stem. Their light is spread by the waves above into a net, and thins on its way through the water.
  vec3 light=vec3(0.), glow=vec3(0.);
  float webs=texture(net,vec3(h.xy*.62+vec2(.11,.07)*clockTime*.1,clockTime*.055),log2(1.+wide*80.)).r;
  for (float i=-1.;i<2.;i++) {
    if (j+i<0. || j+i>5.) continue;
    vec3 lamp=vec3(side*MIDDLE,${e(s[0][1])}+(j+i)*step_,${e(basin.lamp)}), to=lamp-h;
    float d2=dot(to,to), far=sqrt(d2);
    light+=exp(-LOSS*far)*vec3(.95,.98,.86)*max(.10,dot(n,to)/far)*.95/(d2+.10);
    // What the haze between throws towards the eye: the sum of 1/distance² along the line.
    vec3 o=p-lamp;
    float s=-dot(o,d), low=sqrt(max(.016,dot(o,o)-s*s));
    glow+=exp(-LOSS*(s+low))*(atan((t-s)/low)+atan(s/low))/low;
  }
  light=light*(.45+2.2*webs)+over*exp(LOSS*h.z*1.3)*(.55+1.3*webs)*max(.25,n.z);
  return c*light*exp(-LOSS*t)+glow*vec3(.30,.78,.86)*${e(haze)}+vec3(.0011,.0045,.0068)*(1.-exp(-t*1.6));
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
  vec3 over=lamps+vec3(.018,.026,.050)*sky, above=meets(vec3(world.xy,LEVEL),r,rough*1.6+wide*.3/far,over), below=sunken(vec3(world.xy,LEVEL),refract(view,n,${e(1/bends)}),over,wide/max(.2,steep));
  vec3 both=above*part+below*(1.-part);
  return vec4(shown(both),.5*smoothstep(1.2,3.,both.g));
}
`;
