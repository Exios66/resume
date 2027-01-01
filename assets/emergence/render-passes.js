// Owned by the walk's WebGL context. Reuse the same shadow map as the camera
// moves, and reuse the reef's color and depth while only the animals move.
import { towerClock, sortingClock, hourHand, minuteHand } from "./clock.js";
import { acts, begun, berth } from "./exhibits.js";
import { carry, tags } from "./airport.js";
import { tank } from "./aquarium.js";
import { sea } from "./water.js";
import { spout, spoutBeat } from "./places.js";
import { pivots } from "./landmarks.js";
export const netUnit = 13;
// Starts a program without waiting for it. Asking how a shader fared makes the page wait for that shader, so
// programs that are needed together are begun together and the graphics driver can work on them side by side.
const underway = new WeakMap();
export function begin(gl, vertex, fragment) {
  if (!underway.has(gl)) underway.set(gl,new Map());
  const waiting = underway.get(gl), key = vertex+fragment;
  if (!waiting.has(key)) {
    const program = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      return shader;
    });
    gl.linkProgram(program);
    waiting.set(key,{ program, shaders });
  }
  return key;
}
export function compile(gl, vertex, fragment) {
  const key = begin(gl,vertex,fragment), { program, shaders } = underway.get(gl).get(key);
  underway.get(gl).delete(key);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    throw Error(shaders.map(shader => gl.getShaderInfoLog(shader)).find(Boolean) || gl.getProgramInfoLog(program));
  }
  for (const shader of shaders) gl.deleteShader(shader);
  // The net of light is one texture for every program that draws water, always in the same unit.
  const net = gl.getUniformLocation(program,"net");
  if (net) {
    const before = gl.getParameter(gl.CURRENT_PROGRAM);
    gl.useProgram(program);
    gl.uniform1i(net,netUnit);
    gl.useProgram(before);
  }
  return program;
}

// Keeps a list of what is made on this context, and returns the way to hand it all back: a few objects a frame, and
// only while the page is on screen, since a hidden page has no frames. WEBGL_lose_context takes whatever is left from the
// driver in one instant, and a phone restarted at that moment, so it is only for a context that is already empty. That
// one does have to go: browsers keep emptied ones too, and past their limit (16 in Chromium) they shut the oldest.
export function returnable(gl) {
  // Framebuffers and renderbuffers first: a texture is only let go of once nothing it is attached to is left.
  const made = ["Framebuffer","Renderbuffer","Texture","VertexArray","Buffer","Program","Shader"].map(kind => {
    const things = new Set(), make = gl["create"+kind], drop = gl["delete"+kind];
    gl["create"+kind] = (...how) => {
      const thing = make.apply(gl,how);
      if (thing) things.add(thing);
      return thing;
    };
    gl["delete"+kind] = thing => {
      things.delete(thing);
      drop.call(gl,thing);
    };
    return { things, drop:gl["delete"+kind] };
  });
  function some() {
    if (gl.isContextLost()) return;
    let left = 4;
    for (const { things, drop } of made) for (const thing of things) if (left) {
      left--;
      drop(thing);
    }
    // Only a frame that finds nothing closes it: a room still coming down the line builds its things whenever it lands.
    if (left===4) return void gl.getExtension("WEBGL_lose_context")?.loseContext();
    gl.flush();
    requestAnimationFrame(some);
  }
  return () => {
    if (gl.isContextLost()) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindVertexArray(null);
    gl.useProgram(null);
    gl.canvas.width = gl.canvas.height = 1;
    requestAnimationFrame(some);
  };
}

function attachment(gl,unit,depth,width,height,filter=gl.NEAREST) {
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+unit);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D,1,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  return tex;
}

// Restore the default target before reporting a failure, so the caller can
// fall back to the guide without drawing into a broken framebuffer.
export function complete(gl) {
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE0);
  if (!ok) throw Error("Incomplete render target");
}

// Project along the skylight direction. Omit the sky box and luminous art.
// sunFrame holds the light's horizontal tilt, a y offset and the half-extent,
// so each space can frame its own floor at full shadow resolution.
export const sunlight = `
uniform vec4 sunFrame;
vec3 lightSpace(vec3 p) {
  return vec3((p.xy-sunFrame.xy*p.z-vec2(0.,sunFrame.z))/sunFrame.w,-p.z*.113);
}`;
// What moves in each room, shared by the camera and the shadow pass so a shadow
// always follows its object. A vertex's material carries a phase in its fraction:
// rooms 0 and 8 turn their clock hands, room 1 its globe, room 3 rides its boat on the
// swell and room 7 lets its petals fall. The wave field is the one rooms.js meshes
// at t = 0; each component travels at a quarter of its deep-water speed.
export const swell = `
uniform float clockTime;
vec3 swell(vec2 p) {
  return vec3(2.*p.x+.7*p.y-1.14*clockTime, 3.*p.y+p.x-1.39*clockTime, p.x-p.y-.93*clockTime);
}
`;
// hall is the room's number: a constant in the camera's shaders (walk.js), a uniform in the shadow pass.
export const movement = `
${swell}
uniform vec2 wallClock;
${begun}
${carry}
// The height of the Tide hall's water: the two model fields, the shelter of the pier, and a passing group.
float sea(vec2 p) {
  vec3 k = swell(p);
  float s = shelter(p);
  return .1-.36*s+hush()*(1.-.8*s)*(.54*sin(k.x)+.24*cos(k.y)+.38*sin(k.z))+train(p.y).x*landing(p);
}
// The boat floats: the water under its middle and either side of it sets its height, pitch and roll.
vec3 afloat() {
  const vec2 at = vec2(0.,${berth.toFixed(1)});
  float bow = sea(at+vec2(1.1,0.)), stern = sea(at-vec2(1.1,0.)), far = sea(at+vec2(0.,.5)), near = sea(at-vec2(0.,.5));
  return vec3((2.*sea(at)+bow+stern+far+near)/6., clamp((bow-stern)*.36,-.3,.3)+.02*sin(clockTime*.62+.7), clamp((far-near)*.55,-.3,.3)+.03*sin(clockTime*.8));
}
// A wave can be steeper than a boat can lean. The water at the hull lies with it and runs out into the wave,
// so no crest stands inside the boat and no trough leaves it hanging.
float lapping(vec2 p) {
  float z = sea(p), free = clearOf(p);
  if (free >= 1.) return z;
  vec3 lie = afloat();
  return mix(lie.x+p.x*lie.y+(p.y-${berth.toFixed(1)})*lie.z, z, free);
}
bool clockHand(float w) {
  float phase = fract(w);
  return ((hall == 0 && int(w) == 5) || (hall == 8 && int(w) == 2)) && (phase == ${hourHand} || phase == ${minuteHand});
}
vec3 moved(vec3 p, float w) {
  float phase = fract(w);
  if ((hall == 0 || hall == 4) && w > 8. && w < 9.) return since < 0. ? vec3(0.,0.,-9.) : p+heads[phase > .5 ? 1 : 0];
  if (clockHand(w)) {
    // The sorting clock faces north, while the tower faces are seen from the south.
    vec2 centre = hall == 0 ? vec2(sign(p.x)*${towerClock.x},${towerClock.z}) : vec2(0.,${sortingClock.z.toFixed(1)});
    float a = (hall == 0 ? 1. : -1.)*(phase == ${hourHand} ? wallClock.x : wallClock.y);
    vec2 q = p.xz-centre;
    p.xz = centre+vec2(q.x*cos(a)+q.y*sin(a),-q.x*sin(a)+q.y*cos(a));
  }
  // The landmarks that turn, each about its own axis (landmarks.js). The orrery's worlds keep their own years.
  if (hall == 0 ? (w < 4. || w >= 10. && w < 11.) && phase > .05 && phase < .35 : (hall == 1 || hall == 3 || hall == 4) && (w < 4. || w >= 18.) && abs(phase-.6) < .001) {
    vec2 axis = ${Object.entries(pivots).map(([k,[x,y]]) => `hall == ${k} ? vec2(${x.toFixed(3)},${y.toFixed(3)}) : `).join("")}vec2(0.);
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
  if (hall == 1 && phase == ${tags[0]}) return taken(0,p);
  if (hall == 1 && phase == ${tags[1]}) return taken(1,p);
  if (hall == 1 && phase == ${tags[2]}) return taken(2,p);
  // Tiles the ant has yet to turn are folded away out of sight.
  if (hall == 5 && phase > 0. && since >= 0. && phase > since/${(acts[5].lasts-1).toFixed(1)}) return vec3(0.,0.,-9.);
  if (hall == 3) {
    if (w == 11.) p.z = lapping(p.xy);
    if (phase == .5) {
      vec3 lie = afloat(), q = p-vec3(0.,5.,.95);
      q.yz += vec2(-q.z,q.y)*lie.z;
      q.xz += vec2(-q.z,q.x)*lie.y;
      p = q+vec3(0.,${berth.toFixed(1)},lie.x);
    }
  }
  if (hall == 7) {
    if (w == 33.) {
      // The bamboo spout fills, tips, empties and knocks back against its stone once a beat (places.js).
      const float pivot = ${spout[0][0].toFixed(3)};
      float beat = fract(clockTime/${spoutBeat.toFixed(1)}), tip = smoothstep(.915,.945,beat)*(1.-pow(smoothstep(.968,1.,beat),2.));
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
}`;
export const frames = { gallery:[-.58,.37,0,12], tank:[.12,.3,7.6,18.4], garden:[-.58,.37,10,19.5] };

export function shadowPass(gl, scene) {
  const program=compile(gl,`#version 300 es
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
  ${begun}
  void main() { if (undrawn(place,phase,material)) discard; }`);
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  attachment(gl,2,true,1536,1536,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  complete(gl);
  const own=gl.getUniformLocation(program,"sunFrame");
  const [hall,clock,since]=["hall","clockTime","since"].map(name=>gl.getUniformLocation(program,name));
  let last, drawn;
  // The map is reused until the room changes, or until its moving parts do in the rooms that have them.
  return (id,render,frame,time,acted=-1) => {
    // The garden's shadows sway with its leaves, fifteen times a second: a leaf moves millimetres in between.
    const moment=[0,1,3].includes(id) ? time : id===7 ? Math.floor(time*15)/15 : id===4 || id===5 ? acted : 0;
    if (last===id && drawn===moment) return;
    drawn=moment;
    gl.useProgram(program);
    gl.uniform4f(own,...frame);
    gl.uniform1i(hall,id);
    gl.uniform1f(clock,moment);
    gl.uniform1f(since,acted);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,1536,1536);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5,3);
    render();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(scene.program);
    last=id;
  };
}

// Shared by the scene and the reef composite. The water keeps moving while the
// camera holds still: shafts, drifting snow and caustics are redrawn each frame
// from the cached depth, and the reef geometry is not.
export const waterLight = `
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
}`;

// Soft shadows from the large animals. Each caster is an
// ellipse at its own height; a point looks back up the tank light to that
// height, and the penumbra widens and fades with the distance it has to span.
// Under diffuse water light this matches what the eye expects and needs no
// extra render pass.
export const casterCount = 11;
export const castShadow = `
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
}`;

export function reefPass(gl,scene) {
  const buffer=gl.createFramebuffer();
  const composite=compile(gl,`#version 300 es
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
  ${sea}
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
    bool over=world.y>.1 && world.y<${(tank.north-.1).toFixed(2)} && abs(world.x)<${tank.x.toFixed(2)}, tank=submerged(world);
    vec3 viewer=vec3(eye.xy,stature);
    if (cached.a<.1) {
      if (world.y<-.5 || world.y>${(tank.north+.5).toFixed(2)}) {
        // The small tanks: a lit backdrop with their own ripples over it.
        float lamp=smoothstep(.6,2.6,world.z);
        color=vec4(pixelate(mix(vec3(.010,.10,.17),vec3(.05,.42,.52),lamp*lamp)+vec3(.10,.30,.32)*caustic(world.xz*1.3+world.y,clockTime)*(.25+.75*lamp)),0.);
        return;
      }
      // Animals shade the sand beneath them; open water has nothing to catch a shadow.
      vec3 ray=normalize(world-viewer);
      float down=ray.z<-.01 ? occlusion(viewer+ray*((${(tank.floor).toFixed(2)}-viewer.z)/ray.z)) : 1.;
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
      float near=abs(world.x)<6.6 ? exp(min(0.,world.y)*.34)*step(world.y,.1)+exp(min(0.,${tank.north.toFixed(2)}-world.y)*.40)*step(${(tank.north-.1).toFixed(2)},world.y) : step(14.,world.x)*exp((14.-world.x)*.5);
      light=vec3(.30,.80,.95)*(over ? .30 : .16*near);
    }
    if (up>.05 && light.g>.004) {
      vec2 at=over ? world.xy : vec2(world.x,world.y*.55);
      rgb+=light*up*up*shade*caustic(at-vec2(.10,.30)*(world.z-${tank.top.toFixed(2)}),clockTime)*exp(-l*vec3(.075,.05,.045))*(.35+cached.rgb*1.9);
    }
    color=vec4(shade<1. || light.g>0. ? pixelate(rgb) : rgb,0.);
  }`);
  gl.useProgram(composite);
  gl.uniform1i(gl.getUniformLocation(composite,"still"),3);
  gl.uniform1i(gl.getUniformLocation(composite,"depths"),4);
  const [eye,scale,clock,raise,shadow,stature]=["eye","scale","clockTime","lift","casters","stature"].map(name=>gl.getUniformLocation(composite,name));
  gl.useProgram(scene.program);
  let width, height, color, depth, previous;
  // target is the framebuffer the frame is being built in, or null for the screen.
  const pass = (w,h,view,render,camera,zoom,lift,time,casters,target) => {
    if (w!==width || h!==height) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      if (color) { gl.deleteTexture(color); gl.deleteTexture(depth); }
      color=attachment(gl,3,false,w,h);
      depth=attachment(gl,4,true,w,h);
      complete(gl);
      width=w;
      height=h;
      previous=null;
    }
    if (view!==previous) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      render();
      gl.clearColor(.045,.06,.13,1);
      previous=view;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.useProgram(composite);
    gl.uniform4f(eye,...camera.slice(0,4));
    gl.uniform1f(stature,camera[4]);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,time);
    gl.uniform1f(raise,lift);
    gl.uniform4fv(shadow,casters);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    gl.useProgram(scene.program);
  };
  // Give the full-size cache back while nobody is looking at the tank.
  pass.release = () => {
    if (color) {
      // Deleted while their own framebuffer is bound, or the driver keeps the memory for as long as they are attached.
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.deleteTexture(color);
      gl.deleteTexture(depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    color=depth=width=height=previous=undefined;
  };
  return pass;
}

// The last step of a frame: smooth the edges, then let lamps, traces and bright water
// glow. The scene is drawn into a multisampled target whose alpha says how much each
// pixel emits; the glow is that light blurred at a quarter and a sixteenth of the size.
// begin() returns the framebuffer to draw into, or null when effects are off and the
// scene goes straight to the screen. end() writes the finished picture.
export function finishPass(gl,scene) {
  const cover=`#version 300 es
  void main(){
    gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
  }`;
  const head=`#version 300 es
  precision highp float;
  uniform sampler2D image, wide;
  uniform vec2 texel;
  out vec4 color;
  `;
  // The walk's projection run backwards (walk.js, vertex): a point of the picture and its depth give a
  // point in front of the lens, x to the right, y up from the eye's height and z ahead.
  const lens=`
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
  }`;
  const sources={
    // Keep the emitted light, and a little of anything brighter than white marble.
    bright:head+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) {
        vec4 c=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel);
        float light=dot(c.rgb,vec3(.3,.59,.11));
        sum+=c.rgb*max(c.a,.55*smoothstep(.86,1.,light));
      }
      color=vec4(sum*.25,1.);
    }`,
    shrink:head+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) sum+=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel).rgb;
      color=vec4(sum*.25,1.);
    }`,
    // A nine-tap Gaussian in five bilinear reads along texel.
    blur:head+`void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(image,0));
      vec3 sum=texture(image,uv).rgb*.227;
      sum+=(texture(image,uv+texel*1.385).rgb+texture(image,uv-texel*1.385).rgb)*.3162;
      sum+=(texture(image,uv+texel*3.231).rgb+texture(image,uv-texel*3.231).rgb)*.0703;
      color=vec4(sum,1.);
    }`,
    // Contact shading: how much of the half metre around a point is walled in, from depth alone.
    // Red holds the light that is left, green and blue the distance, for the pass that smooths it.
    contact:head+lens+`void main(){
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
    }`,
    // Distances stay in the 50 m units they were stored in: only their ratio to the point's own is used.
    calm:head+`void main(){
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
    }`,
    // Average out the four by four pattern of steps that the reflections were searched with.
    settle:head+`void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(image,0));
      color=vec4(0.);
      for (int i=0;i<4;i++) color+=.25*texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel);
    }`,
    // Reflections. The walk's lens never tilts, so what a level floor mirrors at any point stands in the
    // same column of the picture: walk up that column until the mirrored ray passes behind something.
    mirror:head+lens+`uniform float polish, clockTime;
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
    }`,
    // Sunbeams: light that waves have gathered, standing in the water. Each sight line is sampled where it
    // runs under water, so the beams stop at the glass, at the reef and at whatever swims in front.
    beams:head+lens+waterLight+sea+`uniform float clockTime;
    void main(){
      vec2 uv=gl_FragCoord.xy*texel;
      vec3 viewer=vec3(eye.xy,stature), p=point(texelAt(uv),min(far(uv),40.));
      vec3 world=vec3(eye.xy+vec2(eye.w,-eye.z)*p.x+eye.zw*p.z,stature+p.y), d=world-viewer;
      float l=length(d);
      d/=l;
      // Where the line enters the tank and leaves it.
      vec3 e=d+(1.-step(vec3(1e-4),abs(d)))*1e-4, s=(vec3(-${tank.x.toFixed(1)},0.,${tank.floor.toFixed(2)})-viewer)/e, f=(vec3(${tank.x.toFixed(1)},${tank.north.toFixed(1)},${tank.top.toFixed(2)})-viewer)/e;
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
        vec2 at=q.xy-vec2(.0994,.2982)*(q.z-${tank.top.toFixed(2)});
        float b=lightNet(at*.105,clockTime,2.6)*1.5+lightNet(at*vec2(.047,.041)+.3,clockTime*.5,3.)*1.2-.16;
        sum+=max(0.,b)*exp((q.z-${tank.top.toFixed(2)})*.12-(a-from)*.075);
      }
      float toward=max(0.,dot(d,sunward));
      color=vec4(vec3(.32,.86,1.)*sum*step1*.21*(.55+1.1*toward*toward),1.);
    }`,
    finish:head+lens+`uniform sampler2D close, mirrored, contacts, sunbeams;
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
    }`
  };
  for (const fragment of Object.values(sources)) begin(gl,cover,fragment);
  const programs=Object.fromEntries(Object.entries(sources).map(([name,fragment]) => [name,compile(gl,cover,fragment)]));
  const at={}, looks={};
  for (const [name,program] of Object.entries(programs)) {
    gl.useProgram(program);
    at[name]=gl.getUniformLocation(program,"texel");
    gl.uniform1i(gl.getUniformLocation(program,"image"),6);
    gl.uniform1i(gl.getUniformLocation(program,"wide"),7);
    gl.uniform1i(gl.getUniformLocation(program,"close"),8);
    gl.uniform1i(gl.getUniformLocation(program,"depths"),9);
    gl.uniform1i(gl.getUniformLocation(program,"mirrored"),10);
    gl.uniform1i(gl.getUniformLocation(program,"contacts"),11);
    gl.uniform1i(gl.getUniformLocation(program,"sunbeams"),14);
    looks[name]=Object.fromEntries(["scale","lift","pools","eye","stature","polish","clockTime","deep","top","sunny"]
      .map(key=>[key,gl.getUniformLocation(program,key)]));
  }
  gl.useProgram(scene.program);
  const most=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES)?.[0] ?? 0;
  let width, height, samples, made=[], many, one, picture, levels, depth, sides;
  const own=(kind,thing)=>{ made.push(()=>gl["delete"+kind](thing)); return thing; };
  function release() {
    for (const drop of made) drop();
    made=[];
    width=height=undefined;
  }
  function store(format,w,h,where) {
    gl.bindRenderbuffer(gl.RENDERBUFFER,own("Renderbuffer",gl.createRenderbuffer()));
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,where,gl.RENDERBUFFER,gl.getParameter(gl.RENDERBUFFER_BINDING));
  }
  function surface(w,h) {
    const buffer=own("Framebuffer",gl.createFramebuffer());
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    const tex=own("Texture",attachment(gl,6,false,w,h,gl.LINEAR));
    return {buffer,tex,w,h};
  }
  function build(w,h) {
    release();
    // Four samples up to about 2.7 million pixels, two up to 5, none above: a UHD
    // buffer is already finer than the screen, and its samples would cost 250 MB.
    samples=Math.min(most, w*h<=2.7e6 ? 4 : w*h<=5e6 ? 2 : 0);
    picture=surface(w,h);
    one=picture.buffer;
    depth=own("Texture",attachment(gl,9,true,w,h));
    if (samples>1) {
      many=own("Framebuffer",gl.createFramebuffer());
      gl.bindFramebuffer(gl.FRAMEBUFFER,many);
      store(gl.RGBA8,w,h,gl.COLOR_ATTACHMENT0);
      store(gl.DEPTH_COMPONENT24,w,h,gl.DEPTH_ATTACHMENT);
    } else {
      samples=0;
      many=one;
    }
    complete(gl);
    sides=[0,1,2,3].map(() => surface(Math.ceil(w/2),Math.ceil(h/2)));
    levels=[4,16].map(k => [0,1].map(() => surface(Math.max(1,Math.ceil(w/k)),Math.max(1,Math.ceil(h/k)))));
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE0);
    width=w;
    height=h;
  }
  function pass(name,from,to,x,y) {
    gl.useProgram(programs[name]);
    gl.uniform2f(at[name],x,y);
    gl.bindTexture(gl.TEXTURE_2D,from.tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER,to?.buffer ?? null);
    gl.viewport(0,0,to?.w ?? width,to?.h ?? height);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {
    release,
    // rich asks for this pass at all.
    begin(w,h,rich) {
      if (!rich) { release(); return null; }
      if (w!==width || h!==height) build(w,h);
      return many;
    },
    // look holds the lens (scale, lift, eye), the clock, how polished the floor is and its height, whether there are pools,
    // and deep: whether to spend time on reflections and contact shading.
    end(look) {
      if (many!==one) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,many);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,one);
        gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
        // A tiled phone GPU need not write the samples or depth back to memory.
        gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
      }
      gl.disable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE6);
      for (const name of [...look.deep ? ["contact","mirror"] : [],...look.sea ? ["beams"] : [],"finish"]) {
        const u=looks[name];
        gl.useProgram(programs[name]);
        gl.uniform2f(u.scale,...look.scale);
        gl.uniform1f(u.lift,look.lift);
        gl.uniform4f(u.eye,...look.eye.slice(0,4));
        gl.uniform1f(u.stature,look.eye[4]);
        gl.uniform1f(u.pools,look.pools ? 1 : 0);
        gl.uniform1f(u.polish,look.polish);
        gl.uniform1f(u.top,look.floor);
        gl.uniform1f(u.clockTime,look.time);
        gl.uniform1f(u.deep,look.deep ? 1 : 0);
        gl.uniform1f(u.sunny,look.sea ? 1 : 0);
      }
      const [[a,b],[c,d]]=levels, [rough,smooth,mirror,beams]=sides;
      gl.activeTexture(gl.TEXTURE9);
      gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.activeTexture(gl.TEXTURE6);
      if (look.deep) {
        pass("contact",picture,rough,1/rough.w,1/rough.h);
        pass("calm",rough,smooth,0,0);
        pass("mirror",picture,rough,1/mirror.w,1/mirror.h);
        pass("settle",rough,mirror,1/mirror.w,1/mirror.h);
        gl.activeTexture(gl.TEXTURE10);
        gl.bindTexture(gl.TEXTURE_2D,mirror.tex);
        gl.activeTexture(gl.TEXTURE11);
        gl.bindTexture(gl.TEXTURE_2D,smooth.tex);
        gl.activeTexture(gl.TEXTURE6);
      }
      if (look.sea) {
        pass("beams",picture,rough,1/rough.w,1/rough.h);
        pass("settle",rough,beams,1/beams.w,1/beams.h);
        gl.activeTexture(gl.TEXTURE14);
        gl.bindTexture(gl.TEXTURE_2D,beams.tex);
        gl.activeTexture(gl.TEXTURE6);
      }
      pass("bright",picture,a,1/width,1/height);
      pass("blur",a,b,1/a.w,0);
      pass("blur",b,a,0,1/a.h);
      pass("shrink",a,c,1/a.w,1/a.h);
      pass("blur",c,d,1/c.w,0);
      pass("blur",d,c,0,1/c.h);
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D,c.tex);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D,a.tex);
      gl.activeTexture(gl.TEXTURE6);
      pass("finish",picture,null,1/width,1/height);
      // Leave nothing bound that the next frame draws into.
      for (const unit of [6,7,8,9,10,11,14]) { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,null); }
      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(scene.program);
    }
  };
}
