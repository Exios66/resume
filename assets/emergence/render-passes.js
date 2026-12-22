// Owned by the walk's WebGL context. Reuse the same shadow map as the camera
// moves, and reuse the reef's color and depth while only the animals move.
export function compile(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  return program;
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
function complete(gl) {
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
// room 0 turns its clock rings, room 1 its globe, room 3 rides its boat on the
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
vec3 moved(vec3 p, float w) {
  float phase = fract(w);
  if (hall == 0 && phase == .5) {
    float s = sign(p.x), a = s*clockTime*.09, c = cos(a), d = sin(a);
    vec2 q = vec2(p.x-s*4.94, p.z-2.96);
    vec2 r = vec2(q.x*c-q.y*d, q.x*d+q.y*c);
    return vec3(s*4.94+r.x, p.y+s*(r.y-q.y)*.58/2.81, 2.96+r.y);
  }
  if (hall == 1 && phase == .25) {
    float a = clockTime*.16, c = cos(a), d = sin(a);
    vec2 q = p.xy-vec2(0.,3.);
    return vec3(q.x*c-q.y*d, 3.+q.x*d+q.y*c, p.z);
  }
  if (hall == 3) {
    if (w == 11.) { vec3 k = swell(p.xy); p.z = .1+.54*sin(k.x)+.24*cos(k.y)+.38*sin(k.z); }
    if (phase == .5) {
      float roll = .055*sin(clockTime*.8), pitch = .045*sin(clockTime*.62+.7);
      vec3 q = p-vec3(0.,5.,.9);
      q.yz += vec2(-q.z,q.y)*roll;
      q.xz += vec2(-q.z,q.x)*pitch;
      p = q+vec3(0.,5.,.9+.07*sin(clockTime*.93));
    }
  }
  if (hall == 7) {
    if (phase > 0.) {
      // Petals share one phase per triangle, so each drifts down whole and starts again above.
      float drop = fract(phase*7.31+clockTime*.035);
      p.z = max(.012, p.z-4.5*drop+.03*sin(clockTime*2.6+phase*90.+p.x*22.));
      p.xy += vec2(sin(clockTime*.7+phase*51.),cos(clockTime*.53+phase*37.))*.24*(1.-drop*.6);
    } else if (p.z > .3 && (w==5. || w==8. || (w>=13. && w<=15.) || w==17. || w==18. || w==20. || w==21. || w==27. || w==30. || (w==19. && abs(p.x)>2.6))) {
      // Every leaf and flower leans on one slow breeze, more the higher it is. Painted timber does not.
      p.xy += vec2(.016,.01)*min(p.z,5.)*sin(clockTime*.8+p.x*.5+p.y*.35);
    }
  }
  return p;
}`;
export const frames = { gallery:[-.58,.37,0,12], tank:[.12,.3,4.5,15], garden:[-.58,.37,10,19.5] };

export function shadowPass(gl, scene) {
  const program=compile(gl,`#version 300 es
  layout(location=0) in vec4 point;
  uniform highp int hall;
  ${sunlight}
  ${movement}
  void main(){
    // The sky, open water, moving waves and falling petals cast no shadow.
    bool none = point.w==6. || point.w==9. || point.w==24. || point.w==25. || (hall==3 && point.w==11.) || (hall==7 && fract(point.w)>0.);
    gl_Position = none ? vec4(2.,2.,2.,1.) : vec4(lightSpace(moved(point.xyz*.001,point.w)),1.);
  }`,`#version 300 es
  precision highp float;
  void main(){}`);
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  attachment(gl,2,true,1536,1536,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  complete(gl);
  const own=gl.getUniformLocation(program,"sunFrame");
  const [hall,clock]=["hall","clockTime"].map(name=>gl.getUniformLocation(program,name));
  let last, drawn;
  // The map is reused until the room changes, or until its moving parts do in the rooms that have them.
  return (id,render,frame,time) => {
    const moment=[0,1,3].includes(id) ? time : 0;
    if (last===id && drawn===moment) return;
    drawn=moment;
    gl.useProgram(program);
    gl.uniform4f(own,...frame);
    gl.uniform1i(hall,id);
    gl.uniform1f(clock,moment);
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
// Ridged interference of two drifting layers reads as light focused by waves.
float caustic(vec2 p, float t) {
  vec2 q = p*1.55;
  float a = noise(q+vec2(t*.21,t*.16));
  float b = noise(q*1.63-vec2(t*.17,-t*.19)+a*1.4);
  float r = abs(a-b);
  return pow(clamp(1.-r*3.1,0.,1.),5.) + .35*pow(clamp(1.-abs(a+b-1.)*3.,0.,1.),8.);
}
vec3 waterAt(vec3 world, float t) {
  vec3 water = mix(vec3(.011,.085,.205),vec3(.015,.62,.76),smoothstep(-1.4,7.,world.z));
  float u = (world.x+.29*world.z)/(1.+.035*world.z);
  float shaft = pow(noise(vec2(u*1.45,t*.12)),2.);
  shaft += .6*noise(vec2(u*4.7,t*.08));
  return water + (.015+.24*shaft)*smoothstep(-.8,6.,world.z)*vec3(.34,.94,1.);
}
vec3 waterSurface(vec3 world, float t) {
  vec3 water = waterAt(world,t);
  if (world.z>6.99) {
    // Two crossing swells refract the surface highlights. Fade the fine
    // ripples with distance and blend the waterline into the far wall.
    vec2 p=world.xy*vec2(.92,1.75);
    float swell=noise(p*.84+vec2(t*.19,-t*.32));
    vec2 uv=p+vec2(swell,sin(p.x*1.6+t*.6)*.23);
    float ripple=noise(uv*4.7+vec2(-t*.41,t*.33));
    float lace=caustic(uv*1.48,t);
    float glint=smoothstep(.63,.88,.53*swell+.47*ripple);
    float edge=1.-smoothstep(12.,14.,max(abs(world.x),world.y));
    water+=edge*(vec3(.08,.26,.29)*(swell-.45)+
      vec3(.51,.84,.81)*(.38*lace+.56*glint+.14*ripple));
  }
  if (world.z<-1.1) {
    // Rippled sand between the rocks, lost to the blue as the tank deepens.
    float drift=noise(world.xy*.8);
    float ripple=.5+.5*sin(world.y*9.+world.x*1.4+drift*7.);
    vec3 sand=vec3(.19,.36,.37)*(.72+.2*ripple+.3*drift);
    water=mix(water,sand,exp(-max(0.,world.y)*.17)*.85);
    water+=vec3(.16,.4,.4)*caustic(world.xy*1.3,t)*.7;
  }
  // Marine snow on a 3D grid, so no flat wall lines it up into rows.
  vec3 q = world*13.+vec3(sin(world.y*.7+t*.11)*2.,0.,t*.5), f = fract(q)-.5, c = floor(q);
  if (hash(vec2(c.x+c.y*57.,c.z))>.97 && length(f)<.2) water += .2;
  return water;
}
const float dots[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
// Quantize to the gallery's 48 levels through a 4x4 ordered dither.
vec3 pixelate(vec3 rgb) {
  ivec2 q = ivec2(gl_FragCoord.xy)%4;
  return floor(clamp(rgb,0.,1.)*48.+(dots[q.x+4*q.y]+.5)/16.)/48.;
}`;

// Soft shadows from the large animals and the bait ball. Each caster is an
// ellipse at its own height; a point looks back up the tank light to that
// height, and the penumbra widens and fades with the distance it has to span.
// Under diffuse water light this matches what the eye expects and needs no
// extra render pass.
export const casterCount = 9;
export const castShadow = `
uniform vec4 casters[${2*9}];
float occlusion(vec3 p) {
  float lit = 1.;
  for (int i=0;i<${9};i++) {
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
  uniform vec2 scale;
  uniform float clockTime;
  out vec4 color;
  ${waterLight}
  ${castShadow}
  void main() {
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec4 cached=texelFetch(still,p,0);
    float depth=texelFetch(depths,p,0).r;
    gl_FragDepth=depth;
    // Rebuild the world point from the walk's projection and stored depth.
    float z=.1/(1.002-(depth*2.-1.));
    vec2 ndc=(vec2(p)+.5)/vec2(textureSize(still,0))*2.-1.;
    vec2 view=(ndc*z-vec2(0.,.07*z))/scale;
    vec3 world=vec3(eye.xy+vec2(eye.w,-eye.z)*view.x+eye.zw*z,view.y+1.8);
    // Animals shade what lies beneath them inside the tank, softer with distance.
    // Open water has nothing to catch a shadow; only the sand floor and reef do.
    bool tank=world.y>.1 && world.y<14.9 && world.z<7.1;
    if (cached.a<.1) {
      vec3 water=waterSurface(world,clockTime);
      if (world.z<-1.1 && tank) water*=.62+.38*occlusion(world);
      color=vec4(pixelate(water),1.);
      return;
    }
    // Alpha carries how much a surface faces up, so caustics land on the reef
    // and a faint pattern crosses the lobby floor through the glass.
    float up=(cached.a-.2)/.8;
    float shade=tank ? occlusion(world) : 1.;
    vec3 rgb=cached.rgb*(.58+.42*shade);
    float light=world.y>.1 ? .42*exp(-max(0.,7.15-world.z)*.13)
      : world.z<.12 ? .1*exp(world.y*.32) : 0.;
    if (light>0. && up>.05) {
      vec2 at=world.y>.1 ? world.xy : vec2(world.x,world.y*.55);
      rgb+=vec3(.36,.86,1.)*light*up*shade*caustic(at,clockTime);
    }
    color=vec4(shade<1. || light>0. ? pixelate(rgb) : rgb,1.);
  }`);
  gl.useProgram(composite);
  gl.uniform1i(gl.getUniformLocation(composite,"still"),3);
  gl.uniform1i(gl.getUniformLocation(composite,"depths"),4);
  const [eye,scale,clock,shadow]=["eye","scale","clockTime","casters"].map(name=>gl.getUniformLocation(composite,name));
  gl.useProgram(scene.program);
  let width, height, color, depth, previous;
  // target is the framebuffer the frame is being built in, or null for the screen.
  const pass = (w,h,view,render,camera,zoom,time,casters,target) => {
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
    gl.uniform4f(eye,...camera);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,time);
    gl.uniform4fv(shadow,casters);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    gl.useProgram(scene.program);
  };
  // Give the full-size cache back while nobody is looking at the tank.
  pass.release = () => {
    if (color) { gl.deleteTexture(color); gl.deleteTexture(depth); }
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
  const programs={
    // Keep the emitted light, and a little of anything brighter than white marble.
    bright:compile(gl,cover,head+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) {
        vec4 c=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel);
        float light=dot(c.rgb,vec3(.3,.59,.11));
        sum+=c.rgb*max(c.a,.55*smoothstep(.86,1.,light));
      }
      color=vec4(sum*.25,1.);
    }`),
    shrink:compile(gl,cover,head+`void main(){
      vec2 uv=gl_FragCoord.xy*texel*4.;
      vec3 sum=vec3(0.);
      for (int i=0;i<4;i++) sum+=texture(image,uv+(vec2(i%2,i/2)*2.-1.)*texel).rgb;
      color=vec4(sum*.25,1.);
    }`),
    // A nine-tap Gaussian in five bilinear reads along texel.
    blur:compile(gl,cover,head+`void main(){
      vec2 uv=gl_FragCoord.xy/vec2(textureSize(image,0));
      vec3 sum=texture(image,uv).rgb*.227;
      sum+=(texture(image,uv+texel*1.385).rgb+texture(image,uv-texel*1.385).rgb)*.3162;
      sum+=(texture(image,uv+texel*3.231).rgb+texture(image,uv-texel*3.231).rgb)*.0703;
      color=vec4(sum,1.);
    }`),
    finish:compile(gl,cover,head+`uniform sampler2D close;
    void main(){
      vec3 rgb=texelFetch(image,ivec2(gl_FragCoord.xy),0).rgb;
      vec2 uv=gl_FragCoord.xy*texel;
      vec3 glow=texture(close,uv).rgb*.38+texture(wide,uv).rgb*.62;
      // Screen the glow on, so it lifts dark stone and never burns out a lamp.
      rgb=1.-(1.-rgb)*(1.-min(glow,vec3(1.))*.72);
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      color=vec4(rgb+(grain-.5)/255.,1.);
    }`)
  };
  const at={};
  for (const [name,program] of Object.entries(programs)) {
    gl.useProgram(program);
    at[name]=gl.getUniformLocation(program,"texel");
    gl.uniform1i(gl.getUniformLocation(program,"image"),6);
    gl.uniform1i(gl.getUniformLocation(program,"wide"),7);
    gl.uniform1i(gl.getUniformLocation(program,"close"),8);
  }
  gl.useProgram(scene.program);
  const most=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES)?.[0] ?? 0;
  let width, height, samples, made=[], many, one, picture, levels;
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
    if (samples>1) {
      many=own("Framebuffer",gl.createFramebuffer());
      gl.bindFramebuffer(gl.FRAMEBUFFER,many);
      store(gl.RGBA8,w,h,gl.COLOR_ATTACHMENT0);
    } else {
      samples=0;
      many=one;
    }
    store(gl.DEPTH_COMPONENT24,w,h,gl.DEPTH_ATTACHMENT);
    complete(gl);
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
    begin(w,h,rich) {
      if (!rich) { release(); return null; }
      if (w!==width || h!==height) build(w,h);
      return many;
    },
    end() {
      if (many!==one) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,many);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,one);
        gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
        // A tiled phone GPU need not write the samples or depth back to memory.
        gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
      }
      gl.disable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE6);
      const [[a,b],[c,d]]=levels;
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
      for (const unit of [6,7,8]) { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,null); }
      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(scene.program);
    }
  };
}
