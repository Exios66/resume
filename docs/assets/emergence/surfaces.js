export function creased(l,q=.62){const h=l.length/4,m=h/3,w=new Uint32Array(l.buffer,l.byteOffset,l.length);let g=1024;for(;g<h*1.5;)g*=2;const b=new Int32Array(g).fill(-1),u=new Int32Array(h).fill(-1),y=new Int32Array(h);for(let e=0;e<h;e++){const t=w[4*e],f=w[4*e+1],d=w[4*e+2];let i=Math.imul(t,73856093)^Math.imul(f,19349663)^Math.imul(d,83492791);i=Math.imul(i^i>>>15,2246822519);let n=(i^i>>>13)&g-1;for(;;){const o=b[n];if(o<0){b[n]=e,y[e]=e;break}if(w[4*o]===t&&w[4*o+1]===f&&w[4*o+2]===d){u[e]=u[o],u[o]=e,y[e]=o;break}n=n+1&g-1}}const c=new Float32Array(3*m),k=new Float32Array(m);for(let e=0;e<m;e++){const t=12*e,f=l[t+4]-l[t],d=l[t+5]-l[t+1],i=l[t+6]-l[t+2],n=l[t+8]-l[t],o=l[t+9]-l[t+1],p=l[t+10]-l[t+2],s=d*p-i*o,v=i*n-f*p,r=f*o-d*n,a=Math.sqrt(s*s+v*v+r*r);k[e]=a,a&&(c[3*e]=s/a,c[3*e+1]=v/a,c[3*e+2]=r/a)}const x=new Int8Array(4*h);for(let e=0;e<h;e++){const t=e/3|0,f=c[3*t],d=c[3*t+1],i=c[3*t+2],n=l[4*e+3]|0;let o=0,p=0,s=0;for(let r=y[e];r>=0;r=u[r]){const a=r/3|0,M=f*c[3*a]+d*c[3*a+1]+i*c[3*a+2];if(Math.abs(M)<q||(l[4*r+3]|0)!==n)continue;const z=k[a]*Math.sign(M);o+=z*c[3*a],p+=z*c[3*a+1],s+=z*c[3*a+2]}const v=Math.sqrt(o*o+p*p+s*s);v&&(x[4*e]=Math.round(127*o/v),x[4*e+1]=Math.round(127*p/v),x[4*e+2]=Math.round(127*s/v))}return x}export const faces=`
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
`,surfaces=faces+`// The same for a solid pattern that has no direction: rock, coral, bone.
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
