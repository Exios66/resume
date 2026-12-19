// The baked tour and this optional WebGL 2 view use the same Blender coordinates.
const vertex = `#version 300 es
layout(location=0) in vec4 point;
uniform vec4 eye;
uniform vec2 scale;
uniform vec2 bay;
out vec3 world;
out vec2 uv;
flat out int material;
void main() {
  if (length(bay) > .5) {
    uv = vec2(gl_VertexID % 2, gl_VertexID / 2);
    world = vec3(bay*5.4 + vec2(bay.y,-bay.x)*(uv.x-.5)*1.87, 3.22-uv.y*1.87);
    material = 6;
  } else {
    world = point.xyz * .001;
    material = int(point.w);
    uv = vec2(0.);
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-1.8);
  gl_Position = vec4(view*scale, z*1.005-.1, z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world;
in vec2 uv;
flat in int material;
uniform sampler2D medal;
out vec4 color;
void main() {
  if (material == 6) {
    color = texture(medal,uv);
    if (color.a < .5) discard;
    return;
  }
  vec3 palette[6] = vec3[6](vec3(1.,.64,.23),vec3(.98,.72,.61),
    vec3(.13,.17,.32),vec3(.09,.41,.43),vec3(.59,.92,1.),vec3(1.,.84,.55));
  vec3 n = normalize(cross(dFdx(world),dFdy(world)));
  float light = .42 + .32*max(0.,n.z);
  for(int i=0; i<6; i++) {
    float angle = float(i)*1.047198;
    vec3 lamp = vec3(sin(angle)*4.,cos(angle)*4.,3.6);
    vec3 d = lamp-world;
    light += 2.8*max(0.,dot(n,normalize(d)))/(2.+dot(d,d));
  }
  if (material >= 4) light = 1.;
  if (material == 0) light += .2;
  vec3 rgb = palette[material]*light + vec3(.025,.015,.07);
  color = vec4(floor(rgb*18.)/18.,1.);
}`;

async function renderer(canvas, tiles) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  const response = await fetch(new URL("rotunda.bin", import.meta.url));
  if (!response.ok) throw Error("Missing room geometry");
  const bytes = await response.arrayBuffer();
  const offset = 4 + 8*new DataView(bytes).getUint32(0,true);
  if (offset >= bytes.byteLength || (bytes.byteLength-offset)%6) throw Error("Invalid mesh");
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.045,.06,.13,1);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Int16Array(bytes,4,(offset-4)/2),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
  gl.enableVertexAttribArray(0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bytes,offset),gl.STATIC_DRAW);
  const medals = tiles.map(tile => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
    return texture;
  });
  const [eye, scale, bay] = ["eye","scale","bay"].map(name => gl.getUniformLocation(program,name));
  return (x,y,angle) => {
    const ratio = Math.max(2,canvas.clientWidth/540,canvas.clientHeight/360);
    const w = Math.round(canvas.clientWidth/ratio), h = Math.round(canvas.clientHeight/ratio);
    if (!w || !h) return;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const f = Math.min(w*1.65,h*1.22);
    gl.uniform2f(scale,f/w,f/h);
    gl.uniform4f(eye,x,y,Math.sin(angle),Math.cos(angle));
    gl.uniform2f(bay,0,0);
    gl.drawElements(gl.TRIANGLES,(bytes.byteLength-offset)/2,gl.UNSIGNED_SHORT,0);
    medals.forEach((texture,i) => {
      gl.uniform2f(bay,Math.sin(i*Math.PI/3),Math.cos(i*Math.PI/3));
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    });
  };
}

export async function createWalk(dialog, tiles, update, unavailable) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label","Walk through the rotunda. Drag to look around.");
  canvas.className = "walk-view";
  const draw = await renderer(canvas,tiles);
  const bays = tiles.map((_,i) => [5.4*Math.sin(i*Math.PI/3),5.4*Math.cos(i*Math.PI/3)]);
  let x, y, angle, frame, last, drag, active = false;
  const keys = new Set(), pointers = new Map();
  function paint() {
    if (!active) return;
    draw(x,y,angle);
    let target = -1;
    bays.forEach(([bx,by],i) => {
      const d = Math.hypot(bx-x,by-y);
      if (d < 3.2 && ((bx-x)*Math.sin(angle)+(by-y)*Math.cos(angle))/d > .92) target = i;
    });
    update(target);
  }
  function inside(a,b) {
    return Math.hypot(a,b) <= 5.65 && bays.every(([bx,by]) => Math.hypot(a-bx,b-by) >= 1.82);
  }
  function tick(now) {
    frame = 0;
    if (!active || !dialog.open || document.hidden) return;
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    const held = new Set([...keys,...pointers.values()]);
    const axis = (a,b) => Number(held.has(a))-Number(held.has(b));
    const forward = axis("up","down"), right = axis("d","a");
    angle += axis("right","left")*dt*1.85;
    const stride = 2.7*dt/Math.max(1,Math.hypot(forward,right));
    const dx = stride*(forward*Math.sin(angle)+right*Math.cos(angle));
    const dy = stride*(forward*Math.cos(angle)-right*Math.sin(angle));
    if (inside(x+dx,y)) x += dx;
    if (inside(x,y+dy)) y += dy;
    paint();
    if (held.size) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function clear() {
    keys.clear();
    pointers.clear();
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  const controls = { ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right",
    KeyW:"up", KeyS:"down", KeyA:"a", KeyD:"d" };
  function keyboard(e) {
    if (!active || !Object.hasOwn(controls,e.code)) return;
    if (e.type === "keyup") keys.delete(controls[e.code]);
    else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      keys.add(controls[e.code]);
      start();
    }
  }
  dialog.addEventListener("keydown",keyboard);
  dialog.addEventListener("keyup",keyboard);
  window.addEventListener("blur",clear);
  document.addEventListener("visibilitychange",clear);
  for (const button of dialog.querySelectorAll("[data-walk]")) {
    button.onpointerdown = e => {
      button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,button.dataset.walk);
      start();
    };
    button.onlostpointercapture = e => pointers.delete(e.pointerId);
    button.onclick = e => {
      if (e.detail || !active) return;
      pointers.set(-1,button.dataset.walk);
      start();
      setTimeout(() => pointers.delete(-1),180);
    };
  }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = e.clientX;
  };
  canvas.onpointermove = e => {
    if (drag == null) return;
    angle += (drag-e.clientX)*3/canvas.clientWidth;
    drag = e.clientX;
    paint();
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.addEventListener("webglcontextlost",unavailable);
  new ResizeObserver(paint).observe(canvas);
  canvas.hidden = true;
  dialog.prepend(canvas);
  return {
    enter(index,near) {
      angle = index*Math.PI/3;
      x = near ? 2.9*Math.sin(angle) : 0;
      y = near ? 2.9*Math.cos(angle) : 0;
      active = true;
      canvas.hidden = false;
      paint();
    },
    exit() {
      active = false;
      clear();
      canvas.hidden = true;
    }
  };
}
