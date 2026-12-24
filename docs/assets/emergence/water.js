// The water of the aquarium. Its colour is not painted on the tank's walls: every sight line gathers the
// light scattered into it on its way, so the water has depth in every direction and no visible end.
// Overhead is a real surface, clear within 49 degrees of upright and a mirror of the deep beyond that.
import { tank, tankShape } from "./aquarium.js?v=da094df89d";
const { cos, PI, round, min, max } = Math;

// The net of light on the floor of a pool, traced rather than drawn: sunlight falls through a periodic sea
// onto a floor, each ray bent by the slope it meets, and the floor counts what lands on it. The sea repeats
// in space and in time, so the net tiles and loops. One byte a texel, frame after frame.
export const net = { size:128, frames:16 };
export function caustics({ size, frames } = net) {
  // Whole waves across the tile and whole turns in the loop: across, along, turns, slope, phase.
  const waves = [[2,1,1,1.0,.3],[-1,3,-1,.9,2.1],[3,-2,1,.75,4.4],[4,3,2,.42,1.2],[-5,2,-2,.36,5.6],[1,-5,2,.36,3.3],[6,-5,-3,.17,.8]];
  // Two rays a texel each way, so every phase is a whole step of one table and no sine is taken twice.
  const rays = 2*size, mask = rays-1, count = waves.length;
  const table = Float32Array.from({ length:rays },(_,i) => cos(i*2*PI/rays)), lean = size*.0112;
  const out = new Uint8Array(size*size*frames), land = new Float32Array(size*size), at = new Int32Array(count);
  const across = waves.map(w => w[0]), along = waves.map(w => w[1]), du = waves.map(w => w[0]*w[3]*lean), dv = waves.map(w => w[1]*w[3]*lean);
  for (let f = 0; f < frames; f++) {
    land.fill(0);
    for (let j = 0; j < rays; j++) {
      for (let k = 0; k < count; k++) at[k] = along[k]*j+round((waves[k][2]*f/frames+waves[k][4]/(2*PI))*rays);
      for (let i = 0; i < rays; i++) {
        let u = i/2+size, v = j/2+size;
        for (let k = 0; k < count; k++) {
          const s = table[at[k]+across[k]*i&mask];
          u += du[k]*s; v += dv[k]*s;
        }
        // Share each ray between the four texels around where it lands.
        const a = u|0, b = v|0, fx = u-a, fy = v-b, c = a%size, d = (a+1)%size, e = b%size*size, g = (b+1)%size*size;
        land[e+c] += (1-fx)*(1-fy); land[e+d] += fx*(1-fy); land[g+c] += (1-fx)*fy; land[g+d] += fx*fy;
      }
    }
    // Four rays fall on each texel on average. Bright lines run far above that.
    for (let k = 0; k < land.length; k++) out[f*size*size+k] = min(255,round(46*max(0,land[k]/4-.32)));
  }
  return out;
}

const n = v => v.toFixed(3);
// The tank's shape and how far daylight reaches into it. Works in a vertex shader too.
export const daylight = `
${tankShape}
// Inside one of the small tanks set into the passages' walls. They have lamps of their own.
bool inSmallTank(vec3 p) {
  return abs(p.x-10.25)<2.66 && p.z>.70 && p.z<2.52 && (p.y>-2.96 && p.y<-1.7 || p.y>17.7 && p.y<18.96);
}
// What a metre of water takes from sunlight on its way down, and what it scatters into a sight line.
// The lamps over a tank put back some of the red that a sea would lose.
const vec3 fade=vec3(.105,.062,.036), dim=vec3(.27,.118,.062), haze=vec3(.115,.078,.070), body=vec3(.17,.80,1.02);
const vec3 sunward=vec3(.0948,.2845,.9540);
vec3 daylight(float z) { return exp((min(z,${n(tank.top)})-${n(tank.top)})*fade); }
`;
// Light and sight in the tank. Needs waterLight for the net (render-passes.js).
export const sea = `
${daylight}
// Light scattered toward the eye along l metres of a ray that enters the water at height z.
vec3 scattered(vec3 ray, float z, float l) {
  vec3 a=haze-dim*ray.z;
  a+=(1.-step(vec3(1e-3),abs(a)))*2e-3;
  float toward=max(0.,dot(ray,sunward));
  return body*exp((min(z,${n(tank.top)})-${n(tank.top)})*dim)*haze*(1.-exp(-a*l))/a*(.66+.70*toward*toward*toward);
}
// A colour seen through the water between the visitor and it.
vec3 through(vec3 rgb, vec3 viewer, vec3 world) {
  float l=wet(viewer,world);
  if (l<=0.) return rgb;
  vec3 ray=world-viewer;
  float d=length(ray);
  ray/=d;
  // Water takes the red first, but lamps over a tank put some back: colour carries farther than in the sea.
  return rgb*exp(-l*vec3(.060,.036,.030))+scattered(ray,viewer.z+ray.z*(d-l),l)*.92;
}
// The slope of the surface: long swells, then the net's own ripples, which level out far away.
vec2 slopeAt(vec2 p, float away, float t) {
  vec2 g=.085*vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*.9+t*.9)+.075*vec2(-.5,.87)*cos(dot(p,vec2(-.5,.87))*1.45+t*1.13+1.7);
  g+=.060*vec2(.97,-.26)*cos(dot(p,vec2(.97,-.26))*2.3-t*1.5+.6)+.05*vec2(-.2,-.98)*cos(dot(p,vec2(-.2,-.98))*3.7+t*1.9+2.9);
  float fine=exp(-away*.075);
  g+=.050*fine*vec2(.6,-.8)*cos(dot(p,vec2(.6,-.8))*6.3+t*2.6)+.045*fine*vec2(.9,.44)*cos(dot(p,vec2(.9,.44))*9.1-t*3.1+4.);
  vec2 q=p*.31;
  float h=lightNet(q,t,1.6);
  return g+fine*.11*vec2(lightNet(q+vec2(.02,0.),t,1.6)-h,lightNet(q+vec2(0.,.02),t,1.6)-h);
}
vec3 ceilingOf(vec3 p, vec3 ray, float away, float t) {
  vec2 g=slopeAt(p.xy,away,t);
  vec3 down=normalize(vec3(g,-1.));
  float c=clamp(-dot(ray,down),0.,1.), k=1.-1.777*(1.-c*c);
  vec3 back=reflect(ray,down);
  // The deep, mirrored, with the reef's own colour low in it.
  // Creases in the surface catch the light from any side.
  float lace=lightNet(p.xy*.13+g*.35,t,away*.09);
  vec3 mirror=scattered(back,${n(tank.top)},14.)*(.62+.9*lace)+vec3(.030,.060,.050)*(1.-smoothstep(-.8,0.,back.z))+vec3(.30,.62,.62)*lace*lace*1.1;
  if (k<=0.) return mirror;
  float cosT=sqrt(k), graze=.02+.98*pow(max(0.,1.-cosT),5.);
  vec3 out1=normalize(1.333*ray+(1.333*c-cosT)*down);
  float sun=max(0.,dot(out1,vec3(.127,.381,.916)));
  vec3 sky=mix(vec3(.42,.78,.88),vec3(.78,.96,1.),smoothstep(.05,.9,out1.z))+vec3(1.,.93,.76)*(.50*pow(sun,14.)+2.6*pow(sun,240.));
  return mix(sky,mirror,graze);
}
// Sand in ripples, with the net of light over it.
vec3 bedOf(vec3 p, float away, float t, float shade) {
  float drift=noise(p.xy*.55), wave=sin(p.y*8.+p.x*1.7+drift*8.), fine=exp(-away*.10);
  float grit=noise(p.xy*38.)*fine;
  vec3 sand=vec3(.60,.55,.42)*(.62+.10*wave*fine+.28*drift+.16*grit);
  return sand*daylight(p.z)*(.55+shade*(.45+1.5*lightNet(p.xy*.36,t,0.)));
}
// Open water in the direction of a point on the tank's skin, as if the tank went on.
vec3 ocean(vec3 viewer, vec3 world, float t, float shade) {
  vec3 ray=world-viewer;
  float d=length(ray);
  ray/=d;
  float dry=d-wet(viewer,world), z=viewer.z+ray.z*dry;
  float l=min(60.,ray.z>0. ? (${n(tank.top)}-z)/max(ray.z,1e-3) : (${n(tank.floor)}-z)/min(ray.z,-1e-3));
  vec3 rgb=scattered(ray,z,l);
  if (l<59.) {
    vec3 at=viewer+ray*(dry+l);
    rgb+=exp(-haze*l)*(ray.z>0. ? ceilingOf(at,ray,l,t) : bedOf(at,l,t,shade));
  }
  return rgb;
}`;
