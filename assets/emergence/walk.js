import { compile, sunlight, shadowPass, reefPass } from "./render-passes.js";
import { interior } from "./rooms.js";
import { shoal } from "./reef.js";

const vertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec2 phase;
uniform vec4 eye;
uniform vec2 scale, bay;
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
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
${sunlight}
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
  // Sample a stable world-space grain. Sharp brass catches the warm key light
  // while closely spaced voxel faces fall into cool, colored shadow.
  vec3 palette[16] = vec3[16](vec3(.95,.58,.21),vec3(.88,.78,.68),
    vec3(.12,.16,.255),vec3(.07,.38,.37),vec3(.56,1.,1.),vec3(1.,.86,.50),
    vec3(0),vec3(0),vec3(1.,.35,.65),vec3(0),vec3(.42,.57,.72),
    vec3(.04,.40,.53),vec3(.47,.25,.145),vec3(1.,.55,.66),vec3(.21,.58,.29),vec3(.42,.73,.43));
  vec2 p=world.xy+world.z*vec2(.63,1.17);
  vec2 texel=floor(p*88.)/88.;
  vec3 grain=texture(grains,texel*.21).rgb;
  vec3 base=palette[material];
  if(material<=3) {
    float vein=abs(grain.r+.19*grain.g-.61);
    base*=.82+.32*grain.b;
    base+=vec3(.12,.096,.08)*(1.-smoothstep(.002,.035,vein));
  }
  if(material==12) base*=.56+.64*noise(p*vec2(26.,1.3));
  if(material==11) base+=vec3(.1,.52,.49)*smoothstep(.53,.87,grain.r);
  if(material>=13) base*=.71+.47*grain.g;
  vec3 light=normalize(vec3(-.58,.37,1.));
  vec3 view=normalize(vec3(eye.xy,1.8)-world);
  float face=max(0.,dot(n,light));
  vec3 coord=lightSpace(world)*.5+.5;
  float shadow=texture(shade,vec3(coord.xy,coord.z-.0014));
  float sky=.5+.5*n.z;
  vec3 ambient=mix(vec3(.29,.21,.24),vec3(.56,.67,.86),sky);
  float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
  float spec=max(0.,dot(n,normalize(view+light)));
  vec3 key=vec3(1.,.81,.54);
  if(hall==2) key=vec3(1.,.47,.68);
  if(hall==3 || hall==6) key=vec3(.42,.92,1.);
  if(hall==4) key=vec3(1.,.59,.31);
  vec3 rgb=base*(ambient+key*(.18+.83*shadow)*face);
  rgb+=key*shadow*pow(spec,material==0?48.:19.)*(material==0?.82:.19);
  rgb+=fresnel*mix(vec3(.075,.16,.22),key,.33)*.31;
  if(material==0) rgb+=vec3(.23,.115,.026);
  if(material==4 || material==5 || material==8) rgb=base;
  if (hall==6) rgb=mix(rgb*vec3(.65,.92,1.),vec3(.01,.21,.33),smoothstep(2.,18.,dist));
  if (hall==7) rgb*=vec3(1.06,1.,.91);
  if (hall<0) {
    // The clerestory lights rake the fluting and reflect along the floor.
    float arch=mod(az+.523599,1.047198)-.523599;
    vec2 pier=vec2(abs(sin(arch))*length(world.xy)-2.08,cos(arch)*length(world.xy)-5.85);
    float d=dot(pier,pier);
    rgb+=vec3(1.,.56,.22)*(.18/(.06+d+pow(abs(world.z-3.66),2.))+.075/(.55+d));
  }
  vec3 mist=hall==4?vec3(.58,.28,.22):vec3(.13,.22,.35);
  rgb=mix(rgb,mist,smoothstep(5.,18.,dist)*.45);
  color=vec4(floor(min(rgb,vec3(1.))*48.+.5)/48.,1.);
}`;
async function renderer(canvas, tiles, portrait, signal) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  const response = await fetch(new URL("rotunda.bin", import.meta.url), { signal });
  if (!response.ok) throw Error("Missing room geometry");
  const bytes = await response.arrayBuffer();
  const offset = 4 + 8*new DataView(bytes).getUint32(0,true);
  if (offset >= bytes.byteLength || (bytes.byteLength-offset)%6) throw Error("Invalid mesh");
  const program = compile(gl,vertex,fragment);
  gl.vertexAttrib4f(1,0,0,0,0);
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.045,.06,.13,1);
  const gallery = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
  const vertices=new Int16Array(bytes,4,(offset-4)/2);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
  gl.enableVertexAttribArray(0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  const indices=new Uint16Array(bytes,offset);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  // Blender exports adjacent prisms together. Bound each run once, then
  // coalesce visible runs without rebuilding the index buffer on turns.
  const runs=[];
  for (let start=0;start<indices.length;start+=384) {
    let left=Infinity, right=-Infinity, near=Infinity, far=-Infinity;
    const end=Math.min(start+384,indices.length);
    for (let i=start;i<end;i++) {
      const j=4*indices[i], x=vertices[j]*.001, y=vertices[j+1]*.001;
      left=Math.min(left,x); right=Math.max(right,x);
      near=Math.min(near,y); far=Math.max(far,y);
    }
    runs.push({start,end,x:(left+right)/2,y:(near+far)/2,r:Math.hypot(right-left,far-near)/2});
  }
  function drawHall(x,y,angle,scaleX) {
    const s=Math.sin(angle), c=Math.cos(angle), margin=Math.hypot(1,scaleX);
    let start=0;
    gl.enable(gl.CULL_FACE);
    for (const run of runs) {
      const dx=run.x-x, dy=run.y-y;
      if (dx*s+dy*c+run.r*margin >= Math.abs(dx*c-dy*s)*scaleX) continue;
      if (run.start>start) gl.drawElements(gl.TRIANGLES,run.start-start,gl.UNSIGNED_SHORT,2*start);
      start=run.end;
    }
    if (start<indices.length) gl.drawElements(gl.TRIANGLES,indices.length-start,gl.UNSIGNED_SHORT,2*start);
    gl.disable(gl.CULL_FACE);
  }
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
  // A mipmapped tile replaces repeated multi-octave noise at every fragment.
  const pattern = new Uint8Array(256*256*4);
  let seed = 1741;
  for (let v=0; v<256; v++) for (let u=0; u<256; u++) {
    const i=4*(v*256+u), a=u*Math.PI/128, b=v*Math.PI/128;
    const wave=Math.sin(4*a+3*b+1.4*Math.sin(3*b-a)+.57*Math.sin(9*a+7*b));
    pattern[i]=128+80*wave+25*Math.cos(11*b+4*a);
    pattern[i+1]=128+76*Math.cos(12*a-9*b+3*wave)+44*Math.sin(9*b);
    seed=seed*16807%2147483647;
    pattern[i+2]=seed%256;
    pattern[i+3]=255;
  }
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pattern);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program,"grains"),5);
  gl.activeTexture(gl.TEXTURE0);
  const shadows=shadowPass(gl,program);
  const reef=reefPass(gl,program);
  const swim=shoal(gl);
  const wing = gl.createBuffer();
  let loaded = -1, count = 0;
  const quality = document.querySelector(".rotunda .quality");
  let pixels=420, timing=0, samples=0, lastRoom, ceiling=1920;
  const maxSide = Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  return (x,y,angle,room,time,moving,elapsed) => {
    const cw=canvas.clientWidth, ch=canvas.clientHeight;
    if (!cw || !ch) return;
    // Adapt only while moving. A stationary camera can use the screen's full
    // pixel density. A fixed UHD choice never drops resolution during a turn.
    const auto=quality.value==="auto";
    if (lastRoom!==room) {
      lastRoom=room;
      pixels=420;
      ceiling=1920;
      timing=samples=0;
    }
    if (auto && moving && elapsed>0) {
      timing+=elapsed;
      if (++samples===12) {
        const average=timing/samples;
        if (average>.021) {
          pixels=Math.max(352,Math.round(pixels*.84));
          ceiling=pixels;
        }
        if (average<.0176) pixels=Math.min(ceiling,Math.round(pixels*1.16));
        timing=samples=0;
      }
    } else timing=samples=0;
    const cap=auto ? (moving ? pixels : 3840) : 3840;
    const density=auto ? Math.min(2,devicePixelRatio) : 3840/Math.max(cw,ch);
    const factor=Math.min(density,cap/Math.max(cw,ch),Math.sqrt(8294400/(cw*ch)),maxSide/Math.max(cw,ch));
    const w=Math.max(1,Math.round(cw*factor)), h=Math.max(1,Math.round(ch*factor));
    if (w!==canvas.width || h!==canvas.height) {
      canvas.width=w;
      canvas.height=h;
    }
    const f=room<0 ? Math.min(w*1.65,h*1.22) : Math.min(w*(room===6?1.64:1.24),h*1.16);
    gl.uniform2f(scale,f/w,f/h);
    gl.uniform4f(eye,x,y,Math.sin(angle),Math.cos(angle));
    gl.uniform2f(bay,0,0);
    gl.uniform1i(hall,room);
    gl.uniform1f(clock,time);
    if (room>=0) {
      gl.bindBuffer(gl.ARRAY_BUFFER,wing);
      if (room!==loaded) {
        const mesh=interior(room,portrait);
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        count=mesh.length/4;
        loaded=room;
      }
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER,gallery);
      gl.vertexAttribPointer(0,4,gl.SHORT,false,0,0);
    }
    function render() {
      if (room>=0) gl.drawArrays(gl.TRIANGLES,0,count);
      else gl.drawElements(gl.TRIANGLES,(bytes.byteLength-offset)/2,gl.UNSIGNED_SHORT,0);
    }
    shadows(room,render);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if (room===6) {
      reef(w,h,[x,y,angle].join(","),render);
      swim(time);
      return;
    }
    if (room>=0) return render();
    drawHall(x,y,angle,f/w);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    medals.forEach((texture,i) => {
      gl.uniform2f(bay,Math.sin(i*Math.PI/3),Math.cos(i*Math.PI/3));
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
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
  function paint(dt=0) {
    if (!active) return;
    draw(x,y,angle,room,time,keys.size || pointers.size || drag,dt);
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
    paint(dt);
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
    if (e.target.tagName==="SELECT" || !active || !Object.hasOwn(controls,e.code)) return;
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
    start();
  };
  canvas.onlostpointercapture = e => { if (drag?.id === e.pointerId) { drag = null; start(); } };
  canvas.addEventListener("webglcontextlost",unavailable);
  dialog.querySelector(".quality").addEventListener("change",()=>paint());
  new ResizeObserver(()=>paint()).observe(canvas);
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
