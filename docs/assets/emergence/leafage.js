import{rowsOf as w}from"./afar.js?v=5f85061b6f";import{grown as x,trees as f,outlines as v}from"./grove.js?v=a708211788";import{framed as y,sheet as n}from"./basin.js?v=3817cf2515";export const leafUnit=30,reliefUnit=31;const c=o=>"("+Number(o).toFixed(5)+")",m=`
uniform mediump sampler2DArray foliage, shapes;
const vec3 THROUGH=vec3(.95,1.30,.34);
vec3 leafLit(vec3 tone, vec3 n, vec3 view, vec3 from, vec3 light, vec3 air, float open_) {
  // Right beside a lamp the eye closes a little: a spray there is bright, and still green.
  light/=1.+.30*max(light.r,max(light.g,light.b));
  float face=dot(n,from), behind=max(0.,dot(view,from));
  vec3 c=tone*light*(max(0.,face*.80+.20)*(.35+.65*open_));
  c+=tone*THROUGH*light*(.20*pow(behind,3.)*open_+.10*max(0.,-face));
  // Wax on the leaves catches the lamps.
  vec3 h=normalize(from-view);
  c+=light*(.035*pow(max(0.,dot(n,h)),22.)*open_*open_);
  return c+tone*air*(.30+.70*open_);
}`;export const clipped=m+`
void sown(vec2 p, float piece, out vec3 tone, out vec3 way, out float open_) {
  p.y=-p.y;
  vec2 dx=dFdx(p), dy=dFdy(p);
  // The piece runs on without a seam. A mirrored, larger one is mixed with it along a soft, wandering line.
  float mixed=smoothstep(.35,.65,texture(grains,p*.071).r);
  vec4 a=textureGrad(foliage,vec3(p,piece),dx,dy), b=textureGrad(foliage,vec3(vec2(-p.x,p.y)*.83+.37,piece),dx*.83,dy*.83);
  vec3 c=textureGrad(shapes,vec3(p,piece),dx,dy).rgb, d=textureGrad(shapes,vec3(vec2(-p.x,p.y)*.83+.37,piece),dx*.83,dy*.83).rgb;
  d.x=1.-d.x;
  vec3 hue=mix(a.rgb,b.rgb,mixed), slope=mix(c,d,mixed);
  // Between its leaves one looks into the dark.
  tone=hue*hue*.4545*(.22+.78*mix(a.a,b.a,mixed)); way=vec3(slope.xy*2.-1.,0.); way.z=sqrt(max(.05,1.-dot(way.xy,way.xy))); open_=slope.z;
}
vec3 clippedHedge(vec3 n, vec3 from, vec3 view, vec3 light, vec3 air) {
  vec3 tone, way, side=abs(n.x)>.5 ? vec3(0.,1.,0.) : vec3(1.,0.,0.), up=abs(n.z)>.5 ? vec3(0.,1.,0.) : vec3(0.,0.,1.); float open_;
  sown(vec2(dot(world,side),dot(world,up))*1.55,6.,tone,way,open_);
  // Darker near the ground, where the light comes in from above only.
  return leafLit(tone,normalize(side*way.x+up*way.y+n*way.z),view,from,light,air,open_)*(abs(n.z)>.5 ? 1. : .45+.55*smoothstep(0.,.55,world.z));
}
vec3 mown(vec3 from, vec3 view, vec3 light, vec3 air) {
  vec3 tone, way; float open_;
  sown(world.xy*1.9,7.,tone,way,open_);
  float row=step(.5,fract(world.x/2.4)), patch_=texture(grains,world.xy*.043).g;
  return leafLit(tone*2.4*(.80+.30*row)*(.75+.5*patch_),normalize(vec3(way.x,way.y+(row-.5)*.3,way.z)),view,from,light,air,open_);
}`,leafSources=(o,i,t)=>[`${o}
layout(location=0) in vec4 foot;
layout(location=1) in vec4 rise;
layout(location=2) in vec4 front_;
layout(location=3) in vec4 own;
uniform highp sampler2D daylight;
uniform int half_, first;
uniform float framing;
const vec4 STANDS[${f.length}]=vec4[](${y.map(a=>"vec4("+a.map(c).join(",")+")").join(",")});
out vec3 world, out_, side, up, lamps, towards, at3;
out float sky, hue;
${i}
void main() {
  vec2 q=vec2(gl_VertexID%2,gl_VertexID/2);
  int k=first+gl_InstanceID, third=k/3;
  vec3 c=texelFetch(daylight,ivec2(k%512,k/512),0).rgb;
  lamps=c*c*3.;
  towards=texelFetch(daylight,ivec2(k%512,half_+k/512),0).rgb*2.-1.;
  sky=texelFetch(daylight,ivec2(third%512,2*half_+third/512),0)[k%3];
  up=normalize(rise.xyz); out_=normalize(front_.xyz); side=cross(up,out_);
  const vec4 SIDES[${v.length}]=vec4[](${v.map(a=>"vec4("+a.slice(0,4).map(c).join(",")+")").join(",")});
  const float TOPS[${v.length}]=float[](${v.map(a=>c(a[4])).join(",")});
  int piece=int(own.y+.5);
  vec4 sides=SIDES[piece];
  float tall=foot.w, v=q.y*TOPS[piece], u=q.x<.5 ? mix(sides.x,sides.y,q.y) : mix(sides.z,sides.w,q.y);
  vec3 p=foot.xyz+up*(v*tall)+side*(u*tall*(own.x<.5 ? 1. : -1.));
  // A breath of wind: slow for the whole crown, quick and small for each spray.
  float sway=own.z*v, t=clockTime;
  p.xy+=sway*(vec2(.016,.010)*sin(t*.63+foot.y*.35+foot.x)+vec2(.006,-.007)*sin(t*2.3+foot.z*3.1+foot.x*5.));
  world=p; at3=vec3(.5+u,1.-v,own.y); hue=front_.w;
  if (framing>.5) {
    // Its portrait for the pools: seen level, from the middle of the court.
    int of=int(own.w+.5);
    if (of>=${f.length}) { gl_Position=vec4(2.,2.,2.,1.); return; }
    vec4 tree=STANDS[of];
    vec2 tile=vec2(of%${n.across},of/${n.across});
    float aside=(p.y-tree.y)*(tree.x<0. ? 1. : -1.), deep=(abs(p.x)-abs(tree.x))*.1;
    vec2 uv=(tile+vec2(.5-aside/tree.z*.5,p.z/tree.w))*vec2(${c(n.tile[0]/n.wide)},${c(n.tile[1]/n.high)})+vec2(0.,.5);
    gl_Position=vec4(uv*2.-1.,clamp(deep,-.9,.9),1.);
    return;
  }
  gl_Position=lensed(p);
}`,`${o}
in vec3 world, out_, side, up, lamps, towards, at3;
in float sky, hue;
out vec4 color;
uniform float framing, many;
${t}
${m}
void main() {
  vec4 a=texture(foliage,at3,-.7);
  vec3 view=normalize(world-vec3(framing>.5 ? vec2(0.,world.y) : eye.xy,framing>.5 ? 1. : stature)), shape=texture(shapes,at3).rgb;
  // A card seen on its edge would be a line.
  float flat_=abs(dot(view,normalize(out_))), cover=a.a*(1.+.10*max(0.,log2(max(1e-4,length(dFdx(at3.xy))*512.))))*smoothstep(.02,.22,flat_);
  // As wide an edge as one point of the picture, whatever the distance. With several samples to a point each takes its share.
  float sharp=clamp((cover-.48)/max(fwidth(cover),.08)+.5,0.,1.);
  if (sharp<(many>.5 ? .06 : .5)) discard;
  vec3 tone=a.rgb*a.rgb*.4545, from=normalize(towards+1e-4), facing=normalize(out_);
  tone*=1.25+hue*vec3(.44,.30,-.12);
  vec2 way=shape.xy*2.-1.;
  // The crown's own roundness, and on it the shape of every shoot.
  vec3 n=normalize(facing*.85+normalize(side)*way.x*.75+normalize(up)*(way.y*.75+.12));
  float far=length(world-vec3(eye.xy,stature));
  vec3 low=vec3(.070,.098,.180), rgb=leafLit(tone,n,view,from,lamps,vec3(.045,.062,.110)*sky*(.8+.3*n.z),shape.z);
  if (framing<.5) rgb=mix(rgb,low*low*1.2,1.-exp(-far*.0022));
  // Out at its tips a shoot is thin, and no brighter than the rest.
  rgb*=.55+.45*smoothstep(.45,.95,a.a);
  color=vec4(shown(rgb),framing>.5 ? 1. : sharp);
}`];export function leafMesh(){const o=x(),i=new Float32Array(16*o.length);return o.forEach(({of:t,at:a,up:s,out:l,tall:p,piece:e,hue:r,sway:d},h)=>i.set([...a,p,...s,0,...l,r,h%2,e,d,t?f.indexOf(t):99],16*h)),{data:i,count:o.length,rows:w(o)}}export async function layered(o,i){const t=i.width,a=i.height/t,s=await Promise.allSettled(Array.from({length:a},(e,r)=>createImageBitmap(i,0,r*t,t,t,{colorSpaceConversion:"none",premultiplyAlpha:"none"}))),l=s.map(({value:e})=>e);i.close();const p=s.find(({reason:e})=>e);if(p){for(const e of l)e?.close();throw p.reason}return e=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D_ARRAY,e.createTexture()),e.texStorage3D(e.TEXTURE_2D_ARRAY,Math.log2(t)+1,e.RGBA8,t,t,a),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),l.forEach((r,d)=>{e.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,d,t,t,1,e.RGBA,e.UNSIGNED_BYTE,r),r.close()}),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.generateMipmap(e.TEXTURE_2D_ARRAY),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_NEAREST),e.activeTexture(e.TEXTURE0)}}
