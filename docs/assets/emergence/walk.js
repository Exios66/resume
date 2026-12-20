import { portraitCard } from "./field-guide.js?v=da1c7b57f3";
import { compile, sunlight, waterLight, frames, shadowPass, reefPass } from "./render-passes.js?v=4ea118e85f";
import { interior, gardenPath, gardenChart, spaces } from "./rooms.js?v=872667a98e";
import { shoal, species, counts, casters } from "./reef.js?v=6acef0c047";

const vertex = `#version 300 es
layout(location=0) in vec4 point;
uniform vec4 eye;
uniform vec2 scale, bay;
out vec3 world;
out vec2 uv;
flat out int material;
void main() {
  uv = vec2(0.);
  material = int(point.w);
  // Material 16 only casts the kelp's shadow; the animated kelp is drawn with the animals.
  if (material == 16) {
    world = vec3(0.);
    gl_Position = vec4(2.,2.,2.,1.);
    return;
  }
  if (length(bay) > .5) {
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
in vec3 world;
in vec2 uv;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
${sunlight}
${waterLight}
uniform int hall;
uniform float clockTime;
uniform vec4 eye;
out vec4 color;
// Four hardware-filtered taps on a rotated grid, offset along the normal to
// keep broad faces free of acne and edges soft at a consistent width.
float lit(vec3 n) {
  vec3 c = lightSpace(world+n*.018)*.5+.5;
  float s = 0.;
  for (int i=0;i<4;i++) {
    vec2 o = vec2(i==0||i==3 ? .6 : -.6, i<2 ? 1.4 : -1.4);
    if (i%2==1) o = o.yx;
    s += texture(shade, vec3(c.xy+o/1536., c.z-.0007));
  }
  return s*.25;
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
  if (material==9) {
    // The reef composite redraws open water every frame from this marker.
    color = vec4(waterSurface(world,clockTime),0.);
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
  if(material==11 && hall==3) {
    // Analytic gradient of the two model wave fields in rooms.js.
    float a=cos(dot(world.xy,vec2(2.,.7)));
    float b=sin(dot(world.xy,vec2(1.,3.)));
    float c=cos(world.x-world.y);
    vec2 slope=vec2(1.08*a-.24*b+.38*c,.378*a-.72*b-.38*c);
    vec2 uv=world.xy*vec2(.63,1.4)+slope*.12;
    vec2 ripple=texture(grains,uv*.73).rg-.5;
    n=normalize(vec3(-slope+.32*ripple,1.));
    vec3 ray=normalize(vec3(eye.xy,1.8)-world);
    float grazing=pow(1.-max(0.,dot(n,ray)),3.);
    float foam=smoothstep(.69,1.04,world.z+.39*ripple.x);
    float sun=pow(max(0.,dot(reflect(-ray,n),normalize(vec3(0.,1.,.34)))),72.);
    base=mix(vec3(.012,.13,.26),vec3(.04,.70,.73),smoothstep(-.9,1.,world.z));
    base+=vec3(.28,.52,.66)*grazing+vec3(.21,.67,.63)*caustic(uv,0.)*.42;
    base=mix(base,vec3(.83,1.,.97),foam)+vec3(1.,.84,.48)*sun;
  } else if(material==11) base+=vec3(.1,.52,.49)*smoothstep(.53,.87,grain.r);
  if(material>=13) base*=.71+.47*grain.g;
  if (hall==6 && world.y>.1 && (material==0 || material==8 || material>=13)) {
    // Coral polyps and the soft ridges of sponges.
    float polyp=noise(world.xy*48.+world.z*31.);
    base*=.74+.46*smoothstep(.3,.72,polyp);
    base+=vec3(.08,.05,.06)*step(.82,polyp);
  }
  vec3 light=normalize(vec3(sunFrame.xy,1.));
  vec3 view=normalize(vec3(eye.xy,1.8)-world);
  float face=max(0.,dot(n,light));
  float shadow=lit(n);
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
  if (hall==7) {
    // Petals transmit rose light even on the shaded underside of a branch.
    if(material==13) rgb=mix(rgb,vec3(1.,.48,.66),.38)+vec3(.16,.08,.06)*grain.r;
    if(material==11) rgb+=vec3(.07,.32,.24)*caustic(world.xy,0.);
    rgb*=vec3(1.06,1.,.91);
  }
  if (hall<0) {
    // The clerestory lights rake the fluting and reflect along the floor.
    float arch=mod(az+.523599,1.047198)-.523599;
    vec2 pier=vec2(abs(sin(arch))*length(world.xy)-2.08,cos(arch)*length(world.xy)-5.85);
    float d=dot(pier,pier);
    rgb+=vec3(1.,.56,.22)*(.18/(.06+d+pow(abs(world.z-3.66),2.))+.075/(.55+d));
  }
  vec3 mist=hall==4?vec3(.58,.28,.22):vec3(.13,.22,.35);
  rgb=mix(rgb,mist,smoothstep(5.,18.,dist)*.45);
  // In the aquarium, alpha tells the composite how much a face looks up.
  color=vec4(floor(min(rgb,vec3(1.))*48.+.5)/48.,hall==6 ? .2+.8*max(n.z,0.) : 1.);
}`;
async function renderer(canvas, tiles, portrait, signal) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  // A start that fails or is abandoned at any step (a missing mesh, a museum closed mid-download)
  // gives its GPU context back at once, so repeated attempts cannot pile up live contexts.
  try {
    const draw = await build(gl, canvas, tiles, portrait, signal);
    signal.throwIfAborted();
    return draw;
  } catch (error) {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    throw error;
  }
}
async function build(gl, canvas, tiles, portrait, signal) {
  const response = await fetch(new URL("rotunda.bin?v=55d413daa3", import.meta.url), { signal });
  if (!response.ok) throw Error("Missing room geometry");
  const bytes = await response.arrayBuffer();
  const offset = 4 + 8*new DataView(bytes).getUint32(0,true);
  if (offset >= bytes.byteLength || (bytes.byteLength-offset)%6) throw Error("Invalid mesh");
  const program = compile(gl,vertex,fragment);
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
  atlas.src = new URL("murals.webp?v=817b200b74",import.meta.url);
  // Closing the museum while the murals load drops the request at once (renderer then releases
  // this half-built context), so a reopened museum never waits behind an abandoned start.
  await new Promise((resolve, reject) => {
    const stop = () => {
      atlas.removeAttribute("src");
      reject(signal.reason);
    };
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    atlas.decode().then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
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
  const swim=shoal(gl,program);
  let picked=-1;
  const wing = gl.createBuffer();
  let loaded = -1, count = 0, chunks;
  const quality = document.querySelector(".rotunda .quality");
  const budget = frameBudget();
  const maxSide = Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const draw = (x,y,angle,room,time,moving,elapsed,swimming) => {
    const cw=canvas.clientWidth, ch=canvas.clientHeight;
    if (!cw || !ch) return;
    const auto=quality.value==="auto";
    const continuous = moving || swimming;
    const densityLimit = Math.min(2,devicePixelRatio);
    const cap = budget.sample(room,cw,ch,densityLimit,auto,continuous,elapsed);
    const density=auto ? densityLimit : 3840/Math.max(cw,ch);
    const factor=Math.min(density,cap/Math.max(cw,ch),Math.sqrt(8294400/(cw*ch)),maxSide/Math.max(cw,ch));
    const [w,h]=bufferSize(cw,ch,factor);
    if (w!==canvas.width || h!==canvas.height) {
      canvas.width=w;
      canvas.height=h;
      budget.resetSamples();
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
        const kelp=[];
        let mesh=interior(room,portrait,kelp);
        if (kelp.length) {
          const shade=swim.plant(kelp), both=new Float32Array(mesh.length+shade.length);
          both.set(mesh);
          both.set(shade,mesh.length);
          mesh=both;
          gl.bindBuffer(gl.ARRAY_BUFFER,wing);
        }
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        count=mesh.length/4;
        chunks=room>=6 ? roomChunks(mesh) : null;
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
    shadows(room,render,room===6 ? frames.tank : frames.gallery);
    // Cull only the camera pass. Trees and reef outside the view still cast shadows.
    function visibleRoom() {
      if (!chunks) return render();
      visibleRanges(chunks,x,y,angle,f/w,(first,n)=>gl.drawArrays(gl.TRIANGLES,first,n));
    }
    draw.view={x,y,angle,sx:f/w,sy:f/h,time};
    const camera=[x,y,Math.sin(angle),Math.cos(angle)], zoom=[f/w,f/h];
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if (room===6) {
      const shade=casters(swim.at(time));
      reef(w,h,[x,y,angle].join(","),visibleRoom,camera,zoom,time,shade);
      swim(time,camera,zoom,picked,shade,auto && budget.light);
      return;
    }
    if (room>=0) return visibleRoom();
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
  draw.choose = i => { picked = i; };
  draw.light = () => budget.light;
  draw.poses = () => swim.poses();
  return draw;
}

// The compass is a local plan. Expand it in place without leaving the walk.
function compass(dialog,bays,poses) {
  const button=document.createElement("button"), chart=document.createElement("canvas");
  button.className="compass";
  button.setAttribute("aria-expanded","false");
  chart.width=chart.height=320;
  chart.setAttribute("aria-hidden","true");
  button.append(chart);
  dialog.append(button);
  let large=false,last,description;
  const bearings=["north","northeast","east","southeast","south","southwest","west","northwest"];
  const g=chart.getContext("2d");
  button.onclick=()=>{
    large=!large;
    button.setAttribute("aria-expanded",String(large));
    if(last) draw(...last);
  };
  function draw(room,x,y,angle,stamp) {
    if(last && last[0]===room && last[1]===x && last[2]===y && last[3]===angle && last[4]===stamp && last[5]===large) return;
    if(!last || room!==last[0] || large!==last[5]) button.setAttribute("aria-label",(large?"Shrink":"Expand")+" map of "+(spaces[room]?.[0]||"the rotunda"));
    last=[room,x,y,angle,stamp,large];
    const garden=room===7, hall=room<0, zoom=garden?15:room===6?10:18;
    const bearing=bearings[(Math.round(angle*4/Math.PI)%8+8)%8];
    const offset=Math.round(Math.abs(x));
    const position=offset ? offset+" m "+(x<0?"west":"east")+" of centre" : "centred";
    const route=garden ? "Three paths cross at the south entrance, middle bridge and north lookout. Palms northeast, cherry trees around the other pools."
      : hall ? "Clockwise from north: "+spaces.slice(0,6).map(s=>s[0]).join(", ")+"."
      : room===6 ? "Animals swim north of the viewing deck. Identify names those in view."
      : "The exhibit is at the north end.";
    const where=position+", "+Math.round(hall?Math.abs(y):y+5.86)+" m "+
      (hall && y<0?"south":"north")+" of "+(hall?"the centre":"the entrance");
    const text=where+", facing "+bearing+". "+route;
    // Update at metre and compass-sector boundaries without a live region.
    if(description!==text) {
      button.setAttribute("aria-description",text);
      description=text;
    }
    const X=v=>160+zoom*v, Y=v=>160-zoom*(v-(garden?1:room===6?4:0));
    function disc(u,v,r,c) {
      g.fillStyle=c;g.beginPath();g.arc(X(u),Y(v),r,0,Math.PI*2);g.fill();
    }
    const gold="#ffdb94",jade="#207067",path="#bbd0ce";
    function label(text,u,v) {
      g.font="bold 15px system-ui";g.textAlign="center";
      g.strokeStyle="#061928";g.lineWidth=5;g.strokeText(text,X(u),Y(v));
      g.fillStyle=gold;g.fillText(text,X(u),Y(v));
    }
    function rect(u,v,w,h,c) {
      g.fillStyle=c;
      g.fillRect(X(u-w/2),Y(v+h/2),w*zoom,h*zoom);
    }
    g.fillStyle="#081526";g.fillRect(0,0,320,320);
    if(garden) {
      rect(0,1,16,16,jade);
      // Paths drawn from the same bounds the walk collides with.
      for(const [u,v,w,h] of gardenChart()) rect(u,v,w,h,path);
      for(const u of [-3.4,3.4]) for(const v of [-1.5,4.5]) {
        disc(u,v,27,"#154458");
        const palm=u>0 && v>0;
        for(let i=0;i<5;i++) disc(u+.58*Math.sin(i*1.257),v+.58*Math.cos(i*1.257),9,palm?"#80ce89":"#ff9fbc");
        disc(u,v,6,gold);
        if(large) label(palm?"Palms":"Sakura",u,v-1.65);
      }
    } else if(room===6) {
      // Plot the actual animals from above at 8 Hz. No extra simulation.
      rect(0,7,26,14,"#10496a");
      rect(0,-3,13,6,path);
      rect(0,0,13,.32,"#80f2ee");
      const positions=poses();
      for(let i=positions.length/8-1;i>=0;i--) {
        const k=i*8, u=positions[k],v=positions[k+1];
        if(i>=10) {disc(u,v,1.3,i<150?"#98d4e6":"#ffd675");continue;}
        if(i>=2 && i<6) continue;
        g.save();g.translate(X(u),Y(v));g.rotate(-positions[k+4]);
        g.fillStyle=i<2?"#c4f2ff":i<8?"#071a32":gold;
        g.beginPath();g.ellipse(0,0,i<2?22:7,i<2?6:i<8?14:5,0,0,Math.PI*2);g.fill();
        g.fillRect(i<2?-26:-10,-2,10,4);g.restore();
      }
      if(large) label("Viewing deck",0,-7.9);
    } else if(hall) {
      disc(0,0,122,"#174359");disc(0,0,99,path);disc(0,0,29,"#158ba1");
      bays.forEach(([u,v],i)=>{disc(u,v,23,"#0b2334");label(large?spaces[i][0]:String(i+1),u,v-.26);});
    } else {
      const w=limits[room][0]*2, end=limits[room][1];
      rect(0,(end-5.86)/2,w,end+5.86,path);
      rect(0,end+1.35,w,2.6,jade);
      if(large) label(spaces[room][0],0,end+1);
    }
    g.save();g.translate(X(x),Y(y));g.rotate(angle);
    g.fillStyle="#abfff838";g.beginPath();g.moveTo(0,0);g.arc(0,0,69,-2.33,-.81);g.fill();
    g.beginPath();g.moveTo(0,-19);g.lineTo(13,14);g.lineTo(0,8);g.lineTo(-13,14);g.closePath();
    g.lineWidth=4;g.strokeStyle="#071624";g.stroke();g.fillStyle="#fff1bd";g.fill();g.restore();
    label("N",0,(garden?1:room===6?4:0)+139/zoom);
  }
  return { draw, reset() { large=false;last=null;button.setAttribute("aria-expanded","false"); } };
}
// The lobby's side walls (inner faces at x = ±6.39) end at the glass line
// y = 0, where the sill tops out at 0.26 m and the lintel starts at 6.34 m.
// From eye height, an animal at (u,w,z) is visible only if the sight line
// crosses that opening; otherwise a wall hides it from taps and Identify.
export function throughGlass(view,u,w,z) {
  if (w <= 0 || view.y >= 0) return false;
  const t = -view.y/(w-view.y);
  const across = view.x+(u-view.x)*t, up = 1.8+(z-1.8)*t;
  return Math.abs(across) < 6.39 && up > .26 && up < 6.34;
}

// The procedural mesh emits nearby leaves, branches and corals together.
// Bound complete triangles in metres once on entry, preserving draw order.
export function roomChunks(mesh) {
  const chunks=[];
  for (let start=0; start<mesh.length; start+=12*128) {
    const end=Math.min(mesh.length,start+12*128);
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
    for (let i=start;i<end;i+=4) {
      l=Math.min(l,mesh[i]); r=Math.max(r,mesh[i]);
      b=Math.min(b,mesh[i+1]); t=Math.max(t,mesh[i+1]);
    }
    chunks.push({start:start/4,end:end/4,x:(l+r)/2000,y:(b+t)/2000,
      radius:Math.hypot(r-l,t-b)/2000+.001});
  }
  return chunks;
}

// Reject only bounds wholly beyond a horizontal clip plane. Adjacent visible
// chunks share one call so a busy view does not issue a draw per plant.
export function visibleRanges(chunks,x,y,angle,scale,submit) {
  const s=Math.sin(angle), c=Math.cos(angle), margin=Math.hypot(1,scale);
  let first=0,end=0;
  for (const chunk of chunks) {
    const dx=chunk.x-x, dy=chunk.y-y;
    if (dx*s+dy*c+chunk.radius*margin < Math.abs(dx*c-dy*s)*scale) {
      if (first<chunk.start) submit(first,chunk.start-first);
      first=chunk.end;
    }
    end=chunk.end;
  }
  if (first<end) submit(first,end-first);
}

// Keep one Auto budget across starts, stops and turns. Reallocating the
// drawing buffer also invalidates the aquarium's cached depth and colour.
export function frameBudget() {
  let lastRoom, width, height, density, automatic, limit;
  const times = [];
  return {
    light: false,
    resetSamples() { times.length = 0; },
    sample(room,w,h,dpr,auto,continuous,dt) {
      if (room!==lastRoom || width!==w || height!==h || density!==dpr || automatic!==auto) {
        lastRoom=room; width=w; height=h; density=dpr; automatic=auto;
        limit=Math.min(1920,Math.max(w,h)*dpr);
        this.light=false;
        this.resetSamples();
      }
      if (!auto || !continuous) {
        this.resetSamples();
        return 3840;
      }
      if (dt>0) times.push(dt);
      // React quickly to sustained stalls. Ignore isolated hitches, including
      // the first frame after a shader compile or a resolution change.
      if (times.length===12 || (times.length===4 && Math.min(...times)>.05)) {
        times.sort((a,b)=>a-b);
        const median=times[times.length>>1];
        if (median>.021) {
          if (room===6 && (limit<=480 || median>.05)) this.light=true;
          const ratio=Math.max(.5,Math.min(.84,Math.sqrt(.018/median)));
          limit=Math.max(Math.min(limit,352),Math.round(limit*ratio));
        }
        this.resetSamples();
      }
      return limit;
    }
  };
}

// Drawing-buffer size for a CSS size and scale factor, never above the UHD
// pixel budget: rounding both sides up can exceed it, so round down then.
export function bufferSize(cw,ch,factor) {
  let w=Math.max(1,Math.round(cw*factor)), h=Math.max(1,Math.round(ch*factor));
  if (w*h>8294400) {
    w=Math.max(1,Math.floor(cw*factor));
    h=Math.max(1,Math.floor(ch*factor));
  }
  return [w,h];
}
const limits=[[3.34,1],[4,1],[2.76,.99],[1.46,4.12],[3,.95],[2.13,4],[6.05,-.86]];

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
  // Track each physical source independently (W and Up can overlap).
  // Count simulated time so a tap between animation frames still takes a step.
  const inputs = new Map();
  function press(id,action) {
    if (!active || inputs.get(id)?.down) return;
    inputs.set(id,{action,down:true,remaining:.1});
    start();
  }
  function release(id) {
    const input=inputs.get(id);
    if (!input) return;
    input.down=false;
    if (input.remaining<=0) inputs.delete(id);
  }
  // The species guide. Tap an animal, or step through the species with Identify;
  // the chosen animal keeps a warm rim light as it swims.
  const locator=compass(dialog,bays,draw.poses), card=portraitCard(dialog);
  let selected=-1;
  const identify = dialog.querySelector(".species");
  const reach = [2.6,.55,1.7,.9,.55,.55];
  let guide = -1, idle;
  const groupOf = i => { let k = 0; while (i >= counts[k]) i -= counts[k++]; return k; };
  function project(i, poses, rect) {
    const v = draw.view, o = i*8;
    const dx = poses[o]-v.x, dy = poses[o+1]-v.y;
    const z = dx*Math.sin(v.angle)+dy*Math.cos(v.angle);
    if (z < .6) return null;
    const nx = (dx*Math.cos(v.angle)-dy*Math.sin(v.angle))*v.sx/z;
    const ny = (poses[o+2]-1.8)*v.sy/z+.07;
    if (Math.abs(nx) > 1 || Math.abs(ny) > 1 || !throughGlass(v,poses[o],poses[o+1],poses[o+2])) return null;
    return { z, x:rect.left+(nx+1)/2*rect.width, y:rect.top+(1-ny)/2*rect.height,
      r:Math.max(16,reach[groupOf(i)]*poses[o+3]*v.sx/z*rect.width/2) };
  }
  function choose(i) {
    selected=i;
    draw.choose(i);
    if (i < 0) return;
    const [name, latin, , note] = species[guide = groupOf(i)];
    dialog.querySelector(".collection").textContent = "Species guide";
    dialog.querySelector("strong").textContent = name;
    dialog.querySelector(".caption").textContent = latin + " · " + note;
    if (paused) paint();
  }
  function pick(e) {
    const poses = draw.poses(), rect = canvas.getBoundingClientRect();
    // Of the animals under the finger, the nearest one is the one you see.
    let best = -1, depth = Infinity;
    for (let i=0;i<poses.length/8;i++) {
      const at = project(i,poses,rect);
      if (at && at.z < depth && Math.hypot(at.x-e.clientX, at.y-e.clientY) < at.r) { depth = at.z; best = i; }
    }
    if (best >= 0) choose(best);
  }
  identify.onclick = () => {
    const poses = draw.poses(), rect = canvas.getBoundingClientRect();
    for (let step=1;step<=species.length;step++) {
      const k = (guide+step)%species.length, first = counts.slice(0,k).reduce((a,b)=>a+b,0);
      let best = -1, near = Infinity;
      for (let i=first;i<first+counts[k];i++) {
        const at = project(i,poses,rect);
        const d = at && Math.hypot(at.x-rect.left-rect.width/2, at.y-rect.top-rect.height/2);
        if (at && d < near) { near = d; best = i; }
      }
      if (best >= 0) return choose(best);
    }
    // Nothing swims in front of the camera, for example when facing the lobby.
    guide = selected = -1;
    draw.choose(-1);
    dialog.querySelector(".collection").textContent = "Species guide";
    dialog.querySelector("strong").textContent = "No animals in view";
    dialog.querySelector(".caption").textContent = "Turn toward the glass, then press Identify again.";
    if (paused) paint();
  };
  // Standing still in the aquarium or the garden fades the controls; any input brings them back.
  function wake() {
    dialog.classList.remove("observing");
    clearTimeout(idle);
    if (active && room >= 6) idle = setTimeout(() => {
      if (!inputs.size && !drag) dialog.classList.add("observing");
    }, 5000);
  }
  for (const type of ["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"]) dialog.addEventListener(type, wake, {passive:true});
  function paint(dt=0) {
    if (!active) return;
    try {
      draw(x,y,angle,room,time,inputs.size || drag,dt,room===6 && !paused);
    } catch (error) {
      // A resize or quality change can fail after a good entry, for example an
      // incomplete UHD target. Retire this view and return to the guide; the next room starts fresh.
      console.warn("Unable to draw the 3D galleries",error);
      canvas.remove();
      unavailable("draw");
      return;
    }
    locator.draw(room,x,y,angle,room===6?Math.floor(time*8):0);
    card(guide,selected<0?0:draw.poses()[selected*8+5]);
    if (room >= 0) return;
    let target = -1;
    bays.forEach(([bx,by],i) => {
      const d = Math.hypot(bx-x,by-y);
      if (d < 3.2 && ((bx-x)*Math.sin(angle)+(by-y)*Math.cos(angle))/d > .92) target = i;
    });
    update(target);
  }
  function inside(a,b) {
    if (room === 7) return gardenPath(a,b);
    if (room >= 0) {
      const [width,end]=limits[room];
      return Math.abs(a)<width && b> -5.86 && b<end;
    }
    return Math.hypot(a,b) <= 5.65 && bays.every(([bx,by]) => Math.hypot(a-bx,b-by) >= 1.82);
  }
  function tick(now) {
    frame = 0;
    if (!active || !dialog.open || document.hidden) return;
    const dt = Math.max(0,Math.min(.15,(now-last)/1000));
    last = now;
    const held = new Map();
    for (const [id,input] of inputs) {
      // A delayed frame must not stretch a released tap into a long stride.
      const duration=input.down ? dt : Math.min(dt,input.remaining);
      held.set(input.action,Math.max(duration,held.get(input.action) || 0));
      input.remaining-=dt;
      if (!input.down && input.remaining<=0) inputs.delete(id);
    }
    const axis = (a,b) => (held.get(a)||0)-(held.get(b)||0);
    const forward = axis("up","down"), right = axis("d","a");
    angle += axis("right","left")*1.85;
    const steps = Math.max(1,Math.ceil(dt/.04));
    const stride = 2.7/steps * Math.min(1,dt/(Math.hypot(forward,right)||1));
    const dx = stride*(forward*Math.sin(angle)+right*Math.cos(angle));
    const dy = stride*(forward*Math.cos(angle)-right*Math.sin(angle));
    for (let i=0; i<steps; i++) {
      if (inside(x+dx,y)) x += dx;
      if (inside(x,y+dy)) y += dy;
    }
    const swimming = room===6 && !paused;
    if (swimming) time+=dt;
    paint(dt);
    if (active && (held.size || swimming)) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function clear() {
    inputs.clear();
    drag = null;
    cancelAnimationFrame(frame);
    frame = 0;
    // A blur or hidden tab drops held input without a release, so restart the idle fade here.
    wake();
  }
  const controls = { ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right",
    KeyW:"up", KeyS:"down", KeyA:"a", KeyD:"d" };
  function keyboard(e) {
    if (!Object.hasOwn(controls,e.code)) return;
    // A release always counts, even after focus moved to Render quality.
    if (e.type === "keyup") return release(e.code);
    if (e.target.tagName==="SELECT" || !active) return;
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      press(e.code,controls[e.code]);
    }
  }
  dialog.addEventListener("keydown",keyboard);
  dialog.addEventListener("keyup",keyboard);
  window.addEventListener("blur",clear);
  // Returning to the page redraws once, so Auto restores its stationary size
  // even when the visitor does not move again.
  function regain() {
    syncMotion();
    if (active && !frame) paint();
  }
  document.addEventListener("visibilitychange",() => {
    clear();
    if (!document.hidden) regain();
  });
  window.addEventListener("focus",regain);
  for (const button of dialog.querySelectorAll("[data-walk]")) {
    button.onpointerdown = e => {
      if (e.button!==0 || !active) return;
      button.setPointerCapture(e.pointerId);
      press(e.pointerId,button.dataset.walk);
    };
    button.onpointerup = e => release(e.pointerId);
    button.onpointercancel = e => inputs.delete(e.pointerId);
    button.onlostpointercapture = e => {
      if (inputs.get(e.pointerId)?.down) inputs.delete(e.pointerId);
    };
    button.onclick = e => {
      if (e.detail || !active) return;
      press(button,button.dataset.walk);
      release(button);
    };
  }
  const tolerance = e => e.pointerType === "touch" ? 10 : 6;
  canvas.onpointerdown = e => {
    if (drag || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, x:e.clientX, from:[e.clientX,e.clientY], turned:false };
  };
  canvas.onpointerup = e => {
    // Only sideways movement turns the view, so a tap tolerates more vertical
    // drift, and a finger more than a mouse.
    const across = Math.abs(e.clientX-drag?.from[0]), down = Math.abs(e.clientY-drag?.from[1]);
    if (room === 6 && drag?.id === e.pointerId && !drag.turned && across < tolerance(e) && down < 24) pick(e);
  };
  canvas.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    // A drag out and back ends where it began, but it turned the view: not a tap.
    if (Math.abs(e.clientX-drag.from[0]) >= tolerance(e)) drag.turned = true;
    angle += (drag.x-e.clientX)*3/canvas.clientWidth;
    drag.x = e.clientX;
    start();
  };
  canvas.onlostpointercapture = e => { if (drag?.id === e.pointerId) { drag = null; start(); } };
  // Phones drop the GPU context when the tab is backgrounded or memory runs short. Retire this view;
  // the museum builds a fresh one the next time a room is chosen.
  canvas.addEventListener("webglcontextlost",() => {
    canvas.remove();
    unavailable("lost");
  });
  dialog.querySelector(".quality").addEventListener("change",()=>paint());
  new ResizeObserver(()=>paint()).observe(canvas);
  canvas.hidden = true;
  dialog.prepend(canvas);
  return {
    enter(index,near,destination) {
      clear();
      locator.reset();
      room = destination;
      pause.hidden = identify.hidden = room !== 6;
      guide = selected = -1;
      draw.choose(-1);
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
      wake();
    },
    exit() {
      card(-1,0);
      pause.hidden = identify.hidden = true;
      clearTimeout(idle);
      dialog.classList.remove("observing");
      active = false;
      clear();
      canvas.hidden = true;
    }
  };
}
