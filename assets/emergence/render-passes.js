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

function complete(gl) {
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("Incomplete render target");
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE0);
}

// Project along the skylight direction. Omit the sky box and luminous art.
export const sunlight = `
vec3 lightSpace(vec3 p) {
  return vec3((p.xy-vec2(-.58,.37)*p.z)/12.,-p.z*.113);
}`;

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
  let last;
  return (id,render) => {
    if (last===id) return;
    gl.useProgram(program);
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

export function reefPass(gl,scene) {
  const buffer=gl.createFramebuffer();
  const composite=compile(gl,`#version 300 es
  void main(){
    gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
  }`,`#version 300 es
  precision highp float;
  uniform highp sampler2D still, depths;
  out vec4 color;
  void main() {
    ivec2 p=ivec2(gl_FragCoord.xy);
    color=texelFetch(still,p,0);
    gl_FragDepth=texelFetch(depths,p,0).r;
  }`);
  gl.useProgram(composite);
  gl.uniform1i(gl.getUniformLocation(composite,"still"),3);
  gl.uniform1i(gl.getUniformLocation(composite,"depths"),4);
  gl.useProgram(scene);
  let width, height, color, depth, previous;
  return (w,h,view,render) => {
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
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      render();
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      previous=view;
    }
    gl.useProgram(composite);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);
    gl.useProgram(scene);
  };
}
