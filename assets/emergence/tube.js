// The screens of the museum's old computers: a bulging tube whose picture is drawn fifteen times a second on a sheet of its
// own, with its scan lines, and its light on whatever stands before it. A computer says where its glass is and what it
// shows: { at, turn, glass, setting, show, light, lean }.
import { compile } from "./render-passes.js";
const { sin, cos } = Math;

const vertex = `#version 300 es
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
uniform vec3 middle, across, rise;
out vec2 uv;
out float dist;
void main() {
  uv=vec2(gl_VertexID%2,gl_VertexID/2);
  vec3 at=middle+across*(uv.x*2.-1.)+rise*(uv.y*2.-1.);
  vec2 delta=at.xy-eye.xy;
  float z=dot(delta,eye.zw);
  dist=z;
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),at.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D screen;
uniform vec3 dark;
uniform float rows;
in vec2 uv;
in float dist;
out vec4 color;
void main() {
  vec2 s=uv*2.-1.;
  // The tube bulges: its picture draws in toward the corners.
  s*=1.+.035*dot(s.yx,s.yx);
  vec3 picture=texture(screen,vec2(.5+.5*s.x,.5-.5*s.y)).rgb;
  float lines=uv.y*rows, scan=1.-.16*(.5+.5*cos(lines*6.2832))*(1.-smoothstep(.25,.6,fwidth(lines)));
  vec2 rim=1.-smoothstep(.93,1.01,abs(s));
  // Its glass gives back a little of the room.
  float sheen=.05*smoothstep(.2,1.,uv.y-.35*uv.x);
  vec3 rgb=(dark+picture*1.12)*scan*rim.x*rim.y+vec3(.55,.80,1.)*sheen;
  color=vec4(rgb,.34*dot(picture,vec3(.3,.5,.2))*rim.x*rim.y*(1.-smoothstep(5.,16.,dist)));
}`;
export const tubeSources = [vertex, fragment];

const n = v => v.toFixed(4), v3 = v => "vec3("+v.map(n).join()+")";
// The light a tube throws before it, for the shader of the room it stands in.
export const tubeLight = ({ at, turn, light }) => `{
    vec3 to=${v3(at)}-world;
    float far=dot(to,to), before=dot(to.xy,vec2(${n(sin(turn))},${n(cos(turn))}));
    rgb+=base*${v3(light)}*max(0.,.2+dot(n,to*inversesqrt(far)))*smoothstep(-.02,.12,before)*.055/(.05+far);
  }`;

// A texture unit no other pass touches. Each tube puts its own sheet in it.
const unit = 19;
// tubes: a tube for each room that has one. draw(room, …) draws that room's. wake(room, on) says whether somebody is at it.
export function tubePass(gl, scene, tubes) {
  const program = compile(gl,vertex,fragment), vao = gl.createVertexArray(), lit = {};
  const at = Object.fromEntries(["eye","stature","lift","scale","screen","middle","across","rise","dark","rows"].map(name => [name,gl.getUniformLocation(program,name)]));
  gl.useProgram(program);
  gl.uniform1i(at.screen,unit);
  gl.useProgram(scene.program);
  function started(room) {
    const sheet = Object.assign(document.createElement("canvas"),tubes[room].setting), texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for (const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    return { sheet, page:sheet.getContext("2d"), texture, awake:false };
  }
  function picture(room, time) {
    gl.activeTexture(gl.TEXTURE0+unit);
    const own = lit[room] ??= started(room);
    gl.bindTexture(gl.TEXTURE_2D,own.texture);
    // Fifteen pictures a second are enough for an old tube.
    const beat = Math.floor(time*15)*2+own.awake;
    if (own.shown!==beat) {
      tubes[room].show(own.page,time,own.awake);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,own.sheet);
      gl.generateMipmap(gl.TEXTURE_2D);
      own.shown = beat;
    }
    gl.activeTexture(gl.TEXTURE0);
  }
  return {
    wake(room, on) { if (lit[room]) lit[room].awake = on; },
    draw(room, time, view, zoom, raise) {
      const tube = tubes[room];
      if (!tube) return;
      picture(room,time);
      const { turn, glass:[w,h], lean = 0, light, setting } = tube, s = sin(turn), c = cos(turn);
      gl.useProgram(program);
      gl.uniform4f(at.eye,...view.slice(0,4));
      gl.uniform1f(at.stature,view[4]);
      gl.uniform1f(at.lift,raise);
      gl.uniform2f(at.scale,...zoom);
      gl.uniform3f(at.middle,...tube.at);
      gl.uniform3f(at.across,c*w,-s*w,0);
      gl.uniform3f(at.rise,s*sin(lean)*h,c*sin(lean)*h,cos(lean)*h);
      gl.uniform3f(at.dark,...light.map(v => v*.04));
      gl.uniform1f(at.rows,setting.height/2);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.bindVertexArray(null);
      gl.useProgram(scene.program);
    }
  };
}
