import { interior } from "./rooms.js";
import { shoal } from "./reef.js";

const vertex = `#version 300 es
layout(location=0) in vec4 point;
uniform vec4 eye, pose;
uniform vec2 scale, bay, phase;
out vec3 world, local;
out vec2 uv;
flat out int material;
void main() {
  local = point.xyz;
  uv = vec2(0.);
  material = int(point.w);
  if (pose.w > 0.) {
    vec3 p = local;
    if (material == 17) p.z += .27*sin(phase.y+abs(p.y))*abs(p.y);
    else p.y += .088*pow(max(0.,.6-p.x),1.65)*sin(phase.y+p.x*1.6);
    float c=cos(phase.x), s=sin(phase.x);
    world = pose.xyz + pose.w*vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
  } else if (length(bay) > .5) {
    uv = vec2(gl_VertexID % 2, gl_VertexID / 2);
    world = vec3(bay*5.4 + vec2(bay.y,-bay.x)*(uv.x-.5)*1.87, 3.22-uv.y*1.87);
    material = 7;
  } else {
    world = point.xyz * .001;
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-1.8);
  gl_Position = vec4(view*scale + vec2(0.,.07*z), z*1.002-.1, z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world, local;
in vec2 uv;
flat in int material;
uniform sampler2D medal, paintings;
uniform int hall;
uniform float clockTime;
uniform vec4 eye;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
float noise(vec2 p) {
  vec2 f = fract(p), i = floor(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main() {
  vec3 n = normalize(cross(dFdx(world),dFdy(world)));
  float dist = length(world.xy-eye.xy);
  if (material == 7) {
    color = texture(medal,uv);
    if (color.a < .5) discard;
    return;
  }
  float az = atan(world.x,world.y);
  if (material == 6) {
    float k = mod(floor(az/1.047198+.5),6.);
    float t = k*1.047198;
    vec2 p=vec2(dot(world.xy,vec2(cos(t),-sin(t)))/7.4+.5,1.-(world.z-.2)/7.4);
    if(hall>=0) {
      k = hall==7 ? 5. : float(hall);
      p = vec2(fract(az*.63662+.5),.68-atan(world.z-1.8,length(world.xy))*.69);
    }
    if (hall==0 || hall==2 || hall==5) {
      // Night sky inside the observatory, synaptic haze or a phosphor lattice.
      vec2 q=floor(p*520.);
      float haze=noise(p*5.+noise(p*12.));
      vec3 deep = hall==0 ? vec3(.07,.11,.28) : hall==2 ? vec3(.26,.05,.25) : vec3(.02,.17,.17);
      vec3 rgb = vec3(.017,.028,.07)+deep*haze;
      if (hall==5) {
        vec2 grid=fract(p*42.);
        if (min(grid.x,grid.y)<.036) rgb+=vec3(.05,.19,.16);
        if (hash(floor(p*42.))>.94) rgb+=vec3(.03,.28,.27);
      } else {
        if(hash(q)>.994) rgb+=vec3(.76,.81,.96);
        if(hall==0) {
          float band=p.y-.55-.23*sin(p.x*6.283);
          rgb+=vec3(.26,.29,.43)*exp(-48.*band*band)*noise(p*48.);
        } else rgb+=vec3(.42,.06,.22)*pow(.5+.5*sin(29.*haze),13.);
      }
      color=vec4(rgb,1.);
      return;
    }
    p=clamp(p,.002,.998);
    color=texture(paintings,(p+vec2(mod(k,3.),floor(k/3.)))/vec2(3,2));
    return;
  }
  if (material==9 || material>=16) {
    vec3 water = mix(vec3(.013,.095,.22),vec3(.015,.65,.78),smoothstep(-1.4,7.,world.z));
    float u = (world.x+.29*world.z)/(1.+.035*world.z);
    float shaft = pow(noise(vec2(u*1.45,clockTime*.12)),2.);
    shaft += .6*noise(vec2(u*4.7,clockTime*.08));
    water += (.015+.24*shaft)*smoothstep(-.8,6.,world.z)*vec3(.34,.94,1.);
    if (material==9) {
      if (world.z>6.99) {
        float caustic=noise(world.xy*vec2(1.3,2.6)+clockTime*.32);
        water+=vec3(.12,.34,.27)*smoothstep(.36,.84,caustic);
      }
      vec2 dust = world.xz*13.+vec2(0.,-clockTime*.5);
      if(hash(floor(dust))>.987 && length(fract(dust)-.5)<.15) water+=.26;
      color = vec4(water,1.);
      return;
    }
    vec3 skin=vec3(.07,.21,.31);
    if(material==16) {
      vec2 p=vec2(local.x*5.7,atan(local.z,abs(local.y))*3.25);
      float mark=length(fract(p+vec2(.17*sin(p.y),.12*cos(p.x)))-.5);
      if (mark<.195 || fract(p.x*.48)<.041) skin = vec3(.66,.88,.85);
      if (local.z<-.16 && abs(local.y)<.56) skin=vec3(.67,.82,.81);
    }
    if(material==18) skin=vec3(.002,.012,.036);
    if(material==19) skin=vec3(.12,.44,.57);
    if(material==20) skin=vec3(.8,.93,1.);
    skin *= .91+.32*n.z+.19*shaft;
    color=vec4(mix(skin,water,clamp(.028*dist,.12,.56)),1.);
    return;
  }
  vec3 palette[15] = vec3[15](vec3(.92,.56,.21),vec3(.87,.74,.62),
    vec3(.085,.113,.176),vec3(.047,.27,.27),vec3(.57,.97,1.),vec3(1.,.8,.43),
    vec3(0),vec3(0),vec3(1.,.32,.61),vec3(0),vec3(.39,.49,.65),
    vec3(.06,.32,.45),vec3(.38,.19,.12),vec3(1.,.52,.61),vec3(.18,.5,.27));
  vec2 p = world.xy + world.z*vec2(.61,1.23);
  float grit = hash(floor(p*87.));
  float veins = noise(2.5*p + 2.*noise(p*3.6) + .24*noise(p*12.));
  vec3 base=palette[material];
  if (material<=3) {
    base *= .76+.34*veins+.12*grit;
    base += .086*(1.-smoothstep(.0,.034,abs(veins-.49)));
  }
  if (material==12) base *= .62+.49*noise(vec2(p.x*32.,p.y*.85));
  if (material==11) base += vec3(.04,.4,.42)*pow(veins,4.);
  if (material==14 || material==13) base *= .68+.45*noise(p*19.);
  float light = .35 + .35*max(0.,n.z);
  vec3 spec = vec3(0.);
  vec3 view = normalize(vec3(eye.xy,1.8)-world);
  for(int i=0; i<6; i++) {
    float angle = float(i)*1.047198;
    vec3 lamp = vec3(sin(angle)*4.,cos(angle)*4.,3.6);
    vec3 d = lamp-world;
    light += 2.45*max(0.,dot(n,normalize(d)))/(2.+dot(d,d));
    spec += vec3(1.,.72,.38)*pow(max(dot(normalize(normalize(d)+view),n),0.),28.)*.39;
  }
  vec3 rgb=base*light+spec+vec3(.02,.023,.06);
  if(material==0) rgb+=.19*base;
  if(material==4 || material==5 || material==8) rgb=base;
  if (hall==6) {
    float rays=.61+.64*noise(world.xy*1.5+clockTime*.19);
    rgb=mix(rgb*vec3(.7,.91,1.)*rays,vec3(.01,.21,.33),smoothstep(2.,18.,dist));
    if(material==13 || material==8 || material==14) rgb=mix(rgb,base,.37);
  }
  if (hall==7) {
    float leaves=noise(world.xy*1.25+noise(world.xy*5.));
    rgb *= vec3(.91,1.,.9)*(.59+.72*leaves);
    if(material==13 || material==14) rgb += base*.2;
  }
  if(hall>=0 && material==1) rgb=min(rgb,vec3(.98,.92,.81));
  color=vec4(floor(rgb*32.)/32.,1.);
}`;
async function renderer(canvas, tiles, portrait, signal) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  const response = await fetch(new URL("rotunda.bin", import.meta.url), { signal });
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
  const gallery = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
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
  const atlas = new Image();
  atlas.src = new URL("murals.webp",import.meta.url);
  await atlas.decode();
  signal.throwIfAborted();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.uniform1i(gl.getUniformLocation(program,"paintings"),1);
  gl.activeTexture(gl.TEXTURE0);
  const hall = gl.getUniformLocation(program,"hall");
  const clock = gl.getUniformLocation(program,"clockTime");
  const swim = shoal(gl,program);
  const wing = gl.createBuffer();
  let loaded = -1, count = 0;
  return (x,y,angle,room,time,moving) => {
    // Keep the idle artwork sharp and limit fill cost during sustained input.
    const ratio = Math.max(1.35,canvas.clientWidth/(moving?420:760),canvas.clientHeight/(moving?300:520));
    const w = Math.round(canvas.clientWidth/ratio), h = Math.round(canvas.clientHeight/ratio);
    if (!w || !h) return;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const f = room<0 ? Math.min(w*1.65,h*1.22) : Math.min(w*(room===6?1.64:1.24),h*1.16);
    gl.uniform2f(scale,f/w,f/h);
    gl.uniform4f(eye,x,y,Math.sin(angle),Math.cos(angle));
    gl.uniform2f(bay,0,0);
    gl.uniform1i(hall,room);
    gl.uniform1f(clock,time);
    if (room >= 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER,wing);
      if (room !== loaded) {
        const mesh = interior(room,portrait);
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        count = mesh.length/4;
        loaded = room;
      }
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,count);
      if (room === 6) swim(time);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
    gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
    gl.drawElements(gl.TRIANGLES,(bytes.byteLength-offset)/2,gl.UNSIGNED_SHORT,0);
    medals.forEach((texture,i) => {
      gl.uniform2f(bay,Math.sin(i*Math.PI/3),Math.cos(i*Math.PI/3));
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    });
  };
}

export async function createWalk(dialog, tiles, update, unavailable, portrait, signal) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label","Walk through the rotunda. Drag to look around.");
  canvas.className = "walk-view";
  const draw = await renderer(canvas,tiles,portrait,signal);
  signal.throwIfAborted();
  const bays = tiles.map((_,i) => [5.4*Math.sin(i*Math.PI/3),5.4*Math.cos(i*Math.PI/3)]);
  let x, y, angle, frame, last, drag, active = false, room = -1, time = 0;
  const calm = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  const pause = dialog.querySelector(".pause-reef");
  let paused = calm.matches;
  function syncMotion() {
    pause.textContent = paused ? "Play" : "Pause";
    pause.setAttribute("aria-label",paused ? "Play aquarium" : "Pause aquarium");
    if (active && room===6 && !paused) start();
  }
  pause.onclick = () => { paused = !paused; syncMotion(); };
  calm.onchange = () => { paused = calm.matches; syncMotion(); };
  const keys = new Set(), pointers = new Map();
  function paint() {
    if (!active) return;
    draw(x,y,angle,room,time,keys.size || pointers.size);
    if (room >= 0) return;
    let target = -1;
    bays.forEach(([bx,by],i) => {
      const d = Math.hypot(bx-x,by-y);
      if (d < 3.2 && ((bx-x)*Math.sin(angle)+(by-y)*Math.cos(angle))/d > .92) target = i;
    });
    update(target);
  }
  function inside(a,b) {
    if (room >= 0) {
      const bounds = [3.34,4,2.76,1.46,3,2.13,6.05,1.68];
      return Math.abs(a) < bounds[room] && b > -5.86 &&
        b < [1,1,.99,4.12,.95,4,-.86,5.86][room];
    }
    return Math.hypot(a,b) <= 5.65 && bays.every(([bx,by]) => Math.hypot(a-bx,b-by) >= 1.82);
  }
  function tick(now) {
    frame = 0;
    if (!active || !dialog.open || document.hidden) return;
    const dt = Math.max(0,Math.min(.15,(now-last)/1000));
    last = now;
    const held = new Set([...keys,...pointers.values()]);
    const axis = (a,b) => Number(held.has(a))-Number(held.has(b));
    const forward = axis("up","down"), right = axis("d","a");
    angle += axis("right","left")*dt*1.85;
    const steps = Math.max(1,Math.ceil(dt/.04));
    const stride = 2.7*dt/(steps*Math.max(1,Math.hypot(forward,right)));
    const dx = stride*(forward*Math.sin(angle)+right*Math.cos(angle));
    const dy = stride*(forward*Math.cos(angle)-right*Math.sin(angle));
    for (let i=0; i<steps; i++) {
      if (inside(x+dx,y)) x += dx;
      if (inside(x,y+dy)) y += dy;
    }
    const swimming = room===6 && !paused;
    if (swimming) time+=dt;
    paint();
    if (held.size || swimming) frame = requestAnimationFrame(tick);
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
  document.addEventListener("visibilitychange",() => {
    clear();
    if (!document.hidden) syncMotion();
  });
  window.addEventListener("focus",syncMotion);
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
    if (drag || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, x:e.clientX };
  };
  canvas.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    angle += (drag.x-e.clientX)*3/canvas.clientWidth;
    drag.x = e.clientX;
    paint();
  };
  canvas.onlostpointercapture = e => { if (drag?.id === e.pointerId) drag = null; };
  canvas.addEventListener("webglcontextlost",unavailable);
  new ResizeObserver(paint).observe(canvas);
  canvas.hidden = true;
  dialog.prepend(canvas);
  return {
    enter(index,near,destination) {
      clear();
      room = destination;
      pause.hidden = room !== 6;
      canvas.setAttribute("aria-label",room<0 ? "Rotunda" : dialog.querySelector("strong").textContent);
      angle = index*Math.PI/3;
      x = near ? 2.9*Math.sin(angle) : 0;
      y = near ? 2.9*Math.cos(angle) : 0;
      if (room >= 0) {
        x = angle = 0;
        y = -4.4;
      }
      active = true;
      syncMotion();
      canvas.hidden = false;
      paint();
    },
    exit() {
      pause.hidden = true;
      active = false;
      clear();
      canvas.hidden = true;
    }
  };
}
