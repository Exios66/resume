#!/usr/bin/env node
// Works out the light on the museum's entrance (assets/emergence/portico.js) and writes it to assets/emergence/firmament/entrance.png.
//
//   node scripts/build/make-entrance.mjs [output file] [workers, at most and unless told otherwise 4]
//
// Every corner of the building gets the light of each lamp that it can see, then what the stone round it throws back, and how much
// of the open sky it has over it. The picture is 512 wide and holds the corners in order, in three parts that each start on a row of
// their own: their light (red, green and blue, as the square root of a third of it), where most of it comes from (east, north and up,
// each from -1 to 1 in six steps, which neighbours smooth over), and their share of the sky, three corners to a pixel.
// After the building's corners come the leaves of the court (grove.js), one place for each card. Crowns let some light by, the less the
// thicker they are. Run it after any change to portico.js or grove.js. It takes about half a minute on four processors.
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { deflateSync, crc32 } from "node:zlib";
import { fileURLToPath } from "node:url";
import * as model from "../../assets/emergence/portico.js";
import { grown, passed } from "../../assets/emergence/grove.js";

// What the leaves' cards are called here.
const card = 255;
// The building's corners, and after them the middle of every card.
function everything() {
  const made = model.entranceModel(), leaves = grown(), n = made.count+leaves.length, at = new Float32Array(3*n), normal = new Int8Array(3*n), material = new Uint8Array(n).fill(card);
  at.set(made.at); normal.set(made.normal); material.set(made.material);
  leaves.forEach(({ at:p, up, out, tall },i) => { const k = 3*(made.count+i); for (let c=0;c<3;c++) { at[k+c] = p[c]+up[c]*tall*.7+out[c]*.04; normal[k+c] = Math.round(127*out[c]); } });
  return { at, normal, material, index:Uint32Array.from([...made.index,...made.pieces.flatMap(({ fine }) => fine)]), count:n, name:model.litFor(made,leaves) };
}

const wide = 512, { hypot, min, max, floor, ceil, sqrt, PI, cos, sin } = Math;
// How much of the light each material gives back, and its colour. Lamps, glass and whatever glows of itself throw light too.
const thrown = { ivory:[.60,.54,.45], verde:[.06,.14,.10], bronze:[.18,.11,.06], grille:[.12,.08,.05], gilt:[.60,.42,.16], copper:[.16,.27,.23], slate:[.13,.13,.14], glaze:[.05,.07,.16] };
const green = { [model.bark]:[.05,.04,.03], [model.lawn]:[.05,.08,.03], [model.leaf]:[.04,.07,.03], [model.water]:[.02,.03,.04] };
const back = kind => green[kind] ?? thrown[model.made(kind)];
const glows = { [model.glass]:[1.5,.86,.40], [model.within]:[1.1,.66,.34], [model.leftGrille]:[.34,.20,.10], [model.rightGrille]:[.34,.20,.10] };

// A tree of boxes over the triangles.
function tree({ at, index, material }) {
  // Lamps and glass let light by: the lamps stand inside them.
  const list = [];
  for (let i=0;i<index.length;i+=3) if (![model.lamp,model.water].includes(material[index[i]])) list.push(i/3);
  const n = list.length, box = new Float32Array(6*n), mid = new Float32Array(3*n);
  list.forEach((t,k) => { for (let c=0;c<3;c++) { const v = [0,1,2].map(j => at[3*index[3*t+j]+c]); box[6*k+c] = min(...v); box[6*k+3+c] = max(...v); mid[3*k+c] = (box[6*k+c]+box[6*k+3+c])/2; } });
  const order = Uint32Array.from({ length:n },(_,k) => k), bounds = [], links = [];
  function split(from, to) {
    const own = links.length/2, b = [1e9,1e9,1e9,-1e9,-1e9,-1e9];
    for (let i=from;i<to;i++) for (let c=0;c<3;c++) { b[c] = min(b[c],box[6*order[i]+c]); b[c+3] = max(b[c+3],box[6*order[i]+3+c]); }
    bounds.push(...b); links.push(0,0);
    if (to-from <= 4) { links[2*own] = from; links[2*own+1] = -(to-from); return own; }
    const s = [0,1,2].map(c => b[c+3]-b[c]), axis = s.indexOf(max(...s));
    order.subarray(from,to).sort((p,q) => mid[3*p+axis]-mid[3*q+axis]);
    const half = (from+to)>>1;
    split(from,half);
    links[2*own+1] = split(half,to); links[2*own] = own+1;
    return own;
  }
  split(0,n);
  const corners = new Float32Array(9*n), which = new Uint32Array(n);
  order.forEach((k,i) => { which[i] = list[k]; for (let j=0;j<3;j++) for (let c=0;c<3;c++) corners[9*i+3*j+c] = at[3*index[3*list[k]+j]+c]; });
  return { bounds:Float32Array.from(bounds), links:Int32Array.from(links), corners, which };
}
const stack = new Int32Array(96);
// How far along a line it meets the triangle whose corners start at c, or 0 where it does not.
function meets(corners, c, ox, oy, oz, dx, dy, dz) {
  const ax = corners[c], ay = corners[c+1], az = corners[c+2], ux = corners[c+3]-ax, uy = corners[c+4]-ay, uz = corners[c+5]-az, vx = corners[c+6]-ax, vy = corners[c+7]-ay, vz = corners[c+8]-az;
  const px = dy*vz-dz*vy, py = dz*vx-dx*vz, pz = dx*vy-dy*vx, det = ux*px+uy*py+uz*pz;
  if (det < 1e-10 && det > -1e-10) return 0;
  const tx = ox-ax, ty = oy-ay, tz = oz-az, u = (tx*px+ty*py+tz*pz)/det;
  if (u < 0 || u > 1) return 0;
  const qx = ty*uz-tz*uy, qy = tz*ux-tx*uz, qz = tx*uy-ty*ux, v = (dx*qx+dy*qy+dz*qz)/det;
  return v < 0 || u+v > 1 ? 0 : (vx*qx+vy*qy+vz*qz)/det;
}
// How far along a line the first triangle stands, up to far. any: whether the first one found will do.
function hit({ bounds, links, corners }, ox, oy, oz, dx, dy, dz, far, any, found) {
  let top = 0, best = far, own = -1;
  const ix = 1/(dx || 1e-9), iy = 1/(dy || 1e-9), iz = 1/(dz || 1e-9);
  stack[top++] = 0;
  while (top) {
    const k = stack[--top], b = 6*k;
    const x0 = (bounds[b]-ox)*ix, x1 = (bounds[b+3]-ox)*ix, y0 = (bounds[b+1]-oy)*iy, y1 = (bounds[b+4]-oy)*iy, z0 = (bounds[b+2]-oz)*iz, z1 = (bounds[b+5]-oz)*iz;
    const near = max(min(x0,x1),min(y0,y1),min(z0,z1),0), end = min(max(x0,x1),max(y0,y1),max(z0,z1),best);
    if (near > end) continue;
    const l = links[2*k], r = links[2*k+1];
    if (r > 0) { stack[top++] = l; stack[top++] = r; continue; }
    for (let i=l;i<l-r;i++) {
      const t = meets(corners,9*i,ox,oy,oz,dx,dy,dz);
      if (t > .004 && t < best) { best = t; own = i; if (any) return t; }
    }
  }
  if (found) found.i = own;
  return best;
}

// A corner inside the stone is dark, and its darkness would spread over the face it belongs to. It takes after its neighbours instead.
function unbury(index, n, light, bounced, from, sky) {
  for (let turn=0;turn<4;turn++) {
    const sums = new Map();
    for (let i=0;i<index.length;i+=3) for (let a=0;a<3;a++) if (sky[index[i+a]] < 0) for (let b=0;b<3;b++) {
      const k = index[i+a], j = index[i+b];
      if (sky[j] < 0) continue;
      const sum = sums.get(k) ?? sums.set(k,new Float64Array(8)).get(k);
      for (let c=0;c<3;c++) { sum[c] += light[3*j+c]+bounced[3*j+c]; sum[3+c] += from[3*j+c]; }
      sum[6] += sky[j]; sum[7]++;
    }
    for (const [k,sum] of sums) { for (let c=0;c<3;c++) { light[3*k+c] = sum[c]/sum[7]; bounced[3*k+c] = 0; from[3*k+c] = sum[3+c]/sum[7]; } sky[k] = sum[6]/sum[7]; }
  }
  for (let k=0;k<n;k++) sky[k] = max(0,sky[k]);
}

if (isMainThread) {
  const started = Date.now(), made = everything(), n = made.count, share = new SharedArrayBuffer(n*44), light = new Float32Array(share,0,3*n), sky = new Float32Array(share,12*n,n), bounced = new Float32Array(share,16*n,3*n), from = new Float32Array(share,28*n,3*n), accel = tree(made);
  const crew = +process.argv[3] || min(4,cpus().length), workers = Array.from({ length:crew },(_,k) => new Worker(fileURLToPath(import.meta.url),{ workerData:{ made, accel, share, k, crew } }));
  const all = what => Promise.all(workers.map(w => new Promise((done,fail) => { w.once("message",done); w.once("error",fail); w.postMessage(what); })));
  await all("lamps");
  await all("bounce");
  for (const w of workers) await w.terminate();
  unbury(made.index,n,light,bounced,from,sky);
  const rows = ceil(n/wide), low = ceil(n/3/wide), high = 2*rows+low, pixels = Buffer.alloc((3*wide+1)*high);
  const put = (i, c, v) => { pixels[(3*wide+1)*floor(i/wide)+1+3*(i%wide)+c] = max(0,min(255,Math.round(v))); };
  for (let i=0;i<n;i++) {
    for (let c=0;c<3;c++) put(i,c,255*sqrt((light[3*i+c]+bounced[3*i+c])/3));
    const way = [0,1,2].map(c => from[3*i+c]), far = hypot(...way) || 1;
    way.forEach((v,c) => put(rows*wide+i,c,51*Math.round((v/far*.5+.5)*5)));
    put(2*rows*wide+floor(i/3),i%3,5*Math.round(51*sky[i]));
  }
  // Each row is stored as its difference from the pixel to the left, which packs best.
  for (let y=0;y<high;y++) { const from = (3*wide+1)*y+1; pixels[from-1] = 1; for (let x=3*wide-1;x>=3;x--) pixels[from+x] -= pixels[from+x-3]; }
  const chunk = (name, data) => { const b = Buffer.alloc(12+data.length); b.writeUInt32BE(data.length,0); b.write(name,4,"latin1"); data.copy(b,8); b.writeUInt32BE(crc32(b.subarray(4,8+data.length)),8+data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(wide,0); head.writeUInt32BE(high,4); head.set([8,2,0,0,0],8);
  const file = process.argv[2] || fileURLToPath(new URL("../../assets/emergence/firmament/entrance.png",import.meta.url));
  const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",head),chunk("tEXt",Buffer.from("made for\0"+made.name,"latin1")),chunk("IDAT",deflateSync(pixels,{ level:9, memLevel:9 })),chunk("IEND",Buffer.alloc(0))]);
  writeFileSync(file,png);
  console.log(n+" corners, "+wide+"×"+high+", "+(png.length/1024|0)+" kB, "+((Date.now()-started)/1000).toFixed(1)+" s");
} else {
  const { made:{ at, normal, material, index, count:n }, accel, share, k, crew } = workerData, lamps = model.lamps();
  const light = new Float32Array(share,0,3*n), sky = new Float32Array(share,12*n,n), bounced = new Float32Array(share,16*n,3*n), from = new Float32Array(share,28*n,3*n);
  // Each corner has its own row of chance numbers, so the light is the same however many workers share the corners.
  let seed;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const aims = lamps.map(({ aim }) => aim && aim.map(c => c/hypot(...aim)));
  // Eight neighbours at a time, so that no worker gets only the easy ones.
  const mine = i => (i>>6)%crew === k, off = .012;
  const places = i => { const a = normal[3*i]/127, b = normal[3*i+1]/127, c = normal[3*i+2]/127, l = hypot(a,b,c) || 1; return [a/l,b/l,c/l]; };
  function direct() {
    for (let i=0;i<n;i++) if (mine(i)) {
      const [a,b,c] = places(i), soft = [model.leaf,model.lawn,card].includes(material[i]), x = at[3*i]+a*off, y = at[3*i+1]+b*off, z = at[3*i+2]+c*off;
      lamps.forEach(({ at:[u,v,w], colour, power, narrow },j) => {
        const dx = u-x, dy = v-y, dz = w-z, d2 = dx*dx+dy*dy+dz*dz;
        // Too faint to matter.
        if (power/d2 < .004) return;
        const d = sqrt(d2);
        let facing = (dx*a+dy*b+dz*c)/d;
        // A leaf lets light through, and its spray faces many ways.
        if (soft) facing = material[i]===card ? max(.55,min(1,.8+.4*facing)) : .35+.65*max(0,facing);
        if (facing <= 0) return;
        let strong = power*facing/(d2+.09);
        if (aims[j]) strong *= max(0,-(dx*aims[j][0]+dy*aims[j][1]+dz*aims[j][2])/d)**narrow;
        if (strong < .0025) return;
        if (hit(accel,x,y,z,dx/d,dy/d,dz/d,d-.10,true) < d-.10) return;
        strong *= passed([x,y,z],[dx/d,dy/d,dz/d],d);
        for (let q=0;q<3;q++) { light[3*i+q] += strong*colour[q]; from[3*i+q] += strong*[dx,dy,dz][q]/d; }
      });
    }
  }
  function bounce() {
    const found = { i:-1 }, rays = 44;
    for (let i=0;i<n;i++) if (mine(i)) {
      seed = 1+(i+1)*48271%2147483646;
      const [a,b,c] = places(i), x = at[3*i]+a*off, y = at[3*i+1]+b*off, z = at[3*i+2]+c*off, s = c<0 ? -1 : 1, p = -1/(s+c), q = a*b*p, u = [1+s*a*a*p,s*q,-s*a], v = [q,s+b*b*p,-b], turn = random();
      let open = 0, behind = 0;
      const sum = [0,0,0];
      for (let r=0;r<rays;r++) {
        const h = (r+random())/rays, e = 2*PI*((r*.618034+turn)%1), l = sqrt(h), up = sqrt(1-h), f = l*cos(e), g = l*sin(e), dx = f*u[0]+g*v[0]+up*a, dy = f*u[1]+g*v[1]+up*b, dz = f*u[2]+g*v[2]+up*c;
        const t = hit(accel,x,y,z,dx,dy,dz,60,false,found);
        if (found.i < 0) { if (dz > 0) open += y < 2 ? passed([x,y,z],[dx,dy,dz],30) : 1; continue; }
        const m = accel.which[found.i], j = index[3*m], own = glows[material[j]];
        if (own) { for (let k_=0;k_<3;k_++) { sum[k_] += own[k_]; from[3*i+k_] += own[1]*[dx,dy,dz][k_]/rays; } continue; }
        const albedo = back(material[j]); if (!albedo) continue;
        // Its back faces show nothing.
        const e1 = [0,1,2].map(k_ => (light[3*index[3*m]+k_]+light[3*index[3*m+1]+k_]+light[3*index[3*m+2]+k_])/3);
        if (dx*normal[3*j]+dy*normal[3*j+1]+dz*normal[3*j+2] > 20) { behind++; continue; }
        for (let k_=0;k_<3;k_++) { sum[k_] += min(3,e1[k_])*albedo[k_]; from[3*i+k_] += min(3,e1[1])*albedo[1]*[dx,dy,dz][k_]/rays; }
      }
      // Below 0: most of what it sees is the inside of something.
      sky[i] = behind > rays*.6 ? -1 : open/rays;
      for (let k_=0;k_<3;k_++) bounced[3*i+k_] = sum[k_]/rays*1.35;
    }
  }
  parentPort.on("message",what => { what==="lamps" ? direct() : bounce(); parentPort.postMessage("done"); });
}
