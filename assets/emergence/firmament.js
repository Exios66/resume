// The night outside the museum. Every room open to the sky looks out from a real place at a real hour: the stars over it are
// those of the Hipparcos catalogue, turned as they stand there, with the Milky Way behind them and the figures of the
// constellations between them. Round it lies a horizon of its own, painted beforehand (scripts/build/make-vistas.py).
// This file knows where each place is, gives the shader that draws its sky, and draws the stars and figures over it.
import { compile } from "./render-passes.js";
import { museumZone } from "./clock.js";
import { entrance } from "./bays.js";
const { sin, cos, PI, log2, max, min, hypot } = Math;
const degree = PI/180, tau = 2*PI;

// Texture units nothing else in the museum uses.
export const vistaUnit = 20, galaxyUnit = 21, namesUnit = 22, overheadUnit = 26;

// Where each room looks out from. lat: degrees north. hour: the sidereal hour, which says what part of the sky is up.
// night: how much of the stars' light comes through; river: of the Milky Way's. top, middle, low: the colours of the sky from
// overhead down to the horizon. glow: a light behind the horizon, by its bearing in degrees, how wide it is and its colour.
// under: what lies below the horizon, and drop: how far down. moon: bearing, height, radius (degrees), how much of it is lit
// and from which side: 0 from above, and past a quarter-turn from below, where the sun is at night. line: the colour of the constellations' lines.
export const places = {
  0:{ vista:"observatory", lat:-72.01, hour:17.25, from:"Queen Maud Land in Antarctica, on a midwinter night", night:1.15, river:1.5, faint:true,
    top:[.006,.009,.026], middle:[.012,.020,.052], low:[.050,.082,.105], glow:[262,60,[.085,.060,.030]], under:"clouds", drop:60, line:[1.,.76,.42] },
  1:{ vista:"airfield", lat:43.07, hour:6.4, from:"Madison, Wisconsin, on a clear January night", night:1., river:.42,
    top:[.010,.018,.056], middle:[.022,.046,.118], low:[.085,.135,.225], glow:[18,70,[.34,.20,.105]], under:"land", drop:4, line:[.62,.80,1.],
    // Where an airliner crosses it now and then, seen from where a visitor comes in (airport.js, moonward).
    moon:{ bearing:12.99, high:31.08, r:2.1, lit:.90, side:.6 } },
  2:{ vista:"grove", lat:35.6, hour:19.6, from:"the Great Smoky Mountains, on an August night", night:.95, river:.95,
    top:[.024,.010,.056], middle:[.078,.022,.104], low:[.235,.056,.180], glow:[348,80,[.26,.050,.085]], under:"water", drop:5, line:[1.,.68,.86] },
  3:{ vista:"fjord", lat:68.2, hour:4.2, from:"the Lofoten Islands in Norway, on a December night", night:1., river:.42, aurora:true,
    top:[.006,.024,.052], middle:[.010,.062,.092], low:[.050,.185,.200], glow:[2,46,[.13,.24,.20]], under:"water", drop:3, line:[.62,1.,.90],
    moon:{ bearing:7, high:15.5, r:2.7, lit:.30, side:-2 } },
  4:{ vista:"metropolis", lat:40.71, hour:21.2, from:"New York, at dusk in October", night:.80, river:0,
    top:[.032,.022,.098], middle:[.180,.052,.190], low:[.740,.255,.170], glow:[352,74,[.62,.30,.06]], under:"water", drop:9, line:[1.,.80,.66],
    moon:{ bearing:24, high:24.6, r:2.5, lit:.25, side:-2.2 } },
  5:{ vista:"lattice", lat:-33.87, hour:12.9, from:"Sydney, on a night in May", night:.95, river:.75, grid:true,
    top:[.004,.014,.024], middle:[.006,.038,.050], low:[.014,.125,.130], glow:[0,60,[.02,.17,.16]], under:"water", drop:7, line:[.50,1.,.92] },
  7:{ vista:"garden", lat:35.01, hour:12.4, from:"Kyoto, late on a night in April", night:.95, river:.30,
    top:[.008,.026,.048], middle:[.016,.068,.092], low:[.105,.225,.205], glow:[16,64,[.17,.20,.12]], under:"water", drop:2.6, line:[.90,.96,.74],
    moon:{ bearing:327, high:47, r:2.2, lit:.94, side:.6 }, centre:[0,9] },
  8:{ vista:"oldtown", lat:50.09, hour:.4, from:"Prague, on an October night", night:1., river:.60,
    top:[.013,.013,.054], middle:[.042,.034,.124], low:[.175,.105,.225], glow:[5,74,[.40,.17,.085]], under:"water", drop:10, line:[1.,.82,.55] },
  // The way in stands under tonight's sky.
  [entrance]:{ vista:"forecourt", lat:43.07, tonight:true, from:"Madison, Wisconsin, at ten this evening", night:1.05, river:.95,
    top:[.007,.013,.042], middle:[.016,.031,.088], low:[.070,.098,.180], glow:[0,84,[.27,.150,.095]], under:"land", drop:3, line:[1.,.80,.50] },
  // Shown on the dome of the planetarium. The points of light on it are the atlas's own.
  dome:{ vista:"highland", lat:46.55, hour:19.4, from:"the Engadine in Switzerland, an hour after sunset in September", night:0, river:.55,
    top:[.005,.008,.030], middle:[.026,.022,.082], low:[.270,.098,.175], glow:[8,80,[.50,.20,.085]], under:"land", drop:0, line:[1.,.8,.6] },
  // Behind glass overhead, in the hall of mirrors and the wave room. It comes ready painted (scripts/build/make-murals.cjs).
  skylight:{ vista:"forecourt", lat:48.80, hour:20.3, from:"Versailles, on a clear night in August", night:1., river:1.05, faint:true,
    top:[.010,.018,.050], middle:[.020,.038,.092], low:[.070,.100,.180], glow:[0,60,[.05,.05,.06]], under:"land", drop:3, line:[.70,.82,1.] }
};
// What the sky over a room is called above: the room's own number, or one that it shares.
export const nightOver = room => ({ 9:"skylight", 11:"dome", 12:"skylight" })[room] ?? (room in places ? room : undefined);
// The painted skylight runs from the north horizon over the top to the south one, and so many degrees to either side.
export const overhead = { wide:2560, high:968, aside:34 };
export const throughGlass = `
uniform sampler2D overhead;
vec3 aloft(vec3 d, float pixel) {
  d=normalize(d);
  return textureLod(overhead,vec2(atan(max(d.z,1e-3),d.y)*${(1/PI).toFixed(6)},.5-asin(clamp(d.x,-1.,1.))*${(90/PI/overhead.aside).toFixed(6)}),max(0.,log2(pixel*${(overhead.wide/PI).toFixed(3)}))).rgb;
}`;
// The pictures behind the hall's six bays (scripts/build/make-murals.cjs): how far behind the glass they hang, how large they
// are, how high their lower edge and their horizon stand, and which room each looks out from. Metres.
export const windows = { behind:2.6, size:12.4, low:-1.6, horizon:2.35, rooms:[0,1,2,3,4,5], pixels:896 };
export const openAir = room => room in places;

// The sidereal hour over a longitude at a moment: which right ascension stands due south, or due north below the equator.
export const siderealHour = (ms, east) => (((18.697374558+24.06570982441908*(ms/86400000-10957.5)+east/15)%24)+24)%24;
// What the museum's own clocks and calendar show at a moment, counted as if they kept Greenwich time.
const wall = new Intl.DateTimeFormat("en-US",{ timeZone:museumZone, hourCycle:"h23", year:"numeric", month:"numeric", day:"numeric", hour:"numeric", minute:"numeric", second:"numeric" });
const shownAt = ms => { const at = Object.fromEntries(wall.formatToParts(ms).map(({ type, value }) => [type,+value])); return Date.UTC(at.year,at.month-1,at.day,at.hour,at.minute,at.second); };
// Ten in the evening of the museum's own day. On the two days a year when the clocks are changed, it is not as far from
// Greenwich at ten as it was in the morning.
export function thisEvening(now = Date.now()) {
  const second = Math.floor(now/1000)*1000, ten = Math.floor(shownAt(second)/86400000)*86400000+22*3600000, about = second+ten-shownAt(second);
  return about+ten-shownAt(about);
}
const hourOf = place => place.tonight ? siderealHour(thisEvening(),-89.4) : place.hour;

// The sky turns once in two hours of a room's own clock: twelve times as fast as over a real roof, too slow to catch at it.
const spin = tau/7200;
// Takes a direction among the stars (equatorial, J2000) to one in the room: x east, y north, z up. Nine numbers, row by row.
export function turnedSky(lat, hour, time = 0) {
  const a = hour*tau/24+time*spin, f = lat*degree, s = sin(a), c = cos(a), u = sin(f), v = cos(f);
  return [-s,c,0, -c*u,-s*u,v, c*v,s*v,u];
}
export const skyOver = (room, time = 0) => turnedSky(places[room].lat,hourOf(places[room]),time);
export const apply = (m, [x,y,z]) => [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
// From equatorial to galactic coordinates.
const galactic = [-.0548755604,-.8734370902,-.4838350155, .4941094279,-.4448296300,.7469822445, -.8676661490,-.1980763734,.4559837762];
// The way back from the room to the Milky Way, column by column, as WebGL takes it.
function toGalaxy(m) {
  const out = [];
  for (let k=0;k<3;k++) for (let i=0;i<3;i++) out.push(galactic[3*i]*m[3*k]+galactic[3*i+1]*m[3*k+1]+galactic[3*i+2]*m[3*k+2]);
  return out;
}

// --- The painted horizon: how its strips lie in their picture (make-vistas.py) ---
// The clouds, the far horizon, then the near one in two halves. Heights in rows, and how many degrees of height each holds.
export const strips = { wide:4096, high:1152, clouds:[0,256,40], far:[256,384,34], near:[640,256,22.5], gutter:8 };
const number = v => Number(v).toFixed(5), three = v => "vec3("+v.map(number).join(",")+")";
const strip = ([from,rows,degrees]) => "vec3("+[from/strips.high,rows/strips.high,degrees*degree].map(number).join(",")+")";
const aim = (bearing, high) => [sin(bearing*degree)*cos(high*degree),cos(bearing*degree)*cos(high*degree),sin(high*degree)];

// Where the moon of a room hangs, for what mirrors it.
export const moonOver = room => three(aim(places[room].moon.bearing,places[room].moon.high));

// How much of the stars' light the horizon, its haze and its clouds let by, for both the sky and the points drawn over it.
const veiled = place => `
uniform sampler2D vista;
uniform vec4 vantage;
uniform float pixel, drifting;
const vec3 cloudStrip=${strip(strips.clouds)}, farStrip=${strip(strips.far)}, nearStrip=${strip(strips.near)};
vec4 stripAt(vec3 which, float turn, float up, float finer) {
  float k=max(0.,log2(pixel*finer*${number(strips.wide/tau)})), v=up/which.z, edge=.5*exp2(ceil(k))/${number(strips.high)};
  if (v>1.) return vec4(0.);
  float x=fract(turn), row=0.;
  if (finer>1.) { row=step(.5,x); x=(${number(strips.gutter)}+(x*2.-row)*${number(strips.wide-2*strips.gutter)})/${number(strips.wide)}; }
  return textureLod(vista,vec2(x,which.x+which.y*row+clamp((1.-v)*which.y,edge,which.y-edge)),k);
}
// A layer of the horizon stands in a ring round the room, so it shifts as the visitor walks. Gives its bearing and height.
vec2 ringed(vec3 d, float r) {
  vec2 e=vantage.xy-vec2(${number(place.centre?.[0] ?? 0)},${number(place.centre?.[1] ?? 0)});
  float a=max(dot(d.xy,d.xy),1e-6), b=dot(e,d.xy), t=(sqrt(max(0.,b*b-a*(dot(e,e)-r*r)))-b)/a;
  vec2 at=e+d.xy*t;
  float z=vantage.z+${number(place.drop)}+d.z*t, high=atan(abs(z)-${number(place.drop)}*step(0.,z)*min(1.,40./r),r);
  return vec2(atan(at.x,at.y)*${number(1/tau)},max(0.,high));
}
vec4 farBy(vec3 d) { vec2 p=ringed(d,900.); return stripAt(farStrip,p.x,p.y,1.); }
vec4 nearBy(vec3 d) { vec2 p=ringed(d,58.); return stripAt(nearStrip,p.x,p.y,2.); }
vec4 cloudsBy(vec3 d) { return stripAt(cloudStrip,atan(d.x,d.y)*${number(1/tau)}+drifting,asin(clamp(d.z,0.,1.)),1.); }`;

const moonlit = ({ bearing, high, r, lit, side }, place) => {
  // Seen from the moon's own middle: across, up and toward the visitor.
  const m = aim(bearing,high), across = [cos(bearing*degree),-sin(bearing*degree),0], up = [-sin(high*degree)*sin(bearing*degree),-sin(high*degree)*cos(bearing*degree),cos(high*degree)];
  const tilt = Math.acos(1-2*lit), sun = [sin(tilt)*sin(side),sin(tilt)*cos(side)*.55,-cos(tilt)];
  return `
  {
    const vec3 m=${three(m)};
    float near=acos(clamp(dot(d,m),-1.,1.)), r=${number(r*degree)};
    rgb+=vec3(1.,.90,.72)*(${number(.05+.16*lit)}*exp(-near*${number(9-3*lit)})+${number(.10+.25*lit)}*exp(-pow(abs(near)/(r*2.4),2.)))*(1.-.4*cloudy.a);
    if (near<r*1.05) {
      vec2 q=vec2(dot(d,${three(across)}),dot(d,${three(up)}))/sin(r);
      float rr=dot(q,q), edge=1.-smoothstep(1.-2.4*pixel/r,1.,sqrt(rr));
      vec3 n=vec3(q,sqrt(max(0.,1.-rr)));
      // Dark plains, bright highlands and a few rays from young craters, lit from where the sun is.
      float plains=smoothstep(.42,.66,.6*noise(n.xy*2.1+vec2(3.1,7.4))+.4*noise(n.xy*4.7+1.3)), rough=noise(n.xy*17.)*.6+noise(n.xy*41.)*.4;
      float ray=pow(max(0.,1.-length(n.xy-vec2(-.12,-.68))*1.4),3.)*(.6+.4*noise(vec2(atan(n.y+.68,n.x+.12)*9.,2.)));
      float day=smoothstep(-.03,.22,dot(n,normalize(${three(sun)})));
      vec3 face=mix(vec3(1.,.95,.84),vec3(.56,.55,.56),plains*.72)*(.80+.26*rough)+ray*.20;
      // The air before it is as bright as beside it, so its night side all but goes into the sky.
      rgb=mix(rgb,rgb*mix(.94,.55,day)+face*(.014+day*(.90+.14*n.z)),edge*(1.-.55*cloudy.a));
      glow=max(glow,day*edge*.34);
    }
  }`;
};

// Curtains of light over the pole: a few fetches of the grain's smooth waves, taken on the way up through them.
const curtains = `
  if (d.z>.06 && d.z<.95) {
    vec2 way=d.xy/(d.z+.12);
    vec3 sum=vec3(0.);
    float t=clockTime*.006, shift=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for (int i=0;i<folds;i++) {
      float high=(float(i)+.5+(shift-.5)*.3)/float(folds);
      vec2 p=way*(1.+high*.85);
      vec2 bend=texture(grains,p*.031+vec2(t,-t*.7)).rg-.5;
      float fold=texture(grains,vec2(p.x*.043+bend.x*.30+t*.6,p.y*.10+bend.y*.34)).r;
      float band=exp(-pow(abs(fold-.52)*13.,2.))*(.35+1.3*texture(grains,p*vec2(.47,.05)+t*3.).g);
      sum+=band*exp(-high*2.7)*mix(vec3(.10,1.,.56),vec3(.42,.20,.86),smoothstep(.12,.85,high));
    }
    // Strongest over the north, and never so bright as to drown the stars.
    rgb+=sum*1.47/float(folds)*smoothstep(.06,.24,d.z)*(1.-smoothstep(.62,.95,d.z))*(.30+.70*smoothstep(-.35,.75,d.y/length(d.xy)));
  }`;

// The cells of the lattice climb a little way up its sky, some of them switching as the ant would leave them.
const lattice = `
  {
    float turn=atan(d.x,d.y)*${number(1/tau)}, up=asin(clamp(d.z,-1.,1.));
    vec2 g=vec2(turn*96.,up*${number(96/tau)}), cell=floor(g), edge=abs(fract(g)-.5);
    float w=pixel*${number(96/tau)}*.8, line=smoothstep(.5-.014-w,.5-.002,max(edge.x,edge.y)), pick=hash(cell+3.);
    float on=step(.86,hash(cell+floor(clockTime*.35+pick*9.)*vec2(13.,29.)))*(1.-smoothstep(.40,.46,max(edge.x,edge.y)));
    float fade=(1.-smoothstep(.08,.56,up))*smoothstep(-.02,.05,up);
    rgb+=(vec3(.02,.13,.13)*line+vec3(.02,.26,.25)*on*(.4+.6*pick))*fade;
    glow=max(glow,.16*on*fade);
  }`;

const below = {
  // Still water gives the sky back, drawn out toward the visitor by its ripples and darker the steeper one looks into it.
  water:() => `
    float skim=1.-min(1.,-down*2.6);
    rgb=mix(deep,rgb*vec3(.74,.80,.86),.16+.76*skim*skim)+.05*crest*rgb;`,
  // A sea of clouds, lit by nothing but stars.
  clouds:place => `
    vec2 p=vantage.xy+true_.xy*(${number(place.drop)}/max(.004,-down));
    float far=length(p-vantage.xy), a=0., b=0., k=.012;
    p+=vec2(clockTime*.35,clockTime*.12);
    for (int i=0;i<4;i++) { float s=1./float(1<<i); a+=s*noise(p*k/s); b+=s*noise((p+vec2(-9.,14.)*s)*k/s); }
    float lit=clamp((a-b)*1.5+.5,0.,1.);
    vec3 tops=mix(vec3(.020,.030,.062),vec3(.190,.240,.340),a*.53*lit);
    rgb=mix(tops,low*.92,1.-exp(-far*.0011));`,
  land:() => `
    rgb=mix(deep,low*.42,exp(down*26.));`
};

// The sky of a room as a function of a direction: heavens(d). Its alpha is what glows. Needs noise, hash and clockTime.
// under: what lies below the horizon, if not what the room has there.
export function firmament(room, ground = places[room].under) {
  const place = { ...places[room], under:ground }, { night, river, top, middle, low, glow:[bearing,wide,warm], under, moon } = place, toward = aim(bearing,0);
  return `
uniform sampler2D galaxy;
uniform mat3 turned;
${veiled(place)}
// How finely the aurora is looked through. Rippled water, which blurs it, asks for less.
int folds=26;
vec4 heavens(vec3 true_) {
  vec3 d=true_, low=${three(low)}, deep=${three(low.map((c,i) => .16*c+.10*top[i]))};
  float down=min(0.,true_.z), crest=0.;
  if (down<0.) {
    ${under==="water" ? `// Where the line of sight meets the water, and how the ripples there tip it.
    vec2 at=vantage.xy+true_.xy*(vantage.z+${number(place.drop)})/max(.0035,-down);
    float far=length(at-vantage.xy), calm_=1./(1.+far*.018);
    vec2 a=textureLod(grains,at*vec2(.021,.046)+vec2(.004,-.006)*clockTime,log2(1.+far*.05)).rg-.5, b=textureLod(grains,at*vec2(.083,.17)+vec2(-.009,.007)*clockTime,log2(1.+far*.2)).rg-.5;
    vec2 tip=a*.6+b*.4;
    crest=tip.x*calm_;
    d=normalize(vec3(d.xy+tip.x*.07*calm_*vec2(d.y,-d.x),max(.0006,-d.z*(1.+1.5*tip.y)+abs(tip.y)*.035)));` : "d.z=1e-4; d=normalize(d);"}
  }
  float up=asin(clamp(d.z,0.,1.)), side=max(0.,dot(normalize(d.xy+1e-5),${"vec2("+toward.slice(0,2).map(number).join(",")+")"})), glow=0.;
  // Thick air near the horizon, clear overhead.
  vec3 rgb=mix(low,${three(middle)},smoothstep(0.,.42,up));
  rgb=mix(rgb,${three(top)},smoothstep(.16,1.25,up));
  rgb=mix(rgb,low,.55*exp(-up*13.));
  rgb+=${three(warm)}*exp(-up*${number(7.5)})*pow(side,${number(90/wide)});
  float clear=smoothstep(.02,.34,up);
  vec4 cloudy=cloudsBy(d);
  ${river ? `{
    vec3 g=turned*d;
    vec2 uv=vec2(.5-atan(g.y,g.x)*${number(1/tau)},.5-asin(clamp(g.z,-1.,1.))*${number(180/PI/96)});
    if (uv.y>0. && uv.y<1.) {
      float level=max(0.,log2(pixel*float(textureSize(galaxy,0).x)*${number(1/tau)}));
      vec3 milk=textureLod(galaxy,uv,level).rgb;
      ${room===0 ? `// The star of the show. A second, softer reading of it lies behind, as light scattered in the air.
      milk=milk*milk*.55+milk*.62+textureLod(galaxy,uv,level+4.5).rgb*.16;` : ""}
      rgb+=milk*${number(river*.62)}*clear;
    }
  }` : ""}
  ${place.aurora ? curtains : ""}
  ${place.grid ? lattice : ""}
  ${moon ? moonlit(moon,place) : ""}
  rgb=rgb*(1.-cloudy.a)+cloudy.rgb;
  vec4 far=farBy(true_), near=nearBy(true_);
  rgb=rgb*(1.-far.a)+far.rgb;
  glow=max(glow*(1.-far.a),smoothstep(.62,.95,max(far.r,far.g))*.45);
  rgb=rgb*(1.-near.a)+near.rgb;
  glow=max(glow*(1.-near.a),smoothstep(.60,.95,max(near.r,near.g))*.55);
  if (down<0.) {
    ${below[under](place)}
    glow*=.35;
  }
  return vec4(rgb,glow);
}`;
}

// --- The stars, and the figures drawn between them ---
// Six bytes a star: where it is (octahedral), its magnitude and its colour (make-stars.py).
export function unpacked(bytes) {
  const n = bytes.byteLength/6, view = new DataView(bytes), at = new Float32Array(3*n), look = new Float32Array(2*n);
  for (let i=0;i<n;i++) {
    let x = view.getUint16(6*i,true)/65535*2-1, y = view.getUint16(6*i+2,true)/65535*2-1;
    const z = 1-Math.abs(x)-Math.abs(y);
    if (z<0) [x,y] = [(1-Math.abs(y))*(x<0 ? -1 : 1),(1-Math.abs(x))*(y<0 ? -1 : 1)];
    const l = hypot(x,y,z);
    at.set([x/l,y/l,z/l],3*i);
    look.set([view.getUint8(6*i+4)/25-1.5,view.getUint8(6*i+5)/100-.4],2*i);
  }
  return { n, at, look };
}

const lens = `
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale, extent;
uniform vec3 boxAt, boxHalf;
// A direction as the lens shows it, set just inside the box the room's sky is painted on.
vec4 seen(vec3 d) {
  // Without a box it lies behind everything.
  if (boxHalf.x==0.) { float w=dot(d.xy,eye.zw); return vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*scale+vec2(0.,lift*w),w*.999999,w); }
  vec3 from=vec3(eye.xy,stature), t=(boxAt+sign(d)*boxHalf-from)/(d+(1.-step(1e-5,abs(d)))*1e-5);
  float far=.985*min(t.x,min(t.y,t.z)), z=dot(d.xy,eye.zw)*far;
  return vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*far*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const starry = place => [`#version 300 es
precision highp float;
layout(location=0) in vec3 at;
layout(location=1) in vec2 look;
uniform mat3 over;
uniform float clockTime, night, fine;
out vec3 tone;
out float core, halo;
${lens}
${veiled(place)}
void main() {
  vec3 d=over*at;
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  tone=vec3(0.); core=halo=0.;
  if (d.z<.004) return;
  vec4 place=seen(d);
  if (place.w<=0. || max(abs(place.x),abs(place.y))>place.w*1.03) return;
  float m=look.x, light=1.75*pow(10.,-.155*(m-1.1))*night;
  // Air: stars redden, dim and flicker toward the horizon.
  float air=1./(d.z+.045), own=fract(at.x*917.3+at.y*431.7);
  light*=exp(-.055*(air-.95));
  light*=1.-min(.55,.035*air+.03)*(.5+.5*sin(clockTime*(2.+3.5*own)+own*80.))*step(m,6.6);
  light*=(1.-farBy(d).a)*(1.-nearBy(d).a)*(1.-.92*cloudsBy(d).a);
  if (light<.012) return;
  gl_Position=place;
  // From blue-white through white to orange, by the star's own colour.
  float b=look.y;
  tone=b<.4 ? mix(vec3(.62,.76,1.),vec3(1.,.98,.95),clamp((b+.3)/.7,0.,1.)) : mix(vec3(1.,.98,.95),vec3(1.,.66,.36),clamp((b-.4)/1.2,0.,1.));
  float size=(1.25+2.7*pow(10.,-.115*(m+.2)))*fine;
  halo=m<2.6 ? 1. : 0.;
  float wide=halo>0. ? size*(5.5-m) : size*2.2;
  core=size/wide;
  gl_PointSize=max(1.5,wide);
  // What is smaller than a pixel is dimmer instead.
  tone*=min(3.,light)*min(1.,size*size*.62);
}`,`#version 300 es
precision mediump float;
in vec3 tone;
in float core, halo;
out vec4 color;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float r=length(q);
  if (r>1.) discard;
  float light=exp(-pow(abs(r/core),2.)*1.8);
  // The brightest have a soft bloom and four faint spikes, as through an old lens.
  vec2 a=abs(q);
  if (halo>0.) light=min(1.2,light*1.15)+(.15*exp(-r*4.2)+.10*exp(-min(a.x,a.y)*34.)*exp(-r*3.4))*(1.-r);
  color=vec4(tone*light,min(1.,dot(tone,vec3(.33))*light*.55));
}`];
const lined = place => [`#version 300 es
precision highp float;
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
layout(location=2) in float whose;
uniform mat3 over;
uniform float fine, shown[88];
out vec2 along;
out float strength;
${lens}
${veiled(place)}
void main() {
  vec3 from=over*a, to=over*b;
  gl_Position=vec4(2.,2.,2.,1.);
  along=vec2(0.); strength=shown[int(whose)];
  if (strength<.004) return;
  // Stop short of the stars, so each stands free.
  float far=acos(clamp(dot(from,to),-1.,1.)), gap=min(.30,.013/far);
  vec3 p=normalize(mix(from,to,gap)), q=normalize(mix(from,to,1.-gap));
  vec4 s=seen(p), e=seen(q);
  if (s.w<.4 || e.w<.4) return;
  vec2 way=normalize((e.xy/e.w-s.xy/s.w)*extent+1e-5), out_=vec2(-way.y,way.x);
  int k=gl_VertexID;
  float side=k%2==0 ? -1. : 1., wide=2.6*fine;
  vec4 at=k<2 ? s : e;
  vec3 d=k<2 ? p : q;
  gl_Position=at+vec4(out_*side*wide*2./extent*at.w,0.,0.);
  along=vec2(side*wide,fine);
  strength*=smoothstep(.0,.10,d.z)*(1.-farBy(d).a)*(1.-nearBy(d).a);
}`,`#version 300 es
precision mediump float;
in vec2 along;
in float strength;
uniform vec3 tone;
out vec4 color;
void main() {
  float x=abs(along.x)/along.y, light=(1.-smoothstep(.25,1.05,x))+.22*exp(-x*1.1);
  color=vec4(tone*light*strength,.18*light*strength);
}`];
const lettered = place => [`#version 300 es
precision highp float;
layout(location=0) in vec3 at;
uniform mat3 over;
uniform float shown[88], tall;
uniform vec4 cells;
out vec2 uv;
out float strength;
${lens}
void main() {
  vec3 d=normalize(over*at);
  gl_Position=vec4(2.,2.,2.,1.);
  strength=shown[gl_InstanceID]*smoothstep(.06,.16,d.z);
  vec2 corner=vec2(gl_VertexID%2,gl_VertexID/2);
  uv=(vec2(mod(float(gl_InstanceID),cells.x),floor(float(gl_InstanceID)/cells.x))+vec2(corner.x,1.-corner.y))/cells.xy;
  if (strength<.01) return;
  vec4 p=seen(d);
  if (p.w<=.4) return;
  // Names hang a third nearer than the box, whose walls slant away from them and would cut off an end.
  if (boxHalf.x>0.) p.z-=.054;
  gl_Position=p+vec4((corner*2.-1.)*vec2(cells.z/cells.w,1.)*tall/extent*p.w,0.,0.);
}`,`#version 300 es
precision mediump float;
in vec2 uv;
in float strength;
uniform sampler2D names;
uniform vec3 tone;
out vec4 color;
void main() {
  float ink=texture(names,uv).r;
  color=vec4(mix(tone,vec3(1.),.45)*ink*strength,.12*ink*strength);
}`];

const across = 6, cell = [340,48];
// The names of the constellations, lettered once on one sheet.
function sheetOf(figures) {
  const sheet = Object.assign(document.createElement("canvas"),{ width:across*cell[0], height:Math.ceil(figures.length/across)*cell[1] }), pen = sheet.getContext("2d");
  pen.fillStyle = "#000"; pen.fillRect(0,0,sheet.width,sheet.height);
  pen.fillStyle = "#fff"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.font = "500 30px Newsreader, Georgia, 'Times New Roman', serif";
  if ("letterSpacing" in pen) pen.letterSpacing = "4px";
  figures.forEach(({ name },k) => pen.fillText(name,(k%across+.5)*cell[0],(Math.floor(k/across)+.52)*cell[1],cell[0]-14));
  return sheet;
}

// One that never ends is given up after half a minute, so that the next visit asks again.
export async function fetched(name, kind, signal) {
  const stop = new AbortController(), end = () => stop.abort(), late = setTimeout(end,30000);
  signal.addEventListener("abort",end);
  try {
    signal.throwIfAborted();
    const answer = await fetch(new URL(name,import.meta.url),{ signal:stop.signal });
    if (!answer.ok) throw Error("The sky did not load");
    return await answer[kind]();
  } finally {
    clearTimeout(late);
    signal.removeEventListener("abort",end);
  }
}
const files = { stars:"firmament/stars.bin", faint:"firmament/faint.bin", figures:"firmament/figures.json", galaxy:"firmament/galaxy.webp", small:"firmament/galaxy-small.webp",
  observatory:"firmament/observatory.webp", airfield:"firmament/airfield.webp", grove:"firmament/grove.webp", fjord:"firmament/fjord.webp", metropolis:"firmament/metropolis.webp",
  lattice:"firmament/lattice.webp", garden:"firmament/garden.webp", oldtown:"firmament/oldtown.webp", forecourt:"firmament/forecourt.webp", highland:"firmament/highland.webp", overhead:"firmament/skylight.webp" };

// Draws the night for one context. What a room needs is fetched the first time somebody goes there.
export function skyPass(gl) {
  // Its downloads belong to the whole visit, not to the request that opened the first room: that may be called off.
  const visit = new AbortController(), { signal } = visit;
  const pictures = {}, made = {}, passes = {};
  let stars, faint, dust, figures, shown, lettering, wanted;
  const kept = {};
  const once = (key, get) => kept[key] ??= get().catch(error => { kept[key] = undefined; throw error; });
  async function picture(name) {
    const blob = await fetched(files[name],"blob",signal);
    // Decoded off the page's own thread where the browser can.
    if (self.createImageBitmap) return createImageBitmap(blob,{ premultiplyAlpha:"premultiply" });
    const image = new Image(), url = URL.createObjectURL(blob);
    image.src = url;
    await image.decode().finally(() => URL.revokeObjectURL(url));
    return image;
  }
  function texture(unit, source) {
    gl.activeTexture(gl.TEXTURE0+unit);
    const own = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,own);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    source.close?.();
    gl.activeTexture(gl.TEXTURE0);
    return own;
  }
  function points({ n, at, look }) {
    const own = gl.createVertexArray(), before = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    gl.bindVertexArray(own);
    [[at,3],[look,2]].forEach(([data,size],k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k,size,gl.FLOAT,false,0,0);
    });
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,before);
    return { own, n };
  }
  function drawn({ figures:list }, { at }) {
    const own = gl.createVertexArray(), names = gl.createVertexArray(), before = gl.getParameter(gl.ARRAY_BUFFER_BINDING), data = [], middles = [];
    const star = k => [at[3*k],at[3*k+1],at[3*k+2]];
    list.forEach((figure,k) => { for (const [a,b] of figure.lines) data.push(...star(a),...star(b),k); middles.push(...figure.at); });
    gl.bindVertexArray(own);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    [[3,0],[3,12],[1,24]].forEach(([size,from],k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,28,from); gl.vertexAttribDivisor(k,1); });
    gl.bindVertexArray(names);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(middles),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0); gl.vertexAttribDivisor(0,1);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,before);
    return { list, own, names, lines:data.length/7 };
  }
  // Stars beyond any catalogue, strewn as thick as the Milky Way is bright. Always the same ones.
  function strewn(source) {
    const w = 720, h = 192, sheet = Object.assign(document.createElement("canvas"),{ width:w, height:h }), pen = sheet.getContext("2d",{ willReadFrequently:true });
    pen.drawImage(source,0,0,w,h);
    const { data } = pen.getImageData(0,0,w,h), at = [], look = [];
    let seed = 7919;
    const random = () => (seed = seed*16807%2147483647)/2147483647;
    for (let tries=0;tries<260000 && look.length<96000;tries++) {
      const u = random(), v = random(), i = 4*((v*h|0)*w+(u*w|0)), bright = (data[i]+data[i+1]+data[i+2])/765, l = (.5-u)*tau, b = (.5-v)*96*degree;
      if (random()>.015+1.25*bright**1.35) continue;
      const g = [cos(b)*cos(l),cos(b)*sin(l),sin(b)];
      for (let k=0;k<3;k++) at.push(galactic[k]*g[0]+galactic[3+k]*g[1]+galactic[6+k]*g[2]);
      look.push(8.1+2.*random()**.6,data[i]>data[i+2] ? .7+.7*random() : -.1+.7*random());
    }
    return points({ n:look.length/2, at:new Float32Array(at), look:new Float32Array(look) });
  }
  // Everything the sky over this room is made of.
  async function prepare(room) {
    if (room!=="skylight") return whole(room);
    await once("overhead",async () => {
      const view = await picture("overhead");
      if (gl.isContextLost()) return;
      const made = texture(overheadUnit,view);
      gl.activeTexture(gl.TEXTURE0+overheadUnit);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
      gl.activeTexture(gl.TEXTURE0);
      return made;
    });
  }
  async function whole(room) {
    const place = places[room];
    if (!place) return;
    wanted = room;
    const [bytes,told,view,milk] = await Promise.all([once("stars",() => fetched(files.stars,"arrayBuffer",signal)),once("figures",() => fetched(files.figures,"json",signal)),
      made[place.vista] ? null : picture(place.vista), place.river ? once(place.faint ? "galaxy" : "small",async () => texture(galaxyUnit,await (async () => { const p = await picture(place.faint ? "galaxy" : "small"); if (place.faint) dust = strewn(p); return p; })())) : null]);
    if (gl.isContextLost()) return;
    if (!stars) {
      const list = unpacked(bytes);
      stars = points(list);
      figures = drawn(told,list);
      shown = new Float32Array(figures.list.length);
      await document.fonts?.load("500 30px Newsreader").catch(() => {});
      lettering = texture(namesUnit,sheetOf(figures.list));
    }
    if (place.faint) faint ??= points(unpacked(await once("faint",() => fetched(files.faint,"arrayBuffer",signal))));
    // A room that was overtaken while its horizon was on the way leaves the next one's alone, and asks again when it is visited.
    if (view && wanted!==room) view.close?.();
    else if (view) {
      // One horizon at a time: the last one's picture goes back to the device.
      for (const name of Object.keys(made)) { gl.deleteTexture(made[name]); delete made[name]; }
      made[place.vista] = texture(vistaUnit,view);
    }
    pictures[room] = milk;
  }
  function programs(room) {
    return passes[room] ??= Object.fromEntries([["stars",starry],["lines",lined],["names",lettered]].map(([name,source]) => {
      const program = compile(gl,...source(places[room])), at = { program };
      for (const key of ["eye","stature","lift","scale","extent","boxAt","boxHalf","over","clockTime","night","fine","vista","vantage","pixel","drifting","shown","tone","tall","cells","names"]) at[key] = gl.getUniformLocation(program,key);
      return [name,at];
    }));
  }
  // Until a picture has come, nothing stands there.
  for (const unit of [vistaUnit,galaxyUnit,namesUnit,overheadUnit]) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  }
  gl.activeTexture(gl.TEXTURE0);
  const setting = { over:null, room:null, time:null };
  const over = (room, time) => { if (setting.room!==room || setting.time!==time) Object.assign(setting,{ room, time, over:skyOver(room,time) }); return setting.over; };
  const columns = m => [m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
  const drift = time => time*.00011;
  const angle = (zoom, w) => 2/(w*zoom[0]);
  // Which constellations are lit: how bright each one's lines are now, easing to what is asked.
  let last = null, focus = -1, gaze = 0, named = true;
  return {
    prepare,
    // The same for a sky that visitors only see ready painted.
    whole,
    close:() => visit.abort(),
    ready:room => !places[room] || !!(stars && made[places[room].vista]),
    get figures() { return figures?.list; },
    // Gives the room's own shader what its sky needs. at: the places of the uniforms.
    bind(at, room, { camera, zoom, w, time }) {
      if (!at.turned && !at.vista) return;
      gl.uniformMatrix3fv(at.turned,false,toGalaxy(over(room,time)));
      gl.uniform4f(at.vantage,camera[0],camera[1],camera[4],0);
      gl.uniform1f(at.pixel,angle(zoom,w));
      gl.uniform1f(at.drifting,drift(time));
      gl.uniform1i(at.vista,vistaUnit); gl.uniform1i(at.galaxy,galaxyUnit);
      if (pictures[room]) { gl.activeTexture(gl.TEXTURE0+galaxyUnit); gl.bindTexture(gl.TEXTURE_2D,pictures[room]); gl.activeTexture(gl.TEXTURE0); }
    },
    // The constellation in the middle of the picture, or nearest to a place on it (across and up, -1 to 1), if one is near.
    nearest(room, { camera, zoom, lift, time }, across = 0, up = 0, reach = .55) {
      if (!figures) return -1;
      const m = over(room,time), sight = [camera[2]+across/zoom[0]*camera[3],camera[3]-across/zoom[0]*camera[2],(up-lift)/zoom[1]], l = hypot(...sight);
      let best = -1, most = cos(reach);
      figures.list.forEach(({ at },k) => {
        const d = apply(m,at), near = (d[0]*sight[0]+d[1]*sight[1]+d[2]*sight[2])/l;
        if (d[2]>.12 && near>most) { most = near; best = k; }
      });
      return best;
    },
    // k: the constellation that is spoken of. up: from 0, looking ahead, to 1, looking up. names: whether they are written beside them.
    look(k, up, names = true) { focus = k; gaze = up; named = names; },
    // box: the middle and half the size of the box the sky is painted on, or nothing where it lies behind everything.
    draw(room, { camera, zoom, lift, w, h, time }, [middle,half] = [[0,0,0],[0,0,0]], still) {
      if (!stars) return;
      const { stars:dots, lines, names } = programs(room), place = places[room], m = columns(over(room,time)), fine = max(.8,min(3.2,min(w,h*1.4)/900));
      const dt = last===null ? 9 : max(0,min(.2,(performance.now()-last)/1000)), ease = still ? 1 : 1-Math.exp(-dt*3.2);
      last = performance.now();
      const common = at => {
        gl.useProgram(at.program);
        gl.uniform4f(at.eye,...camera.slice(0,4)); gl.uniform1f(at.stature,camera[4]); gl.uniform1f(at.lift,lift); gl.uniform2f(at.scale,...zoom); gl.uniform2f(at.extent,w,h);
        gl.uniform3f(at.boxAt,...middle); gl.uniform3f(at.boxHalf,...half); gl.uniformMatrix3fv(at.over,false,m);
        gl.uniform1f(at.clockTime,time); gl.uniform1f(at.fine,fine); gl.uniform1i(at.vista,vistaUnit); gl.uniform4f(at.vantage,camera[0],camera[1],camera[4],0);
        gl.uniform1f(at.pixel,angle(zoom,w)); gl.uniform1f(at.drifting,drift(time));
      };
      const before = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false);
      common(dots);
      gl.uniform1f(dots.night,place.night);
      for (const cloud of [stars,...(place.faint ? [faint,dust] : [])]) if (cloud) { gl.bindVertexArray(cloud.own); gl.drawArrays(gl.POINTS,0,cloud.n); }
      figures.list.forEach((_,k) => { shown[k] += ((k===focus ? .30+.70*gaze : .09+.23*gaze)-shown[k])*ease; });
      common(lines);
      gl.uniform1fv(lines.shown,shown); gl.uniform3f(lines.tone,...place.line);
      gl.bindVertexArray(figures.own);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,figures.lines);
      if (gaze>.02 && named) {
        common(names);
        gl.uniform1fv(names.shown,shown.map((v,k) => k===focus ? v : v*1.7)); gl.uniform3f(names.tone,...place.line);
        gl.uniform1f(names.tall,21*fine); gl.uniform4f(names.cells,across,Math.ceil(figures.list.length/across),...cell); gl.uniform1i(names.names,namesUnit);
        gl.bindVertexArray(figures.names);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,figures.list.length);
      }
      gl.bindVertexArray(null);
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER,before);
    }
  };
}
