import{towerClock as I,sortingClock as V,hourHand as H,minuteHand as W}from"./clock.js?v=7834006b44";import{acts as Y,begun as j,berth as S}from"./exhibits.js?v=14d2f906d3";import{carry as Q,tags as X}from"./airport.js?v=41571452c5";import{tank as v}from"./aquarium.js?v=87da3b2f9d";import{sea as G}from"./water.js?v=a100b8e7e7";import{spout as K,spoutBeat as J}from"./places.js?v=85fd0b8b5e";import{pivots as Z}from"./landmarks.js?v=8c315e6e1a";export const netUnit=13;const D=new WeakMap;export function begin(e,s,i){D.has(e)||D.set(e,new Map);const o=D.get(e),a=s+i;if(!o.has(a)){const c=e.createProgram(),f=[[e.VERTEX_SHADER,s],[e.FRAGMENT_SHADER,i]].map(([u,x])=>{const T=e.createShader(u);return e.shaderSource(T,x),e.compileShader(T),e.attachShader(c,T),T});e.linkProgram(c),o.set(a,{program:c,shaders:f})}return a}export function compile(e,s,i){const o=begin(e,s,i),{program:a,shaders:c}=D.get(e).get(o);if(D.get(e).delete(o),!e.getProgramParameter(a,e.LINK_STATUS))throw Error(c.map(u=>e.getShaderInfoLog(u)).find(Boolean)||e.getProgramInfoLog(a));for(const u of c)e.deleteShader(u);const f=e.getUniformLocation(a,"net");if(f){const u=e.getParameter(e.CURRENT_PROGRAM);e.useProgram(a),e.uniform1i(f,netUnit),e.useProgram(u)}return a}export function returnable(e){const s=["Framebuffer","Renderbuffer","Texture","VertexArray","Buffer","Program","Shader"].map(o=>{const a=new Set,c=e["create"+o],f=e["delete"+o];return e["create"+o]=(...u)=>{const x=c.apply(e,u);return x&&a.add(x),x},e["delete"+o]=u=>{a.delete(u),f.call(e,u)},{things:a,drop:e["delete"+o]}});function i(){if(e.isContextLost())return;let o=4;for(const{things:a,drop:c}of s)for(const f of a)o&&(o--,c(f));if(o===4)return void e.getExtension("WEBGL_lose_context")?.loseContext();e.flush(),requestAnimationFrame(i)}return()=>{e.isContextLost()||(e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindVertexArray(null),e.useProgram(null),e.canvas.width=e.canvas.height=1,requestAnimationFrame(i))}}function M(e,s,i,o,a,c=e.NEAREST){const f=e.createTexture();return e.activeTexture(e.TEXTURE0+s),e.bindTexture(e.TEXTURE_2D,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,c),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,c),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texStorage2D(e.TEXTURE_2D,1,i?e.DEPTH_COMPONENT24:e.RGBA8,o,a),e.framebufferTexture2D(e.FRAMEBUFFER,i?e.DEPTH_ATTACHMENT:e.COLOR_ATTACHMENT0,e.TEXTURE_2D,f,0),f}export function complete(e){const s=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),!s)throw Error("Incomplete render target")}export const sunlight=`
uniform vec4 sunFrame;
vec3 lightSpace(vec3 p) {
  return vec3((p.xy-sunFrame.xy*p.z-vec2(0.,sunFrame.z))/sunFrame.w,-p.z*.113);
}`,swell=`
uniform float clockTime;
vec3 swell(vec2 p) {
  return vec3(2.*p.x+.7*p.y-1.14*clockTime, 3.*p.y+p.x-1.39*clockTime, p.x-p.y-.93*clockTime);
}
`,movement=`
${swell}
uniform vec2 wallClock;
${j}
${Q}
// The height of the Tide hall's water: the two model fields, the shelter of the pier, and a passing group.
float sea(vec2 p) {
  vec3 k = swell(p);
  float s = shelter(p);
  return .1-.36*s+hush()*(1.-.8*s)*(.54*sin(k.x)+.24*cos(k.y)+.38*sin(k.z))+train(p.y).x*landing(p);
}
// The boat floats: the water under its middle and either side of it sets its height, pitch and roll.
vec3 afloat() {
  const vec2 at = vec2(0.,${S.toFixed(1)});
  float bow = sea(at+vec2(1.1,0.)), stern = sea(at-vec2(1.1,0.)), far = sea(at+vec2(0.,.5)), near = sea(at-vec2(0.,.5));
  return vec3((2.*sea(at)+bow+stern+far+near)/6., clamp((bow-stern)*.36,-.3,.3)+.02*sin(clockTime*.62+.7), clamp((far-near)*.55,-.3,.3)+.03*sin(clockTime*.8));
}
// A wave can be steeper than a boat can lean. The water at the hull lies with it and runs out into the wave,
// so no crest stands inside the boat and no trough leaves it hanging.
float lapping(vec2 p) {
  float z = sea(p), free = clearOf(p);
  if (free >= 1.) return z;
  vec3 lie = afloat();
  return mix(lie.x+p.x*lie.y+(p.y-${S.toFixed(1)})*lie.z, z, free);
}
bool clockHand(float w) {
  float phase = fract(w);
  return ((hall == 0 && int(w) == 5) || (hall == 8 && int(w) == 2)) && (phase == ${H} || phase == ${W});
}
vec3 moved(vec3 p, float w) {
  float phase = fract(w);
  if ((hall == 0 || hall == 4) && w > 8. && w < 9.) return since < 0. ? vec3(0.,0.,-9.) : p+heads[phase > .5 ? 1 : 0];
  if (clockHand(w)) {
    // The sorting clock faces north, while the tower faces are seen from the south.
    vec2 centre = hall == 0 ? vec2(sign(p.x)*${I.x},${I.z}) : vec2(0.,${V.z.toFixed(1)});
    float a = (hall == 0 ? 1. : -1.)*(phase == ${H} ? wallClock.x : wallClock.y);
    vec2 q = p.xz-centre;
    p.xz = centre+vec2(q.x*cos(a)+q.y*sin(a),-q.x*sin(a)+q.y*cos(a));
  }
  // The landmarks that turn, each about its own axis (landmarks.js). The orrery's worlds keep their own years.
  if (hall == 0 ? (w < 4. || w >= 10. && w < 11.) && phase > .05 && phase < .35 : (hall == 1 || hall == 3 || hall == 4) && (w < 4. || w >= 18.) && abs(phase-.6) < .001) {
    vec2 axis = ${Object.entries(Z).map(([e,[s,i]])=>`hall == ${e} ? vec2(${s.toFixed(3)},${i.toFixed(3)}) : `).join("")}vec2(0.);
    float a = clockTime*(hall == 0 ? .62*pow(.1/phase,1.5) : hall == 1 ? 1.1 : hall == 3 ? .9 : .16), c = cos(a), d = sin(a);
    vec2 q = p.xy-axis;
    return vec3(axis+vec2(q.x*c-q.y*d,q.x*d+q.y*c),p.z);
  }
  if (hall == 1 && phase == .25) {
    float a = clockTime*.16, c = cos(a), d = sin(a);
    vec2 q = p.xy-vec2(0.,3.);
    return vec3(q.x*c-q.y*d, 3.+q.x*d+q.y*c, p.z);
  }
  // The aircraft waits on its stand until it is sent.
  if (hall == 1 && phase == .75) return flown(p);
  // The airliners are wherever the timetable has them. No shadow falls so far out: the shadow pass is given no fleet.
  if (hall == 1 && phase == ${X[0]}) return taken(0,p);
  if (hall == 1 && phase == ${X[1]}) return taken(1,p);
  if (hall == 1 && phase == ${X[2]}) return taken(2,p);
  // Tiles the ant has yet to turn are folded away out of sight.
  if (hall == 5 && phase > 0. && since >= 0. && phase > since/${(Y[5].lasts-1).toFixed(1)}) return vec3(0.,0.,-9.);
  if (hall == 3) {
    if (w == 11.) p.z = lapping(p.xy);
    if (phase == .5) {
      vec3 lie = afloat(), q = p-vec3(0.,5.,.95);
      q.yz += vec2(-q.z,q.y)*lie.z;
      q.xz += vec2(-q.z,q.x)*lie.y;
      p = q+vec3(0.,${S.toFixed(1)},lie.x);
    }
  }
  if (hall == 7) {
    if (w == 33.) {
      // The bamboo spout fills, tips, empties and knocks back against its stone once a beat (places.js).
      const float pivot = ${K[0][0].toFixed(3)};
      float beat = fract(clockTime/${J.toFixed(1)}), tip = smoothstep(.915,.945,beat)*(1.-pow(smoothstep(.968,1.,beat),2.));
      float a = .30-.12*beat-.70*tip-.05*exp(-beat*70.)*abs(sin(beat*260.)), c = cos(a), d = sin(a);
      vec2 q = vec2(p.x-pivot, p.z-.46);
      p.x = pivot+q.x*c-q.y*d; p.z = q.x*d+q.y*c+.46;
    } else if (phase > 0.) {
      // Petals share one phase per triangle, so each drifts down whole and starts again above.
      float drop = fract(phase*7.31+clockTime*.035);
      p.z = max(.012, p.z-4.5*drop+.03*sin(clockTime*2.6+phase*90.+p.x*22.));
      p.xy += vec2(sin(clockTime*.7+phase*51.),cos(clockTime*.53+phase*37.))*.24*(1.-drop*.6);
    } else if (p.z > .3 && (w==5. || w==8. || (w>=13. && w<=15.) || w==17. || w==18. || w==20. || w==21. || w==27. || (w>=30. && w<=32.) || (w==19. && abs(p.x)>2.6))) {
      // Every leaf and flower leans on one slow breeze, more the higher it is. Painted timber does not.
      p.xy += vec2(.016,.01)*min(p.z,5.)*sin(clockTime*.8+p.x*.5+p.y*.35);
    }
  }
  return p;
}`,frames={gallery:[-.58,.37,0,12],tank:[.12,.3,7.6,18.4],garden:[-.58,.37,10,19.5]};export function shadowPass(e,s){const i=compile(e,`#version 300 es
  layout(location=0) in vec4 point;
  uniform highp int hall;
  out vec3 place;
  out float phase;
  flat out int material;
  ${sunlight}
  ${movement}
  void main(){
    // The sky, open water, moving waves and falling petals cast no shadow.
    bool none = clockHand(point.w) || point.w==6. || point.w==9. || point.w==24. || point.w==25. || (hall==3 && point.w==11.) || ((hall==0 || hall==4) && point.w>8. && point.w<9.) || (hall==7 && fract(point.w)>0.) || (hall==8 && point.w>=34. && point.w<36.);
    place = point.xyz*.001;
    phase = fract(point.w);
    material = int(point.w);
    gl_Position = none ? vec4(2.,2.,2.,1.) : vec4(lightSpace(moved(point.xyz*.001,point.w)),1.);
  }`,`#version 300 es
  precision highp float;
  uniform highp int hall;
  in vec3 place;
  in float phase;
  flat in int material;
  ${j}
  void main() { if (undrawn(place,phase,material)) discard; }`),o=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,o),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),M(e,2,!0,1536,1536,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL),complete(e);const a=e.getUniformLocation(i,"sunFrame"),[c,f,u]=["hall","clockTime","since"].map(n=>e.getUniformLocation(i,n));let x,T;return(n,m,w,E,d=-1)=>{const y=[0,1,3].includes(n)?E:n===7?Math.floor(E*15)/15:n===4||n===5?d:0;x===n&&T===y||(T=y,e.useProgram(i),e.uniform4f(a,...w),e.uniform1i(c,n),e.uniform1f(f,y),e.uniform1f(u,d),e.bindFramebuffer(e.FRAMEBUFFER,o),e.viewport(0,0,1536,1536),e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1.5,3),m(),e.disable(e.POLYGON_OFFSET_FILL),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(s.program),x=n)}}export const waterLight=`
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f = fract(p), i = floor(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
// The net of light that waves throw on whatever lies under them (water.js), at a position in tiles.
uniform highp sampler3D net;
float lightNet(vec2 p, float t, float blur) { return texture(net,vec3(p,t*.055),blur).r; }
// Two nets at different scales, sliding past each other, never show the tile.
float caustic(vec2 p, float t) {
  float a=lightNet(p*.27+vec2(t*.011,0.),t,0.), b=lightNet(p*.27*vec2(-.61,.79)+p.yx*.27*vec2(.79,.61)*.8+vec2(.37,t*.013),t*.83+5.,0.);
  return 1.15*(.62*a+.38*b)+1.5*a*b;
}
vec3 waterAt(vec3 world, float t) {
  vec3 water = mix(vec3(.011,.085,.205),vec3(.015,.62,.76),smoothstep(-1.4,7.,world.z));
  float u = (world.x+.29*world.z)/(1.+.035*world.z);
  float shaft = pow(noise(vec2(u*1.45,t*.12)),2.);
  shaft += .6*noise(vec2(u*4.7,t*.08));
  return water + (.015+.24*shaft)*smoothstep(-.8,6.,world.z)*vec3(.34,.94,1.);
}
const float dots[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
// Quantize to the gallery's 48 levels through a 4x4 ordered dither.
vec3 pixelate(vec3 rgb) {
  ivec2 q = ivec2(gl_FragCoord.xy)%4;
  return floor(clamp(rgb,0.,1.)*48.+(dots[q.x+4*q.y]+.5)/16.)/48.;
}`,casterCount=11,castShadow=`
uniform vec4 casters[${2*casterCount}];
float occlusion(vec3 p) {
  float lit = 1.;
  for (int i=0;i<${casterCount};i++) {
    vec4 a = casters[2*i], b = casters[2*i+1];
    float h = a.z-p.z;
    if (b.z <= 0. || h <= .05) continue;
    vec2 q = p.xy+vec2(.12,.3)*h-a.xy;
    float spread = 1.+.2*h, reach = max(b.x,b.y)*spread;
    // Skip a caster whose whole ellipse is out of reach.
    if (dot(q,q) >= reach*reach) continue;
    q = vec2(a.w*q.x+b.w*q.y, -b.w*q.x+a.w*q.y);
    lit *= 1.-b.z*(1.-smoothstep(.3,1.,length(q/(b.xy*spread))))/spread;
  }
  return lit;
}`;export function reefPass(e,s){const i=e.createFramebuffer(),o=compile(e,`#version 300 es
  void main(){
    gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
  }`,`#version 300 es
  precision highp float;
  uniform highp sampler2D still, depths;
  uniform vec4 eye;
  uniform float stature;
  uniform vec2 scale;
  uniform float clockTime, lift;
  out vec4 color;
  ${waterLight}
  ${castShadow}
  ${G}
  void main() {
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec4 cached=texelFetch(still,p,0);
    float depth=texelFetch(depths,p,0).r;
    gl_FragDepth=depth;
    // Rebuild the world point from the walk's projection and stored depth.
    float z=.1/(1.002-(depth*2.-1.));
    vec2 ndc=(vec2(p)+.5)/vec2(textureSize(still,0))*2.-1.;
    vec2 view=(ndc-vec2(0.,lift))*z/scale;
    vec3 world=vec3(eye.xy+vec2(eye.w,-eye.z)*view.x+eye.zw*z,view.y+stature);
    // Animals shade what lies beneath them, softer with distance: the reef, and the floors of the tunnel
    // and the dome. Open water has nothing to catch a shadow; only the sand does.
    bool over=world.y>.1 && world.y<${(v.north-.1).toFixed(2)} && abs(world.x)<${v.x.toFixed(2)}, tank=submerged(world);
    vec3 viewer=vec3(eye.xy,stature);
    if (cached.a<.1) {
      if (world.y<-.5 || world.y>${(v.north+.5).toFixed(2)}) {
        // The small tanks: a lit backdrop with their own ripples over it.
        float lamp=smoothstep(.6,2.6,world.z);
        color=vec4(pixelate(mix(vec3(.010,.10,.17),vec3(.05,.42,.52),lamp*lamp)+vec3(.10,.30,.32)*caustic(world.xz*1.3+world.y,clockTime)*(.25+.75*lamp)),0.);
        return;
      }
      // Animals shade the sand beneath them; open water has nothing to catch a shadow.
      vec3 ray=normalize(world-viewer);
      float down=ray.z<-.01 ? occlusion(viewer+ray*((${v.floor.toFixed(2)}-viewer.z)/ray.z)) : 1.;
      vec3 water=ocean(viewer,world,clockTime,down);
      // Only the sun and the bright window round it glow.
      color=vec4(pixelate(water),ray.z>0. ? .5*smoothstep(.80,1.25,dot(water,vec3(.35,.45,.2))) : 0.);
      return;
    }
    // A lamp needs no light but its own.
    if (cached.a<.18) { color=vec4(cached.rgb,.8); return; }
    // Alpha carries how much a surface faces up, so caustics land on the reef and on the tunnel's floor,
    // and a fainter pattern crosses the halls in front of the glass.
    float up=(cached.a-.2)/.8;
    float shade=over ? occlusion(world) : 1.;
    vec3 rgb=cached.rgb*(.58+.42*shade);
    float l=wet(viewer,world);
    vec3 light=vec3(0.);
    if (tank) light=vec3(.95,1.05,.90)*daylight(world.z)*.95;
    else if (inSmallTank(world)) light=vec3(.42,.62,.60);
    else if (world.z<.12) {
      // Light that has come through the glass still carries the waves.
      float near=abs(world.x)<6.6 ? exp(min(0.,world.y)*.34)*step(world.y,.1)+exp(min(0.,${v.north.toFixed(2)}-world.y)*.40)*step(${(v.north-.1).toFixed(2)},world.y) : step(14.,world.x)*exp((14.-world.x)*.5);
      light=vec3(.30,.80,.95)*(over ? .30 : .16*near);
    }
    if (up>.05 && light.g>.004) {
      vec2 at=over ? world.xy : vec2(world.x,world.y*.55);
      rgb+=light*up*up*shade*caustic(at-vec2(.10,.30)*(world.z-${v.top.toFixed(2)}),clockTime)*exp(-l*vec3(.075,.05,.045))*(.35+cached.rgb*1.9);
    }
    color=vec4(shade<1. || light.g>0. ? pixelate(rgb) : rgb,0.);
  }`);e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"still"),3),e.uniform1i(e.getUniformLocation(o,"depths"),4);const[a,c,f,u,x,T]=["eye","scale","clockTime","lift","casters","stature"].map(p=>e.getUniformLocation(o,p));e.useProgram(s.program);let n,m,w,E,d;const y=(p,_,A,q,z,k,L,P,O,h)=>{(p!==n||_!==m)&&(e.bindFramebuffer(e.FRAMEBUFFER,i),w&&(e.deleteTexture(w),e.deleteTexture(E)),w=M(e,3,!1,p,_),E=M(e,4,!0,p,_),complete(e),n=p,m=_,d=null),A!==d&&(e.bindFramebuffer(e.FRAMEBUFFER,i),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),q(),e.clearColor(.045,.06,.13,1),d=A),e.bindFramebuffer(e.FRAMEBUFFER,h),e.useProgram(o),e.uniform4f(a,...z.slice(0,4)),e.uniform1f(T,z[4]),e.uniform2f(c,...k),e.uniform1f(f,P),e.uniform1f(u,L),e.uniform4fv(x,O),e.depthFunc(e.ALWAYS),e.drawArrays(e.TRIANGLES,0,3),e.depthFunc(e.LESS),e.useProgram(s.program)};return y.release=()=>{w&&(e.bindFramebuffer(e.FRAMEBUFFER,i),e.deleteTexture(w),e.deleteTexture(E),e.bindFramebuffer(e.FRAMEBUFFER,null)),w=E=n=m=d=void 0},y}export function finishPass(e,s){const i=`#version 300 es
  void main(){
    gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
  }`,o=`#version 300 es
  precision highp float;
  uniform sampler2D image, wide;
  uniform vec2 texel;
  out vec4 color;
  `,a=`
  uniform highp sampler2D depths;
  uniform vec2 scale;
  uniform float lift, pools, top;
  uniform vec4 eye;
  uniform float stature;
  // A pass at half size looks exactly between two of the depth's texels, where rounding would pick one or the other
  // row by row. A quarter of a texel settles it, and a point is then placed where its depth was measured.
  vec2 texelAt(vec2 uv) { vec2 size=vec2(textureSize(depths,0)); return (floor(uv*size+.25)+.5)/size; }
  float far(vec2 uv) { return .1/(2.002-2.*textureLod(depths,texelAt(uv),0.).r); }
  vec3 point(vec2 uv, float z) { return vec3(((uv*2.-1.)-vec2(0.,lift))*z/scale,z); }
  vec3 at(vec2 uv) { return point(texelAt(uv),far(uv)); }
  float grain(vec2 p) { return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  // 1 on the polished floor, 2 on open water (whose bed is what the depth holds), 0 elsewhere.
  float floorAt(vec2 uv, float z, out float level) {
    float down=lift-(uv.y*2.-1.), height=stature-down*z/scale.y;
    level=top;
    if (down<.02) return 0.;
    if (pools>0. && height<-.07) {
      // The lily pools' surface is solid; the koi pond's is not, and its pads float on it.
      bool koi=eye.y+eye.w*z-eye.z*(uv.x*2.-1.)*z/scale.x>8.6;
      level=koi ? -.1 : -.08;
      return height<(koi ? -.096-.0008*z : -.079+.0008*z) ? 2. : 0.;
    }
    return abs(height-top)<.012+.0012*z ? 1. : 0.;
  }`,c={bright:o+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) {
        vec4 c=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel);
        float light=dot(c.rgb,vec3(.3,.59,.11));
        sum+=c.rgb*max(c.a,.55*smoothstep(.86,1.,light));
      }
      color=vec4(sum*.25,1.);
    }`,shrink:o+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) sum+=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel).rgb;
      color=vec4(sum*.25,1.);
    }`,blur:o+`void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(image,0));
      vec3 sum=texture(image,uv).rgb*.227;
      sum+=(texture(image,uv+texel*1.385).rgb+texture(image,uv-texel*1.385).rgb)*.3162;
      sum+=(texture(image,uv+texel*3.231).rgb+texture(image,uv-texel*3.231).rgb)*.0703;
      color=vec4(sum,1.);
    }`,contact:o+a+`void main(){
      vec2 uv=gl_FragCoord.xy*texel;
      vec3 p=at(uv);
      float z=p.z, light=1.;
      if (z<14. && !(pools>0. && p.y<-1.88)) {
        // Take each slope from the nearer neighbour, so an edge does not bend the face beside it.
        vec2 dx=vec2(texel.x,0.), dy=vec2(0.,texel.y);
        vec3 l=p-at(uv-dx), r=at(uv+dx)-p, d=p-at(uv-dy), u=at(uv+dy)-p;
        vec3 n=normalize(cross(abs(l.z)<abs(r.z) ? l : r,abs(d.z)<abs(u.z) ? d : u));
        if (dot(n,p)>0.) n=-n;
        float turn=6.2832*grain(gl_FragCoord.xy), shut=0.;
        for (int i=0;i<10;i++) {
          float a=turn+2.4*float(i), reach=.5*sqrt((float(i)+.5)/10.);
          vec3 v=at(uv+clamp(reach*scale*.5/z,-.16,.16)*vec2(cos(a),sin(a)))-p;
          float far2=dot(v,v);
          shut+=max(0.,dot(v,n)-.012*z*.3-.01)/(sqrt(far2)+.03)*max(0.,1.-far2*3.2);
        }
        light=mix(clamp(1.-shut*.23,0.,1.),1.,smoothstep(7.,14.,z));
      }
      float code=min(z,49.9)/50.;
      color=vec4(light,floor(code*255.)/255.,fract(code*255.),1.);
    }`,calm:o+`void main(){
      ivec2 p=ivec2(gl_FragCoord.xy), edge=textureSize(image,0)-1;
      vec3 own=texelFetch(image,p,0).rgb;
      float z=own.g+own.b/255., sum=0., all=0.;
      for (int i=-2;i<2;i++) for (int j=-2;j<2;j++) {
        vec3 c=texelFetch(image,clamp(p+ivec2(i,j),ivec2(0),edge),0).rgb;
        float w=exp(-abs(c.g+c.b/255.-z)/(z*.03+.0004));
        sum+=c.r*w;
        all+=w;
      }
      color=vec4(vec3(sum/all),1.);
    }`,settle:o+`void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(image,0));
      color=vec4(0.);
      for (int i=0;i<4;i++) color+=.25*texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel);
    }`,mirror:o+a+`uniform float polish, clockTime;
    void main(){
      color=vec4(0.);
      vec2 uv=gl_FragCoord.xy*texel;
      float level, down=lift-(uv.y*2.-1.), kind=floorAt(texelAt(uv),far(uv),level);
      if (kind==0.) return;
      float tall=stature-level, near=tall*scale.y/down, column=uv.x;
      if (kind>1.) {
        // Pools ripple: the mirrored column wavers with the world, not with the screen.
        float side=(uv.x*2.-1.)*near/scale.x;
        vec2 w=eye.xy+vec2(eye.w,-eye.z)*side+eye.zw*near;
        float wave=sin(w.x*5.1+w.y*2.3+clockTime*1.1)+sin(w.x*-3.7+w.y*6.1-clockTime*.9)+.6*sin(w.x*11.+w.y*9.+clockTime*1.7);
        column+=wave*.0045/(1.+near*.12);
        down*=1.+wave*.012;
      }
      float start=lift-down, end=min(1.,lift+down*.985), before=start, y=start, shift=grain(gl_FragCoord.xy);
      float ray=near, last=near, reach=0.;
      bool hit=false;
      for (int i=0;i<36;i++) {
        y=mix(start,end,(float(i)+.2+.8*shift)/36.);
        ray=2.*tall*scale.y/(lift+down-y);
        reach=far(vec2(column,y*.5+.5));
        // A step can pass behind a thing only as far as it travelled; farther than that, it went by beyond it.
        if (reach<ray && ray-reach<(ray-last)*1.6+.3) { hit=true; break; }
        before=y;
        last=ray;
      }
      if (!hit) return;
      for (int i=0;i<5;i++) {
        float mid=(before+y)*.5, seen=far(vec2(column,mid*.5+.5));
        ray=2.*tall*scale.y/(lift+down-mid);
        if (seen<ray && ray-seen<1.2+.2*ray) { y=mid; reach=seen; } else before=mid;
      }
      // Polish is never perfect: what stands farther from the floor is softer in it.
      float soft=(kind>1. ? .0010 : .0020)*min(4.,max(0.,reach/near-1.)*2.+.15);
      vec2 at=vec2(column,y*.5+.5);
      vec3 rgb=vec3(0.);
      for (int i=-1;i<2;i++) rgb+=textureLod(image,at+soft*(float(i)+shift-.5)*vec2(.5,2.),0.).rgb;
      float graze=1.-tall/sqrt(tall*tall+near*near);
      float share=kind>1. ? (reach>16. ? 0. : .20+.62*graze*graze) : polish*(.30+.70*graze*graze);
      share*=1.-smoothstep(.93,1.,y);
      color=vec4(rgb*share/3.,share);
    }`,beams:o+a+waterLight+G+`uniform float clockTime;
    void main(){
      vec2 uv=gl_FragCoord.xy*texel;
      vec3 viewer=vec3(eye.xy,stature), p=point(texelAt(uv),min(far(uv),40.));
      vec3 world=vec3(eye.xy+vec2(eye.w,-eye.z)*p.x+eye.zw*p.z,stature+p.y), d=world-viewer;
      float l=length(d);
      d/=l;
      // Where the line enters the tank and leaves it.
      vec3 e=d+(1.-step(vec3(1e-4),abs(d)))*1e-4, s=(vec3(-${v.x.toFixed(1)},0.,${v.floor.toFixed(2)})-viewer)/e, f=(vec3(${v.x.toFixed(1)},${v.north.toFixed(1)},${v.top.toFixed(2)})-viewer)/e;
      vec3 first=min(s,f), last=max(s,f);
      float from=max(0.,max(first.x,max(first.y,first.z))), to=min(l,min(last.x,min(last.y,last.z)));
      color=vec4(0.);
      if (to<=from) return;
      to=min(to,from+20.);
      float step1=(to-from)/14., sum=0., shift=grain(gl_FragCoord.xy);
      for (int i=0;i<14;i++) {
        float a=from+(float(i)+shift)*step1;
        vec3 q=viewer+d*a;
        if (!submerged(q)) continue;
        // Follow the light back to where it came through the surface.
        vec2 at=q.xy-vec2(.0994,.2982)*(q.z-${v.top.toFixed(2)});
        float b=lightNet(at*.105,clockTime,2.6)*1.5+lightNet(at*vec2(.047,.041)+.3,clockTime*.5,3.)*1.2-.16;
        sum+=max(0.,b)*exp((q.z-${v.top.toFixed(2)})*.12-(a-from)*.075);
      }
      float toward=max(0.,dot(d,sunward));
      color=vec4(vec3(.32,.86,1.)*sum*step1*.21*(.55+1.1*toward*toward),1.);
    }`,finish:o+a+`uniform sampler2D close, mirrored, contacts, sunbeams;
    uniform float deep, sunny;
    void main(){
      vec4 own=texelFetch(image,ivec2(gl_FragCoord.xy),0);
      vec3 rgb=own.rgb;
      vec2 uv=gl_FragCoord.xy*texel;
      if (deep>0.) {
        float level, z=far(uv);
        // Shade warms as it deepens, and never dims a lamp.
        float light=mix(texture(contacts,uv).r,1.,min(1.,own.a*2.));
        rgb*=mix(vec3(light),vec3(1.),vec3(.10,.05,.08)*(1.-light));
        vec4 m=texture(mirrored,uv);
        // Dark stone shows a reflection best; pale stone would only turn grey under it.
        float kind=m.a>.004 ? floorAt(uv,z,level) : 0.;
        if (kind>0.) rgb=mix(rgb,m.rgb/m.a,m.a*(kind>1. ? 1. : 1.-.75*smoothstep(.25,.75,dot(rgb,vec3(.3,.59,.11)))));
      }
      // Beams brighten what they cross without ever washing out what is bright already.
      if (sunny>0.) rgb+=texture(sunbeams,uv).rgb*(1.-.6*rgb);
      vec3 glow=texture(close,uv).rgb*.38+texture(wide,uv).rgb*.62;
      // Screen the glow on, so it lifts dark stone and never burns out a lamp.
      rgb=1.-(1.-rgb)*(1.-min(glow,vec3(1.))*.72);
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      color=vec4(rgb+(grain-.5)/255.,1.);
    }`};for(const t of Object.values(c))begin(e,i,t);const f=Object.fromEntries(Object.entries(c).map(([t,r])=>[t,compile(e,i,r)])),u={},x={};for(const[t,r]of Object.entries(f))e.useProgram(r),u[t]=e.getUniformLocation(r,"texel"),e.uniform1i(e.getUniformLocation(r,"image"),6),e.uniform1i(e.getUniformLocation(r,"wide"),7),e.uniform1i(e.getUniformLocation(r,"close"),8),e.uniform1i(e.getUniformLocation(r,"depths"),9),e.uniform1i(e.getUniformLocation(r,"mirrored"),10),e.uniform1i(e.getUniformLocation(r,"contacts"),11),e.uniform1i(e.getUniformLocation(r,"sunbeams"),14),x[t]=Object.fromEntries(["scale","lift","pools","eye","stature","polish","clockTime","deep","top","sunny"].map(l=>[l,e.getUniformLocation(r,l)]));e.useProgram(s.program);const T=e.getInternalformatParameter(e.RENDERBUFFER,e.RGBA8,e.SAMPLES)?.[0]??0;let n,m,w,E=[],d,y,p,_,A,q;const z=(t,r)=>(E.push(()=>e["delete"+t](r)),r);function k(){for(const t of E)t();E=[],n=m=void 0}function L(t,r,l,b){e.bindRenderbuffer(e.RENDERBUFFER,z("Renderbuffer",e.createRenderbuffer())),e.renderbufferStorageMultisample(e.RENDERBUFFER,w,t,r,l),e.framebufferRenderbuffer(e.FRAMEBUFFER,b,e.RENDERBUFFER,e.getParameter(e.RENDERBUFFER_BINDING))}function P(t,r){const l=z("Framebuffer",e.createFramebuffer());e.bindFramebuffer(e.FRAMEBUFFER,l);const b=z("Texture",M(e,6,!1,t,r,e.LINEAR));return{buffer:l,tex:b,w:t,h:r}}function O(t,r){k(),w=Math.min(T,t*r<=27e5?4:t*r<=5e6?2:0),p=P(t,r),y=p.buffer,A=z("Texture",M(e,9,!0,t,r)),w>1?(d=z("Framebuffer",e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,d),L(e.RGBA8,t,r,e.COLOR_ATTACHMENT0),L(e.DEPTH_COMPONENT24,t,r,e.DEPTH_ATTACHMENT)):(w=0,d=y),complete(e),q=[0,1,2,3].map(()=>P(Math.ceil(t/2),Math.ceil(r/2))),_=[4,16].map(l=>[0,1].map(()=>P(Math.max(1,Math.ceil(t/l)),Math.max(1,Math.ceil(r/l))))),e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0),n=t,m=r}function h(t,r,l,b,C){e.useProgram(f[t]),e.uniform2f(u[t],b,C),e.bindTexture(e.TEXTURE_2D,r.tex),e.bindFramebuffer(e.FRAMEBUFFER,l?.buffer??null),e.viewport(0,0,l?.w??n,l?.h??m),e.drawArrays(e.TRIANGLES,0,3)}return{release:k,begin(t,r,l){return l?((t!==n||r!==m)&&O(t,r),d):(k(),null)},end(t){d!==y&&(e.bindFramebuffer(e.READ_FRAMEBUFFER,d),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,y),e.blitFramebuffer(0,0,n,m,0,0,n,m,e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT,e.NEAREST),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,[e.COLOR_ATTACHMENT0,e.DEPTH_ATTACHMENT])),e.disable(e.DEPTH_TEST),e.activeTexture(e.TEXTURE6);for(const $ of[...t.deep?["contact","mirror"]:[],...t.sea?["beams"]:[],"finish"]){const R=x[$];e.useProgram(f[$]),e.uniform2f(R.scale,...t.scale),e.uniform1f(R.lift,t.lift),e.uniform4f(R.eye,...t.eye.slice(0,4)),e.uniform1f(R.stature,t.eye[4]),e.uniform1f(R.pools,t.pools?1:0),e.uniform1f(R.polish,t.polish),e.uniform1f(R.top,t.floor),e.uniform1f(R.clockTime,t.time),e.uniform1f(R.deep,t.deep?1:0),e.uniform1f(R.sunny,t.sea?1:0)}const[[r,l],[b,C]]=_,[F,N,U,B]=q;e.activeTexture(e.TEXTURE9),e.bindTexture(e.TEXTURE_2D,A),e.activeTexture(e.TEXTURE6),t.deep&&(h("contact",p,F,1/F.w,1/F.h),h("calm",F,N,0,0),h("mirror",p,F,1/U.w,1/U.h),h("settle",F,U,1/U.w,1/U.h),e.activeTexture(e.TEXTURE10),e.bindTexture(e.TEXTURE_2D,U.tex),e.activeTexture(e.TEXTURE11),e.bindTexture(e.TEXTURE_2D,N.tex),e.activeTexture(e.TEXTURE6)),t.sea&&(h("beams",p,F,1/F.w,1/F.h),h("settle",F,B,1/B.w,1/B.h),e.activeTexture(e.TEXTURE14),e.bindTexture(e.TEXTURE_2D,B.tex),e.activeTexture(e.TEXTURE6)),h("bright",p,r,1/n,1/m),h("blur",r,l,1/r.w,0),h("blur",l,r,0,1/r.h),h("shrink",r,b,1/r.w,1/r.h),h("blur",b,C,1/b.w,0),h("blur",C,b,0,1/b.h),e.activeTexture(e.TEXTURE7),e.bindTexture(e.TEXTURE_2D,b.tex),e.activeTexture(e.TEXTURE8),e.bindTexture(e.TEXTURE_2D,r.tex),e.activeTexture(e.TEXTURE6),h("finish",p,null,1/n,1/m);for(const $ of[6,7,8,9,10,11,14])e.activeTexture(e.TEXTURE0+$),e.bindTexture(e.TEXTURE_2D,null);e.activeTexture(e.TEXTURE0),e.enable(e.DEPTH_TEST),e.useProgram(s.program)}}}
