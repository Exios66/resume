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
export const frames = { gallery:[-.58,.37,0,12], tank:[.12,.3,4.5,15] };

export function shadowPass(gl, scene) {
  const program=compile(gl,`#version 300 es
  layout(location=0) in vec4 point;
  ${sunlight}
  void main(){
    gl_Position = (point.w==6. || point.w==9.) ? vec4(2.,2.,2.,1.) :
      vec4(lightSpace(point.xyz*.001),1.);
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
  gl.uniform1i(gl.getUniformLocation(scene,"shade"),2);
  const own=gl.getUniformLocation(program,"sunFrame"), theirs=gl.getUniformLocation(scene,"sunFrame");
  let last;
  return (id,render,frame) => {
    if (last===id) return;
    gl.uniform4f(theirs,...frame);
    gl.useProgram(program);
    gl.uniform4f(own,...frame);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,1536,1536);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5,3);
    render();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(scene);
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
  if (world.z<-1.1) water += vec3(.1,.3,.32)*caustic(world.xy*1.3,t)*.6;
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
  gl.useProgram(scene);
  let width, height, color, depth, previous;
  return (w,h,view,render,camera,zoom,time,casters) => {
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
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.clearColor(.045,.06,.13,1);
      previous=view;
    }
    gl.useProgram(composite);
    gl.uniform4f(eye,...camera);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,time);
    gl.uniform4fv(shadow,casters);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    gl.useProgram(scene);
  };
}
