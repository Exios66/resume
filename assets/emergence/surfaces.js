// What things are made of. Smooth normals for the rooms' meshes, and the shader functions that turn a
// flat colour into brass, stone, lacquer or living coral: fine relief that tilts the light, a sheen that
// depends on where the visitor stands, and for metal a reflection of the room it is in.

// The meshes are triangles without normals. Give each corner the average of the faces that meet there,
// leaving out those that turn away by more than the crease: pipes and bones become round, boxes stay
// sharp. Returns four signed bytes a corner (x, y, z, 0), ready for a normalised attribute.
export function creased(mesh, crease = .62) {
  const corners = mesh.length/4, faces = corners/3, bits = new Uint32Array(mesh.buffer,mesh.byteOffset,mesh.length);
  let size = 1024;
  while (size < corners*1.5) size *= 2;
  const slots = new Int32Array(size).fill(-1), next = new Int32Array(corners).fill(-1), group = new Int32Array(corners);
  for (let i = 0; i < corners; i++) {
    const a = bits[4*i], b = bits[4*i+1], c = bits[4*i+2];
    let h = Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791);
    h = Math.imul(h^h>>>15,2246822519);
    let slot = (h^h>>>13)&size-1;
    for (;;) {
      const k = slots[slot];
      if (k < 0) { slots[slot] = i; group[i] = i; break; }
      if (bits[4*k] === a && bits[4*k+1] === b && bits[4*k+2] === c) { next[i] = next[k]; next[k] = i; group[i] = k; break; }
      slot = slot+1&size-1;
    }
  }
  const normal = new Float32Array(3*faces), area = new Float32Array(faces);
  for (let f = 0; f < faces; f++) {
    const o = 12*f, ax = mesh[o+4]-mesh[o], ay = mesh[o+5]-mesh[o+1], az = mesh[o+6]-mesh[o+2], bx = mesh[o+8]-mesh[o], by = mesh[o+9]-mesh[o+1], bz = mesh[o+10]-mesh[o+2];
    const x = ay*bz-az*by, y = az*bx-ax*bz, z = ax*by-ay*bx, l = Math.sqrt(x*x+y*y+z*z);
    area[f] = l;
    if (l) { normal[3*f] = x/l; normal[3*f+1] = y/l; normal[3*f+2] = z/l; }
  }
  const out = new Int8Array(4*corners);
  for (let i = 0; i < corners; i++) {
    const f = i/3|0, x = normal[3*f], y = normal[3*f+1], z = normal[3*f+2], m = mesh[4*i+3]|0;
    let u = 0, v = 0, w = 0;
    for (let k = group[i]; k >= 0; k = next[k]) {
      const g = k/3|0, d = x*normal[3*g]+y*normal[3*g+1]+z*normal[3*g+2];
      // Faces may be wound either way, so a neighbour counts by its plane, not its side.
      if (Math.abs(d) < crease || (mesh[4*k+3]|0) !== m) continue;
      const s = area[g]*Math.sign(d);
      u += s*normal[3*g]; v += s*normal[3*g+1]; w += s*normal[3*g+2];
    }
    const l = Math.sqrt(u*u+v*v+w*w);
    if (l) { out[4*i] = Math.round(127*u/l); out[4*i+1] = Math.round(127*v/l); out[4*i+2] = Math.round(127*w/l); }
  }
  return out;
}

// Relief: how the height of a pattern tilts a normal. The pattern is read along the face it lies on.
// What a flat face needs by itself.
export const faces = `
// The two directions along a face, to match the way its texture is laid.
void faceAxes(vec3 side, out vec3 across, out vec3 along) {
  if (side.z>max(side.x,side.y)) { across=vec3(1.,0.,0.); along=vec3(0.,1.,0.); }
  else if (side.x>side.y) { across=vec3(0.,1.,0.); along=vec3(0.,0.,1.); }
  else { across=vec3(1.,0.,0.); along=vec3(0.,0.,1.); }
}
// One texel of the grain is 1/256 of a tile. Mipmaps level the relief out as it gets too fine to see.
// wide is how much of the surface one pixel covers, in metres: grain finer than that is not worth reading.
vec3 relief(vec3 n, vec3 side, vec2 p, float scale, vec4 which, float depth, float wide) {
  float texels=wide*scale*256.;
  if (texels>3.) return n;
  depth*=1.-smoothstep(1.5,3.,texels);
  vec2 q=p*scale, e=vec2(1.5/256.,0.);
  float h=dot(texture(grains,q),which);
  vec2 g=vec2(dot(texture(grains,q+e),which),dot(texture(grains,q+e.yx),which))-h;
  vec3 a, b;
  faceAxes(side,a,b);
  return normalize(n-(a*g.x+b*g.y)*depth);
}
`;
export const surfaces = faces+`// The same for a solid pattern that has no direction: rock, coral, bone.
vec3 pitted(vec3 n, vec3 p, float size, float depth) {
  float h=noise3(p*size);
  vec3 g=vec3(noise3(p*size+vec3(.35,0.,0.)),noise3(p*size+vec3(0.,.35,0.)),noise3(p*size+vec3(0.,0.,.35)))-h;
  return normalize(n-(g-n*dot(g,n))*depth);
}
// Corals are colonies: a small cup for every animal, packed as closely as they will go. x is how far
// a point is from the middle of its cup, y the wall between cups, z the cup's own number.
vec3 cups(vec2 p) {
  vec2 cell=floor(p);
  float near=9., next=9., own=0.;
  for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
    vec2 k=cell+vec2(i,j);
    float h=hash(k), d=length(p-k-.5-(vec2(h,fract(h*57.31))-.5)*.55);
    if (d<near) { next=near; near=d; own=h; } else next=min(next,d);
  }
  return vec3(near,next-near,own);
}
// Glazed tiles laid like scales, each row hanging over the one below. xy tilts the glaze, z is the
// joint, w the tile's own number.
vec4 scales(vec2 p) {
  float top=floor((p.y+.56)/.42);
  for (int i=0;i<4;i++) {
    float row=top-float(i), off=.5*mod(row,2.);
    vec2 middle=vec2(floor(p.x-off)+.5+off,row*.42), q=p-middle;
    float d=length(q);
    if (d<.56) return vec4(q*smoothstep(.10,.56,d)*.9,(1.-smoothstep(.012,.030+fwidth(p.y),.56-d)),hash(middle+3.));
  }
  return vec4(0.);
}
// The room as a polished thing would mirror it: a floor, a horizon, a ceiling and a few tall lights.
vec3 surroundings(vec3 d) {
#if hall==0
  vec3 low=vec3(.035,.045,.10), level=vec3(.15,.24,.46), high=vec3(.05,.07,.20), lamp=vec3(.55,.80,1.);
#elif hall==1
  vec3 low=vec3(.09,.06,.07), level=vec3(.92,.48,.24), high=vec3(.16,.18,.36), lamp=vec3(1.,.82,.55);
#elif hall==2
  vec3 low=vec3(.05,.02,.06), level=vec3(.42,.10,.32), high=vec3(.10,.04,.18), lamp=vec3(1.,.55,.60);
#elif hall==3
  vec3 low=vec3(.02,.09,.13), level=vec3(.26,.55,.62), high=vec3(.08,.17,.30), lamp=vec3(1.,.88,.62);
#elif hall==4
  vec3 low=vec3(.10,.05,.04), level=vec3(.86,.40,.22), high=vec3(.18,.12,.28), lamp=vec3(.60,.95,.95);
#elif hall==5
  vec3 low=vec3(.02,.05,.06), level=vec3(.08,.36,.38), high=vec3(.02,.08,.11), lamp=vec3(.70,1.,.96);
#elif hall==8
  vec3 low=vec3(.05,.035,.04), level=vec3(.60,.35,.20), high=vec3(.12,.11,.26), lamp=vec3(1.,.84,.56);
#elif hall==7
  vec3 low=vec3(.05,.07,.05), level=vec3(.72,.40,.44), high=vec3(.16,.16,.34), lamp=vec3(1.,.80,.52);
#else
  vec3 low=vec3(.05,.05,.08), level=vec3(.30,.34,.48), high=vec3(.09,.10,.20), lamp=vec3(1.,.84,.58);
#endif
  vec3 c=mix(level,high,smoothstep(.02,.75,d.z));
  c=mix(c,low,(1.-smoothstep(-.30,.04,d.z)));
  // Six tall lights stand round the horizon. Their edges are what make metal look like metal.
  float round1=abs(fract(atan(d.x,d.y)*.95493)-.5);
  return c+lamp*(1.-smoothstep(.06,.13,round1))*smoothstep(-.12,.02,d.z)*(1.-smoothstep(.30,.62,d.z))*.85;
}`;
