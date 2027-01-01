import{portraitCard as ti}from"./field-guide.js?v=2f44c2ed67";import{returnable as ai,begin as Nt,compile as Za,sunlight as oi,waterLight as ii,swell as ni,movement as ri,frames as Yt,shadowPass as si,reefPass as li,finishPass as ci,netUnit as fi}from"./render-passes.js?v=fa2a073c27";import{compass as di}from"./compass.js?v=81f4cf0dfd";import{hasClock as ya,clockHands as xa}from"./clock.js?v=7834006b44";import{interior as hi,skyBox as mi,hallAdditions as ui,meshed as pi,gardenPath as wi,roomPath as vi}from"./rooms.js?v=0b3b85295d";import{shoal as yi,reefSources as xi,species as Ut,counts as Pt,reach as bi,casters as gi,firsts as Qa}from"./reef.js?v=7de4fbfb04";import{pond as ki,pondField as Ja,overWater as Mi,residents as Ei}from"./garden.js?v=333b90ebd8";import{bathysphere as eo,dome as Ti,lamps as Ht,signs as We,signSize as to,screenHigh as ao,curtainHigh as oo,arrival as zi,aquariumPath as Ai,clearSight as Ri,seatBy as Fi,onSeat as Si,standing as nt}from"./aquarium.js?v=0eebe71f5e";import{hung as pt}from"./bones.js?v=da2c8a875d";import{jellySources as Ii}from"./jellies.js?v=02430b80f8";import{skins as Li,skinSize as io}from"./skins.js?v=53ffe94bb7";import{glassPass as _i,glassSources as qi}from"./glass.js?v=95fc10c59d";import{chandelierPass as $i,chandelierSources as Ni,chandelierLight as Ui}from"./chandelier.js?v=934cb74b1c";import{creased as Pi,surfaces as Bi}from"./surfaces.js?v=76a735b4b6";import{paletteSource as Ci,librarySource as Di}from"./materials.js?v=60679eafae";import{sea as Gi,caustics as Oi,net as ba}from"./water.js?v=4099e10017";import{motesPass as ji,motesSources as Xi}from"./motes.js?v=43a4c645ec";import{paving as Wi,spoutBeat as Yi}from"./places.js?v=2b56a22585";import{acts as Se,begun as no,glowing as Hi,lasts as Kt,heads as Ki,runsOf as ro,parting as Vi}from"./exhibits.js?v=17ba77bcad";import{crowns as Zi}from"./flora.js?v=ea2b18a64e";import{wavePass as Qi}from"./waveroom.js?v=adcfad42eb";import{helm as Bt,helmPass as Ji,helmSources as en,helmLight as tn}from"./helm.js?v=9044750cf2";import{lift as ee,liftPass as an,liftSources as on,hoisted as nn,cabLight as rn,galleryLight as sn,byLift as ga,journey as ka}from"./lift.js?v=81a26c0151";import{pool as Ct,desk as Mt,keyboard as ln,hours as cn,wavePath as fn,waveSeat as dn,waveWay as hn,waterAhead as mn,ontoDesk as un,seatAhead as pn,onWaveSeat as wn,overlooks as vn,sees as Ma,lapsBy as yn,dripsBy as xn,dripAt as bn,drips as gn,bellAt as so}from"./poolroom.js?v=f24a9278a4";import{carried as kn,pigeonholes as Mn,letters as En,posted as Tn,post as lo,mailroomPath as zn,gate as co,wall as Et}from"./mailroom.js?v=3ef7cf515a";import{bays as wt,isGallery as Ea,hallPath as An,entrance as fo}from"./bays.js?v=5404a41852";import{lectern as Je,lecternLamp as Rn}from"./lectern.js?v=a0c78a6a78";import{vault as Fn}from"./ceiling.js?v=76fd143489";import{door as Ta,pivots as Sn,throughDoor as In}from"./landmarks.js?v=8dc741919d";import{fleet as Ln,heard as _n,tags as Tt,masts as Vt,mastHigh as qn,runways as he,taxiway as ke,gates as ho,terminal as rt,level as za,movers as $n}from"./airport.js?v=41571452c5";import{lightsPass as Nn,lightsSources as Un}from"./lights.js?v=24e0c5164f";import{croaks as mo,caller as Pn}from"./fauna.js?v=3ee9893613";import{windows as Zt,moonOver as uo,nightOver as po,firmament as Bn,skyPass as Cn,openAir as zt,places as Dn}from"./firmament.js?v=7488f4869f";import{gardenLife as Gn,gardenSources as On,visitors as Dt,feeding as jn,feedingLasts as Xn,pondLight as Wn,poolLight as Yn}from"./pond.js?v=58ca5238f0";const wo=.07,Hn=`#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 smoothed;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform vec4 dial;
// How far the horizon is raised above the middle of the picture.
uniform float lift;
out vec3 world, soft;
out vec2 uv;
flat out int material;
out float phase;
// The depth pass must land every triangle exactly where the shaded pass does.
invariant gl_Position;
${ri}
#if hall==8
${kn}
#endif
#if hall<0
${nn}
#endif
void main() {
  uv = vec2(0.);
  soft = vec3(0.);
  material = int(point.w);
  // The fraction of a material says where along its trace, or in which cycle, a vertex sits.
  phase = fract(point.w);
  // Material 16 only casts the kelp's shadow; the animated kelp is drawn with the animals.
  if (material == 16) {
    world = vec3(0.);
    gl_Position = vec4(2.,2.,2.,1.);
    return;
  }
  if (dial.w > 0.) {
    // A dial faces the centre: dial holds the middle of it and its breadth.
    uv = vec2(gl_VertexID % 2, gl_VertexID / 2);
    vec2 bay = normalize(dial.xy);
    world = vec3(dial.xy + vec2(bay.y,-bay.x)*(uv.x-.5)*dial.w, dial.z+(.5-uv.y)*dial.w);
    material = 7;
  } else {
    world = moved(point.xyz * .001, point.w);
#if hall==8
    if (material==34 || material==35) world = delivered(point.xyz*.001,point.w);
#endif
#if hall<0
    // The lift's cab, its doors and its dial (lift.js). From 256 on are the library's materials (materials.js).
    if (material>31 && material<256) { world = hoisted(world,material>>5); material &= 31; }
#endif
    // What an exhibit has moved is lit by its faces: its smooth normals describe it at rest.
    if (distance(world,point.xyz*.001)<1e-4) soft = smoothed.xyz;
#if hall==1
    // An airliner is stiff: its normals turn with it.
    if (phase==${Tt[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${Tt[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${Tt[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,Kn=`#version 300 es
#define PLAIN (part<=0)
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${Ht.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*$n}];
#endif
${oi}
${ii}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${ni}
${no}
${Hi}
${Wn}
#if hall==7 && PLAIN
${Zi}
#endif
#if part==3
${Fn}
#endif
#if hall==8
${Mn}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${Et.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${co.map(t=>t.toFixed(2)).join(",")})-p;
  float far=dot(to,to);
  sum+=vec3(1.,.70,.56)*(.35+.65*max(0.,dot(n,to*inversesqrt(far))))*8.5/(5.+far);
  to=lampAt-p; far=dot(to,to);
  // The green shade lets the light out below it alone.
  sum+=vec3(1.,.80,.46)*(.3+.7*max(0.,dot(n,to*inversesqrt(far))))*2.4/(.22+far)*smoothstep(-.02,.10,to.z);
  return sum;
}
#endif
#if hall==6
uniform sampler2D grown, lettering;
${Gi}
${Ui}
// The halls are lit by the sea: whatever window a surface can see, and the sconces between them.
vec3 indoors(vec3 p, vec3 n, float up) {
  vec3 sum=vec3(.105,.125,.195)+vec3(.03,.06,.08)*up;
  vec3 to=vec3(0.);
  float open=0.;
  if (p.x>14.2) { to=vec3(14.,clamp(p.y,.8,15.2),clamp(p.z,.4,4.4))-p; open=1.; }
  else if (abs(p.x)<6.8) {
    if (p.y<.4) to=vec3(clamp(p.x,-6.3,6.3),0.,clamp(p.z,.3,6.3))-p;
    else if (p.y>15.6) to=vec3(clamp(p.x,-6.3,6.3),16.,clamp(p.z,.3,4.8))-p;
    // In the tunnel and the dome the water is all round and brightest overhead.
    if (p.y>.1 && p.y<15.9) sum+=vec3(.10,.44,.56)*(.35+.85*up)+fromChandelier(p,n); else open=1.;
  } else {
    // Each passage is lit by the small tank in its wall.
    to=vec3(clamp(p.x,7.7,12.8),p.y<8. ? -3. : 19.,1.7)-p; open=.55;
  }
  if (open>0.) {
    float d=dot(to,to), facing=max(0.,dot(n,to*inversesqrt(d+1e-4)));
    sum+=open*vec3(.15,.62,.80)*(.16+.95*facing)/(.75+.105*d);
    // The surface of the tank throws its net of light through the glass, softer the further it falls.
    vec2 q=abs(n.z)>.6 ? p.xy : abs(n.x)>abs(n.y) ? p.yz : p.xz;
    float net=lightNet(q*.17+vec2(.13,.07)*p.z,clockTime*.8,1.2+.16*sqrt(d));
    sum+=open*vec3(.20,.74,.84)*net*net*1.9/(1.+.055*d)*(.35+.65*max(facing,.6*abs(n.z)));
  }
  if (p.y>16.2 && abs(p.x)<6.6) {
    // A lamp hidden over the north gallery washes down its far wall, the ammonite on it and the signs beside it.
    vec3 v=vec3(clamp(p.x,-2.2,2.2),20.75,4.9)-p;
    float d=dot(v,v);
    sum+=vec3(1.,.74,.50)*max(0.,dot(n,v*inversesqrt(d)))*3.6/(1.6+d);
  }
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Ht.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
  for (int i=0;i<LAMPS;i++) {
    // The light stands a hand's breadth off its wall, so the wall itself glows round it.
    vec3 v=lamps[i]-p+n*.22;
    float d=dot(v,v);
    if (d<30.) sum+=vec3(1.,.63,.34)*(.20+.80*max(0.,dot(n,v*inversesqrt(d))))*.92/(.34+d)*(1.-d/30.);
  }
  return sum;
}
// What a polished thing in the halls mirrors: the lit window its reflection passes through, soft at the
// edges, the lamps, and otherwise the dark blue of the walls.
float pane(vec2 q, vec4 w) { vec2 e=smoothstep(vec2(-.25),vec2(.25),q-w.xz)*smoothstep(vec2(-.25),vec2(.25),w.yw-q); return e.x*e.y; }
vec3 indoorsSeen(vec3 p, vec3 d) {
  vec3 dark=mix(vec3(.022,.034,.075),vec3(.045,.085,.16),smoothstep(-.5,.6,d.z)), sea=vec3(0.);
  float open=0., high=0.;
  if (abs(p.x)<3.1 && p.y>-.2 && p.y<16.2) { open=1.; high=2.+7.*max(0.,d.z); }
  else {
    float t=p.x>14.2 ? (14.-p.x)/min(d.x,-1e-3) : p.y<.4 ? -p.y/max(d.y,1e-3) : (16.-p.y)/min(d.y,-1e-3);
    bool ahead=p.x>14.2 ? d.x<0. : p.y<.4 ? d.y>0. : d.y<0.;
    vec3 at=p+d*t;
    if (ahead && t>0. && t<40.) {
      if (p.x>14.2) open=max(max(pane(at.yz,vec4(.8,5.2,.3,4.5)),pane(at.yz,vec4(5.8,10.2,.3,4.5))),pane(at.yz,vec4(10.8,15.2,.3,4.5)));
      else if (abs(p.x)<6.9) open=pane(at.xz,vec4(-6.4,6.4,.26,p.y<.4 ? 6.34 : 4.9));
      else open=pane(at.xz,vec4(7.6,12.9,.72,2.5));
      high=at.z+6.*max(0.,d.z);
    }
  }
  sea=mix(vec3(.02,.16,.26),vec3(.30,.88,1.),smoothstep(-.5,7.5,high));
  vec3 sum=mix(dark,sea,open);
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Ht.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
  for (int i=0;i<LAMPS;i++) {
    vec3 v=lamps[i]-p;
    sum+=vec3(1.,.66,.30)*smoothstep(.955,.998,dot(d,normalize(v)))/(1.+.08*dot(v,v));
  }
  return sum;
}
// Lines of a lattice an even distance apart, w metres broad, that melt into their mean when too fine to see.
float ruled(float x, float w) { float e=fwidth(x)*.75+1e-5, d=abs(fract(x)-.5); return mix(smoothstep(.5-w-e,.5-w+e,d),2.*w,smoothstep(.25,.6,e)); }
#endif
// Where each koi's shadow lies on the pond's floor: its middle, then its heading over its length.
uniform vec4 koi[26];
// Alpha is the light a surface gives off, which the finishing pass turns into glow.
// In the aquarium's cached reef it is instead how far a face looks up.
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
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 a=i.xy+i.z*vec2(37.,17.), b=a+vec2(37.,17.);
  vec4 near=vec4(hash(a),hash(a+vec2(1,0)),hash(a+vec2(0,1)),hash(a+vec2(1)));
  vec4 far=vec4(hash(b),hash(b+vec2(1,0)),hash(b+vec2(0,1)),hash(b+vec2(1)));
  vec4 v=mix(near,far,f.z);
  vec2 w=mix(v.xz,v.yw,f.x);
  return mix(w.x,w.y,f.y);
}
${Bi}
#if hall<0 && PLAIN
${Di}
#endif
float cloud(vec3 p) {
  return .53*noise3(p)+.27*noise3(p*2.03+7.1)+.13*noise3(p*4.1+3.7)+.07*noise3(p*8.3+1.9);
}
// The night outside, in the rooms that are open to it (firmament.js).
//firmament
#if hall==7 && SKY
${Yn}
#endif
// Joints between paving slabs in running bond, one pixel wide at any distance, and each slab's shade.
vec2 paving(vec2 p, vec2 size) {
  vec2 g=p/size;
  g.x+=.5*mod(floor(g.y),2.);
  vec2 edge=(.5-abs(fract(g)-.5))*size, w=fwidth(p)*.7+.006;
  float joint=max(1.-smoothstep(0.,w.x,edge.x),1.-smoothstep(0.,w.y,edge.y))*min(1.,.014/max(w.x,w.y)+.25);
  return vec2(joint,hash(floor(g)+17.));
}
// A light runs forward along a trace: a bright head and a short fading wake.
float comet(float at, float speed, float heads) {
  float behind=fract(clockTime*speed-at*heads);
  return exp(-behind*46./heads)+.6*smoothstep(.994,1.,behind);
}
void main() {
  vec3 n = normalize(cross(dFdx(world),dFdy(world))), flatFace = n;
  float dist = length(world.xy-eye.xy);
#if PLAIN && (hall==0 || hall==4)
  // What the depth pass left out may not show either.
  if (undrawn(world,phase,material)) discard;
#endif
  if (material == 7) {
    color = texture(medal,uv);
    return;
  }
  float az = atan(world.x,world.y);
#if SKY
  if (material == 6) {
    if (hall>=0) {
#if OPEN
      color=heavens(normalize(world-vec3(eye.xy,stature)));
#endif
      return;
    }
    float k = mod(floor(az/1.047198+.5),6.);
    float t = k*1.047198;
    // Each bay is a window on the night over its own room. The picture hangs well behind the glass, so it slides past the
    // arch as one walks by; beyond its edge it runs on in reverse.
    vec3 ray=world-vec3(eye.xy,stature);
    vec2 across=vec2(cos(t),-sin(t)), out_=vec2(sin(t),cos(t));
    ray/=max(.18,dot(ray.xy,out_));
    vec2 p=vec2(dot(world.xy,across)+dot(ray.xy,across)*${Zt.behind.toFixed(2)},world.z+ray.z*${Zt.behind.toFixed(2)}-(${Zt.low.toFixed(2)}))/${Zt.size.toFixed(2)}+vec2(.5,0.);
    p.y=1.-p.y;
    vec2 q=.003+.994*(1.-abs(1.-mod(p+2.,2.))), side=1./vec2(3,2);
    vec3 view=textureGrad(paintings,(q+vec2(mod(k,3.),floor(k/3.)))*side,dFdx(p)*side,dFdy(p)*side).rgb;
    color=vec4(view,.30*smoothstep(.66,1.,max(view.r,view.g)));
    return;
  }
  if (material==9) {
    // The reef composite redraws open water every frame from this marker.
    // The reef's composite draws open water, every frame (render-passes.js).
    color = vec4(0.);
    return;
  }
#if hall==3
  if(material==11 && hall==3) {
    // Analytic gradient of the two model wave fields in rooms.js, moving with them.
    vec3 k=swell(world.xy);
    float passing=train(world.y).y*landing(world.xy);
    float a=cos(k.x), b=sin(k.y), c=cos(k.z);
    vec2 slope=hush()*(1.-.8*shelter(world.xy))*vec2(1.08*a-.24*b+.38*c,.378*a-.72*b-.38*c)+vec2(0.,passing);
    slope*=mix(.3,1.,clearOf(world.xy));
    // The same three fine ripples as the wave room, on the normal only. Fade them
    // with distance and pixel footprint so the far ridges don't sparkle in motion.
    vec2 p=world.xy;
    float t=clockTime, footprint=max(length(dFdx(p)),length(dFdy(p)));
    float fine=exp(-dist*.085)*(1.-smoothstep(.045,.20,footprint));
    vec2 smallWave=.020*vec2(.62,.78)*cos(dot(p,vec2(.62,.78))*5.3-t*2.1)
                  +.017*vec2(-.83,.55)*cos(dot(p,vec2(-.83,.55))*8.1+t*2.7+1.3)
                  +.012*vec2(.97,-.2)*cos(dot(p,vec2(.97,-.2))*12.7-t*3.4+4.);
    vec2 q=p*.27+slope*.035;
    float h=lightNet(q,t,1.4);
    vec2 ripple=vec2(lightNet(q+vec2(.02,0.),t,1.4),lightNet(q+vec2(0.,.02),t,1.4))-h;
    // Break up the reflected moon along the moving faces, especially right by the pier.
    vec2 flow=p*vec2(.46,1.02)+slope*.09+vec2(-.037,.08)*t;
    vec2 grain=texture(grains,flow).rg-.5;
    vec3 n=normalize(vec3(-slope+fine*(.31*grain-2.6*smallWave-.21*ripple),1.));
    vec3 ray=normalize(vec3(eye.xy,stature)-world);
    float toward=dot(n,ray);
    float grazing=1.-clamp(abs(toward),0.,1.);
    float fresnel=(.02+.98*pow(grazing,5.))*smoothstep(-.4,.12,toward);

    // Look a short way into the swell. Refraction bends the moving net of
    // light through the crests without introducing a tiled pool floor.
    vec3 through=refract(-ray,n,.7502);
    float high=smoothstep(-.9,1.05,world.z);
    vec2 uv=p+through.xy*mix(.84,.26,high);
    float netLight=caustic(uv*1.14+slope*.10,t*.65);
    vec3 base=mix(vec3(.010,.085,.17),vec3(.022,.42,.49),high);
    base+=vec3(.10,.46,.38)*smoothstep(.2,1.,world.z)*pow(max(0.,-dot(normalize(vec3(slope,0.)+1e-4),ray)),2.)*.6;
    base+=vec3(.12,.44,.42)*(.27*netLight*netLight+.22*netLight)*(.45+.55*high);

    // Reflect this hall's own sky: its aurora, moon and mountains. A steep face can turn the ray
    // back into the next wave; there the water stays teal instead of mirroring sky.
    vec3 r=reflect(-ray,n);
    float skyWeight=smoothstep(-.04,.23,r.z);
    base+=vec3(.14,.29,.36)*grazing*grazing*smoothstep(-.5,.1,toward);
    if(skyWeight>0.) {
      folds=6;
      vec3 sky=heavens(normalize(vec3(r.xy,max(r.z,.012)))).rgb;
      base=mix(base,sky,(.085+.48*fresnel)*skyWeight);
    }
    const vec3 moon=${uo(3)};
    float gleam=clamp(dot(r,moon),0.,1.);
    float sun=.32*pow(gleam,24.)+.83*pow(gleam,112.);
    float crest=smoothstep(.62,1.05,world.z+.25*ripple.x+.34*grain.x);
    // Break the foam into thin branching strands pulled along the crest.
    float lace=lightNet(flow*.58+grain*.08,t*.82,0.);
    float foam=crest*(.32+.68*smoothstep(.19,.72,h+netLight*.4+grain.y+lace*.65));
    foam+=.28*smoothstep(.32,.82,world.z)*smoothstep(.34,.67,lace)*fine;
    base=mix(base,vec3(.80,.97,.95),foam*.86);
    base+=vec3(1.,.84,.48)*sun;
    // The nearest post on each side of the pier casts a small amber reflection.
    vec3 lamp=vec3(1.74*sign(p.x),clamp(floor(p.y+.5),-6.,5.),.85)-world;
    float range2=dot(lamp,lamp);
    float glint=clamp(dot(r,lamp)*inversesqrt(max(.001,range2)),0.,1.);
    base+=vec3(.92,.52,.14)*(.055+.58*pow(glint,24.)*(1.-smoothstep(.27,.5,abs(lamp.y))))*(1.-smoothstep(.25,4.,range2));
    vec3 rgb=mix(base,vec3(.06,.24,.30),smoothstep(6.,20.,dist)*.6);
    color=vec4(pixelate(rgb),.5*sun);
    return;
  }
#endif
#if hall==7
  if(material==11) {
    // Garden pools: a pebbled bed seen through moving water, and the painted night on top of it.
    color=vec4(pixelate(pool(world,vec3(eye.xy,stature),lit(vec3(0,0,1)),clockTime)),0.);
    return;
  }
#endif
#if hall==7
  if (material==25) {
    // The koi pond's surface, laid over what swims below it: clear underfoot, a mirror far off.
    vec3 ray=normalize(world-vec3(eye.xy,stature));
    vec2 slope=stir(world.xy,length(world.xy-eye.xy),clockTime)+ripples(world.xy,clockTime)*.17;
    vec3 wave=normalize(vec3(-slope,1.));
    float facing=.02+.98*pow(1.-clamp(-dot(ray,wave),0.,1.),4.);
    vec3 mirror=heavens(reflect(ray,wave)).rgb;
    float moon=pow(max(0.,dot(reflect(ray,wave),${uo(7)})),140.)*lit(vec3(0,0,1));
    // The falls whiten the water where they land, in cells that open and drift away.
    float d=length(world.xy-vec2(3.62,18.42)), cells=lightNet(world.xy*.52-vec2(.06,-.09)*clockTime,clockTime*3.,.6);
    float foam=smoothstep(.10,.62,cells+.9*exp(-d*2.6)-.25)*exp(-1.55*max(0.,d-.25));
    color=vec4(pixelate(mirror*1.05+vec3(1.,.88,.66)*moon+foam*vec3(.72,.86,.86)),clamp(.05+.90*facing+moon*.6+foam*.75,0.,.95));
    return;
  }
#endif
#endif
#if part==3
  // The hall's painted ceiling, seen through its flat lid.
  vec4 night=nightVault(world,normalize(world-vec3(eye.xy,stature)));
  color=vec4(pixelate(night.rgb),night.a);
#elif part==2
  color=vec4(0.);
#else
  ${Ci}
  // Lay the stone along the face it is cut into, so fluting and steps keep its scale.
  vec3 side=abs(n);
  // Round things are lit as round, facing whichever way their triangle does.
  if (dot(soft,soft)>.2) {
    vec3 s=normalize(soft)*sign(dot(soft,flatFace)+1e-6);
    if (dot(s,flatFace)>.3) n=s;
  }
  vec2 p=side.z>max(side.x,side.y) ? world.xy : side.x>side.y ? world.yz+3.1 : world.xz+7.7;
#if hall<0 && PLAIN
  if (material>=256) {
    // The plinths are turned (hallwork.js): they are lit as round though they are built of flats, and their grain runs
    // round them. It closes at the back, toward the mural.
    float bay=round(atan(world.x,world.y)/1.0471976)*1.0471976;
    vec2 front=-vec2(sin(bay),cos(bay)), away=world.xy+5.4*front;
    if (dot(away,away)<2.6) {
      n.xy=normalize(away+1e-6)*length(n.xy)*sign(dot(away,n.xy));
      if (side.z<.9) p=vec2(1.25*atan(front.x*away.y-front.y*away.x,dot(front,away)),world.z)+2.3*float(int(round(bay*3.)));
    }
  }
#endif
  // Snap the grain to 11 mm texels, but filter it by the smooth coordinate: derivatives of
  // the snapped one are zero or huge, which turned every distant floor to static.
  vec2 texel=floor(p*88.)/88.*.21, right=dFdx(p)*.21, down=dFdy(p)*.21;
  vec4 grain=textureGrad(grains,texel,right,down);
  float wide=sqrt(max(dot(right,right),dot(down,down)))/.21;
  vec3 base=palette[material<256 ? material : 0];
  float glow=0.;
  // What a highlight does here: how tight it is, and how strong. Brass mirrors the room as well.
  bool metal=material==0;
  vec2 sheen=metal ? vec2(48.,.82) : vec2(19.,.19);
#if PLAIN
  if(material<=3) {
    // Broad clouds with veins that break up, two scales deep. Brass keeps only a brushed grain.
    vec4 broad=textureGrad(grains,texel*.41+.3,right*.41,down*.41);
    base*=.94+.1*grain.b;
    if (material>0) {
      base*=.86+.28*broad.r;
      float vein=broad.a*.8+grain.a*.35*broad.g;
      base=mix(base,material==1 ? base*vec3(.60,.52,.56) : base+vec3(.17,.17,.19),vein*(material==1 ? .62 : .7));
      // Honed, not perfect: a slow unevenness that shows where light skims it, and veins cut a little proud.
      n=relief(n,side,p,.21,vec4(.35,0.,.25,.5),.42,wide);
    } else {
      // Brass: brushed along its length, darker where hands never reach, green in the damp.
      float worn=grain.r, pits=grain.b;
      n=relief(n,side,p,.9,vec4(0.,.2,.8,0.),.13,wide);
      base*=.78+.34*worn;
      base=mix(base,hall==6 ? vec3(.30,.33,.22) : vec3(.34,.24,.14),smoothstep(.58,.78,worn+.12*pits)*.45);
    }
    // The walked floors are laid stone, not one poured sheet.
    if (side.z>.9 && world.z<.03 && (material==1 || material==2) && hall!=5 && hall!=6 && hall!=3 && hall>=0) {
      vec2 slab=paving(world.xy,hall==7 ? vec2(1.17,.62) : vec2(1.5,1.));
      base*=(.88+.2*slab.y)*(1.-(material==1 ? .5 : .62)*slab.x);
    }
  }
  if(material==12) {
    // Planks: long fibres, a tone for each board.
    vec2 q=side.z>.9 ? (hall==3 ? p.yx : p) : p.yx;
    base*=.60+.42*noise(q*vec2(2.1,34.))+.22*noise(q*vec2(.7,9.));
    // Rings sweep round a knot, and the fibres stand up a little.
    float ring=sin((q.y*7.+1.6*noise(q*vec2(.55,2.6)))*9.);
    base*=.92+.12*ring;
    n=relief(n,side,p,.6,vec4(.1,.3,.6,0.),.38,wide);
  }
#endif
#if hall==1
  // Aircraft are painted metal: smooth, and a little grey with use.
  if (material==28) base*=.80+.05*grain.r;
  else
#endif
  if(material>=13) base*=.74+.40*grain.g;
#if hall<0 && PLAIN
  if (material>=256) {
    int id=material&15;
    base=quarried(id,(material-256)>>4,p,side,wide,n);
    metal=metals[id];
    sheen=finishes[id].yz;
  }
#endif
#if hall==7 && PLAIN
  if (material==31 || material==32) {
    // Two layers of flowers, or of maple leaves, over the shade between them, until they are too far off
    // to tell apart.
    // Laid along whichever of seven directions a face is nearest to, so none is drawn long.
    bool maple=material==32;
    vec3 a, b;
    faceAxes(side,a,b);
    if (dot(side,vec3(.57735))>max(side.x,max(side.y,side.z))) {
      vec3 d=sign(flatFace)*.57735;
      a=normalize(vec3(d.y,-d.x,0.)); b=cross(d,a);
      p=vec2(dot(world,a),dot(world,b))+d.xy*3.;
    }
    vec2 wide=fwidth(p)*6.4;
    float clear=1.-smoothstep(.32,1.,max(wide.x,wide.y)), drift=smoothstep(.25,.8,noise3(world*1.6));
    base=maple ? mix(vec3(.46,.045,.035),vec3(.90,.36,.07),drift) : mix(vec3(.90,.47,.60),vec3(1.,.76,.82),drift);
    base*=.72+.42*grain.g;
    if (clear>0.) {
      vec4 f=flowerAt(p,6.4,0.,maple);
      float under=0.;
      if (f.z<0.) { f=flowerAt(p,7.9,3.,maple); under=1.; }
      vec3 c=(maple ? vec3(.19,.025,.03) : vec3(.50,.15,.29))*(.6+.6*grain.g);
      if (f.z>=0.) {
        if (maple) {
          c=mix(mix(vec3(.50,.04,.035),vec3(.98,.46,.08),drift),vec3(1.,.70,.20),smoothstep(.72,1.,f.w))*(.72+.75*f.z);
          c*=.86+.14*smoothstep(.02,.05,abs(sin((atan(f.y,f.x)+f.w)*2.5))*f.z);
        } else {
          c=mix(vec3(.97,.55,.68),vec3(1.,.90,.92),smoothstep(.10,.50,f.z)*.75+.5*(f.w-.45));
          c=mix(c,vec3(.80,.13,.34),(1.-smoothstep(.05,.20,f.z)));
          c=mix(c,vec3(1.,.84,.42),step(.72,fract(atan(f.y,f.x)*1.432+f.w))*(1.-smoothstep(.0,.05,abs(f.z-.17))));
        }
        c*=(1.-.40*under)*(.86+.28*f.w);
        n=normalize(n+((a*f.x+b*f.y)*(maple ? .5 : 1.1)+(vec3(fract(f.w*7.13),fract(f.w*31.7),fract(f.w*91.3))-.5)*.75)*clear);
      }
      base=mix(base,c,clear);
    }
  }
#endif
#if hall==7 && !PLAIN
  if (material==23) {
    // Moss: deep cushions, with pale new growth on their crowns.
    float cushion=noise(world.xy*3.7), tuft=noise(world.xy*41.);
    base*=.55+.75*cushion+.45*tuft*tuft;
    base+=vec3(.10,.13,.02)*smoothstep(.62,.9,cushion);
    n=normalize(n+.55*vec3(noise(world.xy*9.)-.5,noise(world.xy*9.+5.)-.5,0.));
  }
  if (material==22) {
    // Raked pebbles, each its own tone.
    vec2 g=world.xy*9., cell=floor(g);
    float near=9., tone=0.;
    for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) {
      vec2 k=cell+vec2(i,j);
      float d=length(g-k-.5-(vec2(hash(k),hash(k+5.))-.5)*.7);
      if (d<near) { near=d; tone=hash(k+9.); }
    }
    base*=(.55+.75*tone)*(1.-.55*smoothstep(.30,.62,near));
  }
  if (material==29) {
    // Granite, pitted and flecked, with moss where it can settle.
    float pit=noise3(world*9.), fleck=noise3(world*43.);
    vec3 bump=vec3(noise3(world*9.+vec3(.4,0.,0.)),noise3(world*9.+vec3(0.,.4,0.)),noise3(world*9.+vec3(0.,0.,.4)))-pit;
    n=normalize(n-bump*1.7);
    base*=.62+.5*pit+.45*fleck*fleck;
    float moss=smoothstep(.35,.8,n.z)*smoothstep(.44,.62,cloud(world*2.6+3.));
    base=mix(base,vec3(.17,.30,.10)*(.6+.8*fleck),moss*.9);
  }
  if (material==30) base*=mix(vec3(.70,.44,.62),vec3(1.36,2.25,1.25),smoothstep(.25,.85,noise3(world*1.7)));
  if (material==24) {
    // Falling water: strands that stretch as they fall.
    float strand=noise(vec2(dot(world.xy,vec2(9.,-26.)),world.z*3.+clockTime*5.5));
    base=mix(vec3(.16,.44,.50),vec3(.93,.99,1.),smoothstep(.34,.72,strand+.25*noise(world.xy*40.+world.z*9.+clockTime*7.)));
  }
#endif
#if hall==6 && PLAIN
  bool jewel=inSmallTank(world), reef=jewel || submerged(world);
  if (reef && material!=9) {
    // Living colour, not enamel: each kind of coral has its own, paler where it grows.
    if (material==8) base=vec3(.98,.36,.46); else if (material==13) base=vec3(.98,.60,.50); else if (material==14) base=vec3(.34,.62,.30);
    else if (material==17) base=vec3(.60,.36,.50); else if (material==20) base=vec3(.16,.58,.66); else if (material==27) base=vec3(1.,.50,.20);
    else if (material==0) base=vec3(.95,.72,.24);
    base*=.80+.35*noise3(world*5.);
  }
  if (reef && (material==0 || material==8 || material==17 || material==20 || material==27 || material==13 || material==14)) {
    vec3 c=cups(p*(material==20 || material==27 ? 34. : 46.));
    float wide=max(fwidth(p.x),fwidth(p.y))*46., clear=1.-smoothstep(.35,1.1,wide);
    // A pale rim round each cup, a dark mouth, and the living tissue between.
    float mouth=(1.-smoothstep(.08,.20,c.x)), rim=smoothstep(.16,.26,c.x)*(1.-smoothstep(.30,.42,c.x));
    base*=mix(1.,.72+.35*c.z,clear);
    base=mix(base,base*.28,mouth*clear*.85);
    base+=(base*.55+vec3(.10,.09,.07))*rim*clear;
    n=pitted(n,world,46.,.8*clear);
  }
  if (reef && material==18) {
    // Shell: fine growth lines, ribbed and a little pearly.
    float line=.5+.5*sin(world.z*230.+6.*noise(world.xy*14.));
    base*=.80+.24*line;
  }
  if (reef && material==22) {
    // Brain coral: a maze grown by skins.js, wrapped over the dome. Ridges are pale, grooves deep green.
    vec2 q=abs(n.z)>.55 ? world.xy : vec2(atan(n.y,n.x)*.5,world.z);
    float maze=texture(grown,q*1.15).b, wide=max(fwidth(q.x),fwidth(q.y))*150.;
    maze=mix(maze,.5,smoothstep(.6,2.2,wide));
    base=mix(vec3(.10,.26,.15),vec3(.74,.66,.34),maze)*(.8+.3*noise(world.xy*3.+world.z));
    n=normalize(n+vec3(dFdx(maze),dFdy(maze),0.)*.35);
  }
  if (reef && (material==2 || material==3)) {
    // Living rock: crusts of pink and ochre algae over grey limestone, pitted at two scales.
    float crust=cloud(world*1.9), pit=noise3(world*11.), fine=noise3(world*34.);
    base=mix(vec3(.27,.25,.23),vec3(.52,.45,.35),smoothstep(.33,.62,crust));
    base=mix(base,vec3(.60,.25,.36),smoothstep(.55,.70,cloud(world*1.5+5.))*.72);
    base=mix(base,vec3(.30,.34,.13),smoothstep(.55,.70,cloud(world*1.2+11.))*.72);
    // Pits, grit and the cracks that worms and time have opened.
    float grit=noise3(world*83.), crack=1.-abs(2.*noise3(world*4.7+2.*crust)-1.);
    base*=(.50+.46*pit+.26*fine+.20*grit)*(1.-.55*smoothstep(.90,.985,crack));
    base+=vec3(.16,.13,.10)*smoothstep(.70,.92,fine*grit*1.6);
    n=pitted(pitted(n,world,11.,1.5),world,37.,.75);
  }
#else
  const bool reef=false;
#endif
  vec3 light=normalize(vec3(sunFrame.xy,1.));
  vec3 view=normalize(vec3(eye.xy,stature)-world);
#if hall==8 && GROUND
  if (material==36) {
    // Light pours down the wall from under its cornice and fades toward the counter.
    float wash=1.05*smoothstep(${(Et.low-1.2).toFixed(2)},${(Et.low+Et.rows*Et.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${Et.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${Tt[0]})<.002 || abs(phase-${Tt[1]})<.002 || abs(phase-${Tt[2]})<.002, tarmac=world.z<${(za+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(ke.x-ke.half-.25).toFixed(2)})*step(q.y,${rt.y.toFixed(2)}), way=(1.-smoothstep(${ke.half.toFixed(2)}+.25,${ke.half.toFixed(2)}+.25+aw,abs(ax-(${ke.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(he.east.half+.3).toFixed(2)},${(he.east.half+.3).toFixed(2)}+aw,abs(ax-(${he.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${ke.x.toFixed(2)},ax);
    vec2 slab=paving(q,vec2(1.9,1.9));
    float worn=cloud(vec3(q*.55,1.)), wetness=smoothstep(.42,.66,cloud(vec3(q*vec2(.8,.35),7.)));
    vec3 grass=vec3(.018,.044,.034)*(.6+.9*noise(q*vec2(9.,5.))), asphalt=vec3(.050,.056,.074)*(.75+.55*worn), concrete=vec3(.120,.124,.140)*(.82+.26*slab.y)*(1.-.45*slab.x)*(.85+.3*worn);
    base=mix(grass,asphalt,max(way,max(strip,yard)));
    base=mix(base,concrete,apron);
    // Rubber, where the wheels come down.
    if (q.x>0.) base*=1.-.45*strip*smoothstep(${(he.east.to-14).toFixed(1)},${(he.east.to-7).toFixed(1)},q.y)*(1.-smoothstep(${(he.east.to-5).toFixed(1)},${(he.east.to-1).toFixed(1)},q.y))*(1.-smoothstep(.35,.75,abs(abs(ax-(${he.east.x.toFixed(2)}))-.45)));
    // Paint: white on the runways, yellow for the way to a gate.
    float r=abs(ax-(${he.east.x.toFixed(2)})), white=0., yellow=0., top=q.x>0. ? ${he.east.to.toFixed(2)} : ${he.west.to.toFixed(2)};
    float within=step(${he.east.from.toFixed(2)},q.y)*step(q.y,top);
    white=within*(1.-smoothstep(.045,.045+aw,abs(r-2.12)));
    white=max(white,within*(1.-smoothstep(.055,.055+aw,r))*(1.-smoothstep(.30,.30+e.y,abs(fract(q.y/2.4)-.5)*1.)));
    float keys=(1.-smoothstep(.27,.27+aw/.52,abs(fract(r/.52)-.5)))*step(r,1.95)*step(.16,r);
    white=max(white,keys*max(step(top-2.1,q.y)*step(q.y,top-.35),step(${he.east.from.toFixed(2)}+.35,q.y)*step(q.y,${he.east.from.toFixed(2)}+2.1)));
    white=max(white,within*(1.-smoothstep(.30,.30+aw,abs(r-1.0)))*(1.-smoothstep(.75,.75+e.y,abs(q.y-top+6.))));
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${ke.x.toFixed(2)}))))*step(${ke.from.toFixed(2)},q.y)*step(q.y,${ke.to.toFixed(2)});
    ${ho.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${ke.x.toFixed(2)}));`).join(" ")}
    ${ho.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
    float scuff=.55+.45*smoothstep(.30,.55,noise(q*7.));
    base=mix(base,vec3(.62,.64,.66),white*scuff);
    base=mix(base,vec3(.72,.50,.10),yellow*scuff*.85*(1.-white));
    n=normalize(vec3((noise(q*1.7)-.5)*.05,(noise(q*1.7+9.)-.5)*.05,1.));
  }
#endif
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
  // On the airfield it is night: the moon is all that lights what the lamps do not.
  if(hall==1) { key=vec3(.60,.74,1.)*.72; ambient*=vec3(.50,.56,.72); }
  // Ease large pale floors below white, so the slabs and shadows keep their detail.
  float ease=material==1 && side.z>.9 ? .80 : 1.;
  vec3 rgb=base*(ambient+key*(.18+.83*shadow)*face)*ease;
  if (metal && hall!=6) {
    // Metal has no colour of its own but what it mirrors, tinted.
    vec3 seen=surroundings(reflect(-view,n));
    rgb=mix(rgb*.42,seen*mix(base*1.35,vec3(1.,.93,.80),fresnel*.6)*(.55+.55*shadow),.72);
  }
  rgb+=key*shadow*pow(spec,sheen.x)*sheen.y;
  rgb+=fresnel*mix(vec3(.075,.16,.22),key,.33)*.31;
  if(metal) rgb+=vec3(.10,.050,.012);
  // The sculpture in the middle of a study room lights what stands around it.
#if hall==0 || hall==2 || hall==4 || hall==5
  if (hall==0 || hall==2 || hall==4 || hall==5) {
    vec3 to=vec3(0.,hall==5 ? 4.5 : 2.42,2.2)-world;
    float far=dot(to,to);
    vec3 lamp=hall==2 ? vec3(1.,.56,.30) : hall==4 ? vec3(.25,.80,.85) : vec3(.22,.74,.95);
    rgb+=base*lamp*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*2.6/(1.+far);
    if (side.z>.9 && world.z<.03) {
      // Polished stone carries a soft reflection of it toward the visitor.
      vec3 mirror=reflect(-view,vec3(0.,0.,1.));
      vec3 hit=world+mirror*max(0.,(to.y)/max(mirror.y,.05));
      vec2 off=(hit.xz-vec2(0.,2.2))/vec2(1.5,1.1);
      rgb+=lamp*.20*exp(-dot(off,off))*step(world.y,2.4);
    }
  }
#endif
#if PLAIN
  float spike=0., rest=1.;
#if hall>=0
  // The hall's light comes through the door behind the visitor and falls along the floor.
  {
    const float front=hall==6 ? ${Ta.at(6).toFixed(2)} : ${Ta.at(0).toFixed(2)};
    vec3 to=vec3(0.,front-.6,1.5)-world;
    float far=dot(to,to), spread=abs(world.x)/max(.4,world.y-front+2.);
    rgb+=base*vec3(1.,.62,.30)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*(world.y>front ? 2.6*(1.-smoothstep(.25,.75,spread)) : 3.2)/(1.6+far);
  }
#endif
#if hall==8
  vec3 lamps_=lamplight(world,n);
  // Brass keeps its reflections and only warms to the lamps; everything else is lit by them.
  rgb=material==0 ? rgb*.80+vec3(.80,.56,.30)*min(lamps_,vec3(1.1))*.20 : mix(rgb,base*lamps_*ease,.62);
  if (material==34 || material==35) {
    // A letter is lit from both sides, so it reads whichever way it lies; its seal has the colour of its kind.
    int k=int(phase*${lo.length}.);
    vec4 how=mail[2*k+1];
    vec3 ink=inks[kindOf[k]];
    rgb=material==35 ? ink*(.62+.5*how.w) : base*(.62+.30*abs(n.z)+.12*n.x)+ink*how.w*.55;
    glow=.16+.5*how.w;
  }
  if (material==14) { rgb=vec3(.10,.42,.22)*(1.1+.5*max(0.,-n.y))+vec3(.5,.9,.5)*fresnel*.25; glow=.30; }
#endif
#if hall==0
  // The orrery's lamp lights its worlds on the side that faces it.
  {
    vec3 to=vec3(${Sn[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${Kt(2)});
  if (material==3 && world.z>.05) { rgb+=spike*vec3(1.05,.42,.36); glow=.75*spike; }
  // The nucleus of the great cell lights the cell from inside.
  {
    vec3 to=vec3(0.,7.6,6.5)-world;
    float far=dot(to,to);
    if (material==3) rgb+=base*vec3(2.2,.75,1.5)*(.3+.7*max(0.,dot(n,to*inversesqrt(far))))*2.2/(.6+far);
  }
#endif
  if(material==4 || material==5 || material==8) {
    rgb=base;
    glow=material==8 ? .15 : .55;
#if hall==8
    // The gate brightens as each letter passes through it.
    if (material==8 && abs(world.x)<.5 && abs(world.y-${co[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${lo.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
      reading=min(1.,reading);
      rgb=base*(.55+.35*n.z+.25*n.x)+vec3(.10,.12,.16)*fresnel+vec3(1.,.82,.80)*reading*.7;
      glow=.22+.7*reading;
    } else if (material!=8) { rgb=base*.92; glow=.7; }
#endif
    if (material==8 && (hall==0 || hall==4)) { rgb=phase>.5 ? vec3(1.,.88,.60) : vec3(.80,1.,1.); glow=1.; }
    else if (traced(world,phase,material) || (hall==2 && phase>0. && world.y>1.6 && abs(world.x)<1.9)) {
      // The trace is coloured by model time, and lights run along it in that order.
      vec3 early=hall==2 ? vec3(.86,.22,.42) : vec3(.13,.36,.86), late=hall==2 ? vec3(1.,.78,.38) : vec3(.42,.95,.95);
#if hall==0
      // The second path, a millionth of a unit away at the start.
      if (material==5) { early=vec3(.80,.43,.15); late=vec3(1.,.76,.36); }
#endif
      float head=comet(phase,.045,3.);
      vec3 body=mix(early,late,smoothstep(.05,.95,phase))*(.62+.12*n.z);
      rgb=body+vec3(1.,.96,.86)*min(1.,head)*.85;
      glow=.16+.84*min(1.,head);
#if hall==0 || hall==4
      // Set going, the trace is drawn again: brightest behind its bead, dimmer the longer ago.
      float on=acting(hall==0 ? ${Kt(0)} : ${Kt(4)}), at=drawing();
      float fresh=wake(phase,at,hall==0 ? 13. : 11.), hot=wake(phase,at,420.);
      vec3 tint=material==5 ? vec3(1.,.70,.28) : vec3(.36,.88,1.);
#if hall==4
      // The fold: where the path climbs off its disc and is thrown back.
      tint=mix(tint,vec3(1.,.70,.28),smoothstep(1.15,1.5,world.y));
#endif
      rgb=mix(rgb,body*(hall==4 ? .62 : .46)+tint*fresh*.9+hot,on);
      glow=mix(glow,.05+.75*fresh+.2*hot,on);
#else
      rgb=rgb*mix(1.,rest,.7)+vec3(1.,.62,.42)*burst(world.z+.30*(world.y+5.))*.8;
#endif
#if hall==1
    } else if (craft) {
      // Cabin windows.
      rgb=base*.95; glow=.30;
#endif
    } else if (hall==1 && phase>0. && world.z<.2) {
      // Approach lights chase toward the threshold, as on a real runway.
      float head=comet(phase,.42,1.);
      rgb=base*(.42+.75*head);
      glow=.12+.88*min(1.,head);
    } else if (hall==1 && phase>.5) {
      float head=comet((phase-.5)*2.,.09,1.);
      rgb=base*.62+vec3(1.,.95,.8)*min(1.,head)*.7;
      glow=.12+.88*min(1.,head);
    } else if (hall==5 && phase>0.) {
      // Each cell keeps the order the ant last turned it, so the highway is always written last.
      float head=comet(phase,.06,1.);
      // Started again, the newest tiles burn white where the ant has just been.
      if (since>=0.) head=1.6*acting(${Kt(5)})*wake(phase,since/${(Se[5].lasts-1).toFixed(1)},70.);
      rgb=mix(vec3(.30,.70,.78),vec3(1.,.74,.36),smoothstep(.86,.91,phase))*(.72+.2*n.z-.12*n.x)+vec3(.8,.9,.8)*min(1.,head)*.5;
      glow=.22+.7*min(1.,head);
    } else if (hall==4 && phase>0.) {
      float head=comet(phase,.07,2.);
      rgb=base*(.66+.5*head);
      glow=.18+.8*min(1.,head);
    } else if (hall==2) {
      // Spikes climb the fibres and fire their tips; the terminals along the path rise from shade.
      float fire=pow(.5+.5*sin(world.z*1.6-clockTime*1.9+world.y*.8+world.x*.35),6.);
      fire=max(fire*rest,spike);
      if (material==8) rgb=mix(vec3(.17,.03,.13),base,smoothstep(.02,world.z>1. ? .5 : .85,world.z))*(.62+.25*face+.35*fire);
      else rgb=base*(.62+.5*fire);
      glow=(material==8 ? .06 : .16)+.6*fire;
    } else if (hall==7) {
      // Petals and pollen only catch the light.
      { rgb=base*(ambient*1.12+key*(.22+.55*shadow)*(.4+.6*abs(dot(n,light)))); glow=0.; }
    } else if (hall==6) { if (reef) { rgb*=.8; glow=0.; } }
    else if (hall==1 && material==4) { rgb*=.80; glow=.22; }
  }
#endif
#if hall==6
  bool lamplit=!reef && (material==4 || material==5 || material==26 || material==34);
  if (reef) {
    // Sunlight fades and turns blue on its way down.
    rgb*=jewel ? vec3(.92,1.12,1.10)*(.40+.60*smoothstep(.5,2.5,world.z)) : (.16+daylight(world.z))*vec3(.98,.96,.92);
  } else if (!lamplit) {
    // The floors are dark terrazzo, flecked with shell, in slabs edged with pewter.
    if (side.z>.9 && world.z<.02 && material==2) {
      vec2 slab=paving(world.xy,vec2(1.6,1.6)), g=world.xy*27.+1.3*noise(world.xy*9.), cell=floor(g);
      float chip=hash(cell), fine=(1.-smoothstep(.3,1.2,max(fwidth(g.x),fwidth(g.y))));
      base=vec3(.055,.085,.13)*(.86+.28*slab.y);
      base=mix(base,mix(vec3(.72,.74,.70),vec3(.20,.62,.62),step(.5,fract(chip*17.))),step(.90,chip)*(1.-smoothstep(.2,.46,length(fract(g)-.5)))*fine*.26);
      base=mix(base,vec3(.24,.32,.40),slab.x*.55);
    }
    float shine=material==10 ? .34 : material==19 ? .22 : side.z>.9 ? .05 : .09;
    vec3 across, along;
    faceAxes(side,across,along);
    // Dark timber and plaster take the lantern light below and leave the ceiling to the sea.
    float gloom=mix(1.,.42,smoothstep(2.6,7.,world.z));
    if (material==2 && side.z<.5 && world.z<1.32 && world.z>.02) {
      // The halls wear glazed tiles to shoulder height, laid like scales, no two fired alike.
      if (world.z>1.27) { base=vec3(.050,.042,.045)*(.7+.5*grain.b); shine=.20; }
      else {
        vec4 tile=scales(p/.155);
        base=mix(vec3(.016,.040,.105),vec3(.026,.105,.185),tile.w*tile.w);
        base=mix(base,vec3(.42,.50,.56),step(.987,tile.w));
        base*=.84+.28*grain.r;
        n=normalize(flatFace+(across*tile.x+along*tile.y)*.34);
        base*=1.-.75*tile.z;
        shine=.50*(1.-tile.z);
      }
    } else if (material==2 && side.z<.5 && world.z>1.32 && abs(world.x)<6.6 && (world.y<.001 || world.y>15.999)) {
      // Above them, upright slats of charred cedar stand a finger apart before the wall.
      float u=dot(world,across)/.092, e=fwidth(u), q=fract(u)-.5, board=hash(vec2(floor(u),3.));
      float slat=1.-ruled(u,.17), clear=1.-smoothstep(.22,.7,e);
      base=mix(vec3(.014,.016,.026),vec3(.185,.130,.100)*(.70+.55*board+.35*noise(vec2(u*9.,world.z*1.6))),slat)*gloom;
      n=normalize(flatFace+across*q*1.5*clear*slat);
      shine=.10*slat;
    } else if (material==2 && side.z>.9 && world.z>2.2) {
      // Overhead run fine battens, with the dark between them.
      float u=(abs(world.x)<6.9 ? world.y : world.x>14. ? world.y : world.x)/.155;
      base=mix(vec3(.010,.012,.022),vec3(.095,.072,.066),1.-ruled(u,.26))*.8;
      shine=.04;
    } else if (material==2 && side.z<.5 && world.z>1.32) {
      // The passages and the gallery are plastered the blue of deep water, drawn smooth by hand.
      base=mix(vec3(.030,.052,.108),vec3(.046,.082,.150),cloud(world*vec3(.9,.9,2.6)))*(.9+.18*grain.r)*gloom;
      shine=.07;
    }
    if (material==35) { base=vec3(.30,.25,.21)*(.45+.75*noise(vec2(world.x*70.,world.z*3.))); shine=.14; }
    if (material==36) { base=vec3(.050,.040,.040)*(.62+.75*noise(vec2(dot(world,across)*46.,dot(world,along)*2.2)))*mix(1.,gloom,.6); shine=.12; }
    if (material==12) { base*=vec3(1.18,1.42,1.60); shine=.13; }
    if (material==29) { base=vec3(.20,.23,.27); shine=.30; }
    if (material==21) {
      // Indigo cloth, and one white crest across the three leaves: waves inside a ring.
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((oo[0]+oo[1])/2-.02).toFixed(3)});
      float d=length(q), e=fwidth(d)+.002, weave=.86+.14*sin(world.y*900.)*sin(world.z*900.);
      vec2 cell=vec2(fract(q.x/.17+.5*mod(floor(q.y/.055),2.))-.5,fract(q.y/.055)*.32);
      float ring=abs(fract(length(cell)*4.6)-.5), mark=(1.-smoothstep(.235,.235+e,d))*smoothstep(.16,.26,ring)*(1.-smoothstep(.02,.05,e));
      mark=max(mark,(1.-smoothstep(.012,.012+e,abs(d-.262))));
      base=mix(vec3(.022,.040,.135)*(.8+.4*cloud(world*3.)),vec3(.74,.70,.62),mark)*weave;
      shine=0.;
    }
    if (material==28) {
      // Each sign shows its own cell of the sheet they were drawn on.
      int which=int(phase*8.);
      const vec3 middle[${We.length}]=vec3[${We.length}](${We.map(([t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 right[${We.length}]=vec3[${We.length}](${We.map(([,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 upward[${We.length}]=vec3[${We.length}](${We.map(([,,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${We.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${to[0].toFixed(4)},-dot(from,upward[which])/${to[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${eo[0].toFixed(3)},${eo[1].toFixed(3)},1.12);
      float round1=atan(q.y,q.x)*8./6.28318, seam=abs(fract(round1)-.5), belt=abs(q.z);
      float edge=min((.5-seam)*.68,abs(belt-.55));
      vec2 stud=vec2(edge-.045,fract((abs(belt-.55)<.08 ? round1*9. : q.z*13.))-.5)*vec2(1.,.075);
      float rivet=(1.-smoothstep(.010,.016,length(stud))), weep=cloud(vec3(round1*2.6,q.z*.7,3.))*smoothstep(-.6,.7,-q.z+.4);
      float chip=smoothstep(.66,.72,cloud(world*11.)+.16*(1.-smoothstep(.0,.05,edge)));
      base=vec3(.56,.50,.40)*(.72+.35*cloud(world*4.));
      base=mix(base,vec3(.42,.16,.06),smoothstep(.40,.66,weep)*.65);
      base=mix(base,vec3(.26,.15,.10)*(.6+.8*noise3(world*60.)),chip);
      base*=1.-.55*(1.-smoothstep(.0,.012,edge));
      base+=vec3(.18,.15,.10)*rivet;
      n=normalize(pitted(n,world,26.,.25)+n*rivet*.4);
      shine=.30*(1.-chip);
    }
    if (material==19) {
      // Old leather: a fine pebble, creased and polished where people sit.
      vec3 c=cups(p*92.);
      float clear=1.-smoothstep(.4,1.2,max(fwidth(p.x),fwidth(p.y))*92.);
      base=mix(vec3(.30,.055,.045),vec3(.50,.12,.07),cloud(world*3.))*mix(1.,.62+.6*smoothstep(.0,.35,c.y),clear);
      n=normalize(n+(vec3(c.y,-c.y,0.)-.2)*.12*clear);
    }
    // Old bone: ivory gone the colour of tea in its hollows, pitted where it was once alive.
    if (material==18) { base=mix(vec3(.62,.55,.44),vec3(.84,.79,.69),smoothstep(.20,.70,cloud(world*vec3(2.,7.,7.))))*(.86+.18*noise3(world*70.)); n=pitted(n,world,58.,.45); shine=.05; }
    vec3 fill=indoors(world,n,sky);
    // Small lamps in the floor warm the bones from underneath, and the sea edges them with blue.
    if (material==18 && world.z>3.) fill+=vec3(1.,.82,.62)*(.06+.38*max(0.,-n.z)+.16*max(0.,world.y<0. ? -n.y : world.x>14. ? n.x : n.y));
    if (material==28) fill+=vec3(1.05,.98,.88);
    rgb=base*fill*1.75;
    // Metal and enamel catch the window as a soft sheen.
    vec3 glint=reflect(-view,n);
    vec3 mirrored=indoorsSeen(world,glint);
    if (material==0) {
      // The frame of the tunnel and the dome is dark sea-blue steel, so that the eye goes past it to the water. The
      // fittings everywhere else are pewter: they give the light back with most of its colour gone.
      float from=distance(world.xy,vec2(0.,${Ti.y.toFixed(1)}));
      // The lines along the tunnel's floor belong to the frame; the nautilus in the dome's floor does not.
      bool frame=world.y>-.1 && world.y<16.1 && (from<3.15 ? world.z>.03 || abs(world.x)>1. && from>2.6 : abs(world.x)<1.5);
      base=(frame ? vec3(.20,.29,.40) : vec3(.80,.84,.88))*(.84+.24*grain.r);
      vec3 calm=mix(mirrored,vec3(dot(mirrored,vec3(.30,.45,.25))),frame ? .45 : .62);
      rgb=mix(rgb,vec3(dot(rgb,vec3(.3,.5,.2))),frame ? 1. : .5)*(frame ? vec3(.155,.205,.27) : vec3(.30))
        +calm*mix(base*1.4,vec3(.90,.96,1.),fresnel*.7)*(frame ? .78 : 1.);
    }
    else rgb+=mirrored*shine*(.25+1.6*fresnel);
  }
  if (material==26 && !reef) {
    // Lantern paper: brightest round the flame, with the fibres of the sheet showing through.
    float near=4.;
    vec3 flame=vec3(0.);
    const vec3 lamps[LAMPS]=vec3[LAMPS](${Ht.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<LAMPS;i++) if (distance(lamps[i],world)<near) { near=distance(lamps[i],world); flame=lamps[i]; }
    rgb=mix(vec3(.62,.35,.16),vec3(1.,.86,.62),exp(-7.*pow(abs(world.z-flame.z),2.)))*(.80+.24*noise(vec2(dot(world.xy,vec2(1.))*60.,world.z*9.)));
  }
  if (material==34) {
    // Screens of paper on a hemp-leaf lattice, lit from behind.
    vec2 q=vec2(world.z,world.x)/.24;
    // Its triangles, each split by how near a point is to every side.
    vec2 c=fract(vec2(q.x-q.y*.57735,q.y*1.1547));
    vec3 b=c.x+c.y<1. ? vec3(c,1.-c.x-c.y) : vec3(1.-c,c.x+c.y-1.);
    float w=min(b.x,min(b.y,b.z)), e=max(fwidth(q.x),fwidth(q.y));
    // From each triangle's middle a line runs to every corner, and from there on along its sides.
    float second=b.x+b.y+b.z-w-max(b.x,max(b.y,b.z));
    float spoke=abs(second-w), wood=max((1.-smoothstep(.040,.040+e,w)),(1.-smoothstep(.050,.050+e,spoke)));
    wood=mix(wood,.30,smoothstep(.28,.8,e));
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((ao[0]+ao[1])/2).toFixed(2)})))+.10*noise(q*9.);
    rgb=mix(vec3(.98,.80,.56)*even*.80,vec3(.070,.045,.034),wood);
  }
  // Pale bone faces the sea's light. Seen across the tank it would shine like a lamp, so it dims and greys with the water.
  if (material==18) rgb=mix(rgb,vec3(.50,.54,.52)*dot(rgb,vec3(.3,.5,.2)),.85*smoothstep(.5,6.,wet(vec3(eye.xy,stature),world)));
  // Whatever lies between the visitor and this point is seen through that much water.
  rgb=through(rgb,vec3(eye.xy,stature),world);
#endif
#if hall==7
  if (hall==7) {
    if (material==26) {
      // Lantern panes breathe like a flame.
      rgb=base*(1.02+.07*sin(clockTime*3.1+world.x*5.+world.y)+.05*sin(clockTime*7.7+world.y*3.));
      glow=.62;
    } else if (world.y>8.6) {
      // Lanterns pool warm light on the stone, moss and timber round the pond.
      vec3 lamps[7]=vec3[7](vec3(-4.45,17.55,.42),vec3(4.35,12.9,.42),vec3(-2.35,9.45,.42),vec3(2.35,9.45,.42),vec3(0.,14.4,.85),vec3(0.,22.,2.34),vec3(-3.35,23.1,.5));
      for (int i=0;i<7;i++) {
        vec3 to=lamps[i]-world;
        if (i==4) to.xy=vec2(2.2*sign(world.x),14.4+1.7*sign(world.y-14.4))-world.xy;
        if (i==6) to.x=3.35*sign(world.x)-world.x;
        float far=dot(to,to);
        rgb+=base*vec3(1.,.58,.24)*(.35+.65*max(0.,dot(n,to*inversesqrt(far))))*.38/(.22+far);
      }
    }
#if GROUND
    if (world.z<-.1 && pondField(world.xy)<1.08) {
      // On the pond's floor: a soft shadow for every koi, then the water above it.
      float cover=1.;
      if (material==22) for (int i=0;i<26;i++) {
        vec2 q=world.xy-koi[i].xy, at=vec2(dot(q,koi[i].zw),dot(q,vec2(-koi[i].w,koi[i].z))*3.2);
        cover*=1.-.55*exp(-dot(at,at)*1.6);
      }
      rgb=immersed(rgb*cover,world,vec3(eye.xy,stature),shadow,clockTime);
    }
#else
    // Stems and piers fade into the green below the waterline.
    if (world.z<-.1 && pondField(world.xy)<1.) rgb=mix(rgb*vec3(.55,.82,.78),vec3(.012,.115,.125),1.-exp((world.z+.1)*2.2));
    if (material==13 || material==18 || material==30 || material==31 || material==32) {
      // Petals and thin leaves pass light on: a crown glows from within, most where the moon is behind it.
      float behind=pow(max(0.,-dot(view,light)),2.);
      vec3 lit1=base*(material==32 ? vec3(1.15,.95,.8) : vec3(1.04,.86,.90));
      rgb=mix(rgb,lit1*(.86+.30*sky+.9*behind),.46);
    }
#endif
    rgb*=vec3(1.05,1.,.93);
    // Night mist lies on the pond and thins with height; a sight line gathers it as it passes through.
    vec3 line=world-vec3(eye.xy,stature);
    float drop=min(-.05,world.z-stature), low=(exp(-2.6*max(0.,world.z+.1))-exp(-4.9))/(-2.6*drop);
    vec2 over=eye.xy+line.xy*.72;
    float bank=(1.-smoothstep(.55,1.5,pondField(over)))*(.45+.9*noise(over*.55+vec2(clockTime*.045,-clockTime*.03)));
    rgb=mix(rgb,vec3(.30,.47,.50),(1.-exp(-.30*bank*low*length(line)))*step(world.z,1.7)*(1.-.7*glow));
  }
#endif
#if hall<0
  if (hall<0) {
    // The clerestory lights rake the fluting and reflect along the floor.
    float arch=mod(az+.523599,1.047198)-.523599;
    vec2 pier=vec2(abs(sin(arch))*length(world.xy)-2.08,cos(arch)*length(world.xy)-5.85);
    float d=dot(pier,pier);
    rgb+=vec3(1.,.56,.22)*(.18/(.06+d+pow(abs(world.z-3.66),2.))+.075/(.55+d))*(material==5 ? 0. : 1.);
    // The reading lamp over the guest book lights what lies below its shade.
    vec3 to=vec3(${Rn.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${rn}
    ${sn}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${Vt.length}]=vec2[${Vt.length}](${Vt.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${Vt.length};i++) {
      vec3 to=vec3(masts[i],${qn.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(rt.y-rt.deep).toFixed(2)}-world.y))*step(abs(world.x),${rt.half.toFixed(1)})*step(world.y,${rt.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${he.east.x.toFixed(2)}))-(${he.east.half.toFixed(2)})), b=(fract((world.y-(${he.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(he.east.to+1).toFixed(1)} : ${(he.west.to+1).toFixed(1)})*step(${(he.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${ke.x.toFixed(2)}))-(${ke.half.toFixed(2)})); b=(fract((world.y-(${(ke.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(ke.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${za.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${za.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(rt.y-rt.deep-.1).toFixed(2)} && world.y<${rt.y.toFixed(1)} && !side1;
    rgb=vec3(1.,.66,.33)*(.52+.22*noise(vec2(u*3.1,4.)));
    if (hall1) {
      rgb*=.74+.42*smoothstep(0.,1.9,v)+.25*exp(-pow(abs(v-1.05)*7.,2.));
      vec2 cell=vec2(floor(u/.31),0.), at=vec2((fract(u/.31)-.5)*.31+.07*(hash(cell+3.)-.5),v);
      float who=step(.52,hash(cell)), body=length((at-vec2(0.,.12))/vec2(.034,.125)), head=length((at-vec2(0.,.262))/.026);
      rgb=mix(rgb,vec3(.10,.055,.05),who*max((1.-smoothstep(.85,1.15,body)),(1.-smoothstep(.8,1.2,head)))*.85);
      float pane=max((1.-smoothstep(.016,.016+wide,abs(fract(u/.52)-.5)*.52)),(1.-smoothstep(.013,.013+high,abs(v-.62))));
      rgb=mix(rgb,vec3(.045,.045,.07),pane*.9);
    }
    glow=.34;
  }
  if (material==34) { rgb=vec3(1.,.64,.34)*.50; glow=.10; }
#endif
#if hall==3
  ${tn}
#endif
#if hall!=6 && hall!=8
  vec3 mist=hall==4?vec3(.58,.28,.22):hall==2?vec3(.16,.05,.18):hall==1?vec3(.055,.095,.175):vec3(.10,.17,.29);
  rgb=mix(rgb,mist,smoothstep(hall==1 ? 9. : 5.,hall==1 ? 40. : 18.,dist)*.45*(1.-.6*glow));
#endif
  #if hall==6
  // The cached reef keeps how far a face looks up, or marks a lamp, for the composite that lights it again.
  color=vec4(pixelate(rgb),lamplit ? .15 : .2+.8*max(n.z,0.));
#else
  color=vec4(pixelate(rgb),glow);
#endif
#endif
}`,vo=`#version 300 es
precision lowp float;
void main() {}`,yo=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${no}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,E,C){const B=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!B)throw Error("WebGL 2 unavailable");const N=ai(B),y=["murals.webp?v=8d6237cd01","signs.webp?v=865bf177d2"],d=y.map(()=>new Image),q=()=>{for(const g of d)g.removeAttribute("src")};try{C.throwIfAborted(),C.addEventListener("abort",q,{once:!0}),y.forEach((f,h)=>{d[h].src=new URL(f,import.meta.url)});const g=await Vn(B,t,v,E,C,d);return C.throwIfAborted(),g.close=N,g}catch(g){throw q(),N(),g}finally{C.removeEventListener("abort",q)}}async function Vn(t,v,E,C,B,N){const y=(n,u)=>[Hn,Kn].map(k=>k.replace(`
`,`
#define hall (`+n+`)
#define part (`+u+`)
#define OPEN `+Number(zt(n))+`
`).replace("//firmament",()=>u===2&&zt(n)?Bn(n):""));for(const n of[y(-1,-1),y(-1,3),xi,Ii,On,qi,Ni,Xi,Un,en,on])Nt(t,...n);const d=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:B}).then(n=>{if(!n.ok)throw Error("Missing room geometry");return n.arrayBuffer()}).catch(n=>{throw Object.assign(Error("The rooms did not download",{cause:n}),{again:!0})}),q=4+8*new DataView(d).getUint32(0,!0);if(q>=d.byteLength||(d.byteLength-q)%6)throw Error("Invalid mesh");const g=new Map,f={program:null};function h(n,u,k){let x=g.get(n+"/"+u);if(!x){const[M,L]=y(n,u),S=Za(t,M,L);x={program:S};for(const z of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist","turned","vista","galaxy","vantage","pixel","drifting"])x[z]=t.getUniformLocation(S,z);t.useProgram(S);for(const[z,D]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(S,z),D);if(t.uniform4f(t.getUniformLocation(S,"sunFrame"),...k),u===0){const z=D=>{const T={program:Za(t,M,D)};for(const _ of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])T[_]=t.getUniformLocation(T.program,_);return T};x.outline=z(vo),(n===0||n===4)&&(x.drawing=z(yo(n))),t.useProgram(S)}g.set(n+"/"+u,x)}return f.program=x.program,t.useProgram(x.program),x}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const m=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,m);const P=new Int16Array(d,4,(q-4)/2),te=ui(),b=welded(te),F=new Int16Array(P.length+b.vertices.length);F.set(P),F.set(b.vertices,P.length),t.bufferData(t.ARRAY_BUFFER,F,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const s=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s);const I=new Uint16Array(d,q),ae=new Uint16Array(I.length+b.index.length),oe=n=>[0,1,2].every(u=>P[4*I[n+u]+2]>8600)&&ye(n)>.5,ye=n=>{const[u,k,x]=[0,1,2].map(z=>[...P.subarray(4*I[n+z],4*I[n+z]+3)]),[M,L]=[k,x].map(z=>z.map((D,T)=>D-u[T])),S=[M[1]*L[2]-M[2]*L[1],M[2]*L[0]-M[0]*L[2],M[0]*L[1]-M[1]*L[0]];return Math.abs(S[2])/(Math.hypot(...S)||1)},[ie,de,Ee]=[[],[],[]],J=n=>[0,1,2].some(u=>P[4*I[n+u]+2]>8560);for(let n=0;n<I.length;n+=3)(oe(n)?de:J(n)?Ee:ie).push(...I.subarray(n,n+3));const p=ie.length;ie.push(...Ee),I.set(ie),I.set(de,ie.length),ae.set(I),ae.set(b.index.map(n=>n+P.length/4),I.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,ae,t.STATIC_DRAW);const W=[];for(let n=0,u;n<ie.length;n=u){let k=1/0,x=-1/0,M=1/0,L=-1/0;u=Math.min(n+384,n<p?p:ie.length);for(let S=n;S<u;S++){const z=4*ae[S],D=F[z]*.001,T=F[z+1]*.001;k=Math.min(k,D),x=Math.max(x,D),M=Math.min(M,T),L=Math.max(L,T)}W.push({start:n,end:u,x:(k+x)/2,y:(M+L)/2,r:Math.hypot(x-k,L-M)/2})}function R(n,u,k,x,M){const L=Math.sin(k),S=Math.cos(k),z=Math.hypot(1,x),D=M?ie.length:p;let T=0;t.enable(t.CULL_FACE);for(const _ of W){if(_.start>=D)break;const $=_.x-n,H=_.y-u;$*L+H*S+_.r*z>=Math.abs($*S-H*L)*x||(_.start>T&&t.drawElements(t.TRIANGLES,_.start-T,t.UNSIGNED_SHORT,2*T),T=_.end)}T<D&&t.drawElements(t.TRIANGLES,D-T,t.UNSIGNED_SHORT,2*T),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,b.index.length,t.UNSIGNED_SHORT,2*I.length)}function X(n){const u=t.createTexture();return t.bindTexture(t.TEXTURE_2D,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,n),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),u}const Z=E.map(X);await new Promise((n,u)=>{const k=()=>u(B.reason);if(B.aborted)return k();B.addEventListener("abort",k,{once:!0}),Promise.all(N.map(x=>x.decode())).then(n,u).finally(()=>B.removeEventListener("abort",k))}),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,N[0]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,N[1]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const U=stone();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,U),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,io,io,0,t.RGBA,t.UNSIGNED_BYTE,Li()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+fi),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,ba.size,ba.size,ba.frames,0,t.RED,t.UNSIGNED_BYTE,Oi()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const ce=si(t,f),Q=li(t,f),fe=ci(t,f),me=yi(t,f),Te=Gn(t,f),V=_i(t,f),Ye=$i(t,f),et=ji(t,f),Ne=Nn(t,f),Ue=Qi(t),Ie=Ji(t,f),vt=an(t,f),ze=Cn(t),O=[0,1,0];let Le=null,xe,st=null,ne=-1;const lt=t.createBuffer(),At=t.createBuffer(),Pe=t.createBuffer();let Be=-1,Rt=0,He=0,ct,ft;const tt=document.querySelector(".rotunda .quality"),Ae=frameBudget(),Ke=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function Ce(n,u,k,x){const M=v.clientWidth,L=v.clientHeight,S=Math.min(2,devicePixelRatio),z=Ae.sample(n,M,L,S,u,k,x),D=u?S:3840/Math.max(M,L),T=Math.min(D,z/Math.max(M,L),Math.sqrt(8294400/(M*L)),Ke/Math.max(M,L)),[_,$]=bufferSize(M,L,T);return(_!==v.width||$!==v.height)&&(v.width=_,v.height=$,Ae.resetSamples()),[_,$]}function De(n,u,k){return n<0?[Math.min(u*1.65,k*1.22),Yt.gallery]:[Math.min(u*(n===6?1.64:1.24),k*1.16),n===6?Yt.tank:n===7?Yt.garden:Yt.gallery]}function at(n,u,k,x,M,L,S,z,D){const[T,_]=De(x,S,z),$=Math.max(-.9,Math.min(1.05,wo+(x===7?.27*Mi(n,u):ht[x]?.raised?.(u)??0)+L)),H=st!==null&&M-st<Se[x]?.lasts?M-st:-1,le=x===0||x===4;x!==Be&&le&&(ft=ro(x,C));const G=x===8&&En(M,H);return{x:n,y:u,angle:k,room:x,time:M,look:L,w:S,h:z,frame:_,lift:$,since:H,mail:G,hands:ya(x)&&xa(),camera:[n,u,Math.sin(k),Math.cos(k),D],zoom:[T/S,T/z],lead:H>=0&&le&&Ki(x,ft,H),filled:G&&Tn(M,H),planes:x===1&&Ln(M),fish:x===7&&Te.at(M,xe,_)}}function se(n,u,k=u.room){const{time:x,frame:M,lift:L,since:S,camera:z,zoom:D,lead:T,mail:_,filled:$,planes:H,fish:le}=u,G=h(k,n,M);if(t.uniform2f(G.scale,...D),t.uniform1f(G.lift,L),t.uniform4f(G.eye,...z.slice(0,4)),t.uniform1f(G.stature,z[4]),t.uniform4f(G.dial,0,0,0,0),t.uniform1f(G.clockTime,x),u.hands&&t.uniform2f(G.wallClock,...u.hands),t.uniform1f(G.since,S),G.vista&&ze.bind(G,k,u),G.hoist&&t.uniform3f(G.hoist,...O),T&&t.uniform3fv(G.heads,T),_&&(t.uniform4fv(G.mail,_),t.uniform4fv(G.posted,$)),H&&t.uniform4fv(G.fleet,H),le){const K=xe&&x-xe.at<Xn;t.uniform4fv(G.koi,le),t.uniform4f(G.fed,...K?[xe.x,xe.y,x-xe.at,1]:[0,0,0,0])}return G}function be(n){const u=[];let k=hi(n,C,u);He=k.length/4-k.solid,u.length&&(k=Qt(k,me.plant(u)),t.bindBuffer(t.ARRAY_BUFFER,lt));const x=inParts(k.subarray(0,k.length-4*He),n),M=He?Qt(x.mesh,k.subarray(-4*He)):x.mesh,{vertices:L,normals:S,index:z}=welded(M,Pi(M));t.bindBuffer(t.ARRAY_BUFFER,Pe),t.bufferData(t.ARRAY_BUFFER,S,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,lt),t.bufferData(t.ARRAY_BUFFER,L,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,z,t.STATIC_DRAW),Rt=k.length/4-He,ct=x.ends.map((D,T)=>{const _=T?x.ends[T-1]:0;return{start:_,count:D-_,chunks:Ea(n)?roomChunks(x.mesh.subarray(4*_,4*D)):null}}),g.has(n+"/0")||(Nt(t,y(n,0)[0],vo),(n===0||n===4)&&Nt(t,y(n,0)[0],yo(n)),ct.forEach((D,T)=>{(D.count||!T)&&Nt(t,...y(n,T))})),Be=n}function _e(n){n>=0?(t.bindBuffer(t.ARRAY_BUFFER,lt),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,At),n!==Be&&be(n),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,Pe),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,m),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const yt=n=>{n>=0?t.drawElements(t.TRIANGLES,Rt,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,I.length+te.solid,t.UNSIGNED_SHORT,0)};function xt(n){const{x:u,y:k,angle:x,room:M,time:L,frame:S,lift:z,since:D,camera:T,zoom:_,lead:$,mail:H,planes:le}=n,G=h(M,0,S),K=$?G.drawing:G.outline;function ve({start:Re,count:Oe,chunks:Ze}){Ze?visibleRanges(Ze,u,k,x,_[0],(je,ot)=>t.drawElements(t.TRIANGLES,ot,t.UNSIGNED_INT,4*(Re+je))):t.drawElements(t.TRIANGLES,Oe,t.UNSIGNED_INT,4*Re)}t.useProgram(K.program),t.uniform4f(K.eye,...T.slice(0,4)),t.uniform1f(K.stature,T[4]),t.uniform2f(K.scale,..._),t.uniform1f(K.clockTime,L),n.hands&&t.uniform2f(K.wallClock,...n.hands),t.uniform1f(K.lift,z),t.uniform1f(K.since,D),$&&t.uniform3fv(K.heads,$),H&&t.uniform4fv(K.mail,H),le&&t.uniform4fv(K.fleet,le),t.colorMask(!1,!1,!1,!1),ct.forEach(ve),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),ct.forEach((Re,Oe)=>{Re.count&&(se(Oe,n),ve(Re))}),t.depthFunc(t.LESS),t.depthMask(!0)}function qe(n,u){t.enable(t.BLEND),n(),t.depthMask(!1),u(),t.depthMask(!0),t.disable(t.BLEND)}const Ge=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function Ft(n,u,k){const{x,y:M,angle:L,time:S,w:z,h:D,lift:T,camera:_,zoom:$}=n,H=k&&Ae.light,le=gi(me.at(S));Q(z,D,[x,M,L,T,_[4]].join(","),()=>xt(n),_,$,T,S,le,u),me(S,_,$,T,ne,le,H),Ye(S,_,$,T),qe(Ge,()=>{et(S,_,$,T,D,H),me.film(S,_,$,T,ne),V(S,_,$,T)})}const St=n=>{zt(n.room)&&ze.draw(n.room,n,mi(n.room),ue.still)};function Jt(n){xt(n),St(n),Te.draw(n.time,n.camera,n.zoom,n.frame,ne,xe,n.lift),se(2,n),qe(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,He,t.UNSIGNED_INT,4*Rt),Te.film(ne)})}function Ve(n){xt(n),St(n),n.room===3&&Ie.draw(n.time,n.camera,n.zoom,n.lift),n.planes&&qe(()=>t.blendFunc(t.ONE,t.ONE),()=>Ne(n.time,n.camera,n.zoom,n.lift,n.h,n.planes))}function we(n){se(3,n);const u=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,de.length,t.UNSIGNED_SHORT,2*ie.length),t.disable(t.CULL_FACE)};t.depthMask(!1),u(),t.depthMask(!0),It(n.x,n.y,n.angle,n.zoom[0],se(-1,n).dial,!0),t.colorMask(!1,!1,!1,!1),u(),t.colorMask(!0,!0,!0,!0),qe(Ge,()=>vt(n.camera,n.zoom,n.lift,O))}function dt(n){Le.bind(),se(3,n,10),t.depthMask(!1),Le.vault(),t.depthMask(!0),_e(-1);const{dial:u}=se(-1,n);It(n.x,n.y,n.angle,n.zoom[0],u,!1),Le.bind(),Le.draw(),qe(Ge,()=>Le.signs(u)),t.uniform4f(u,0,0,0,0),_e(-1),qe(Ge,()=>vt(n.camera,n.zoom,n.lift,O))}function pe(n,u){Ue.draw(n,u),u&&fe.end({scale:n.zoom,lift:n.lift,eye:n.camera,time:n.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const ht={};function bt(n,u,k){const x=ht[n.room],M=x.sheen??0;x.draw(n,u,k),u&&fe.end({scale:n.zoom,lift:n.lift,eye:n.camera,time:n.time,pools:!1,polish:M,floor:0,deep:k&&M>0,sea:!1,...x.halved?.(n)})}function mt(n,u,k,x){n===6?Ft(u,k,x):n===7?Jt(u):n>=0?Ve(u):u.above?dt(u):we(u)}function ea(n,u,{w:k,h:x,auto:M,deep:L,time:S}){const z=fe.begin(k,x,!M||Ae.effects);t.bindFramebuffer(t.FRAMEBUFFER,z),t.viewport(0,0,k,x),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),mt(n,u,z,M),z&&fe.end({scale:u.zoom,lift:u.lift,eye:u.camera,time:S,pools:n===7,polish:Zn[n+1],floor:n===5?.02:0,deep:L,sea:n===6&&L})}const ue=(n,u,k,x,M,L,S,z,D=0,T=nt)=>{if(!v.clientWidth||!v.clientHeight)return;const _=x===10,$=_?-1:x,H=tt.value==="auto",[le,G]=Ce($,H,L||z,S),K=Object.assign(at(n,u,k,$,M,D,le,G,T),{above:_}),{frame:ve,lift:Re,zoom:Oe}=K,Ze=$<0?-1:0,je=!H||Ae.deep;if(ue.shot=K,ue.view={x:n,y:u,angle:k,sx:Oe[0],sy:Oe[1],time:M,lift:Re,eye:T},$===9)return pe(K,fe.begin(le,G,!H||Ae.effects));if(ht[$])return bt(K,fe.begin(le,G,!H||Ae.effects),je);_e($),se(Ze,K),ce($,()=>yt($),ve,$===7&&!je?0:M,K.since),ea($,K,{w:le,h:G,auto:H,deep:je,time:M}),h($,Ze,ve)};function It(n,u,k,x,M,L){R(n,u,k,x,L),qe(Ge,()=>Z.forEach((S,z)=>{t.uniform4f(M,wt[z].x,wt[z].y,wt[z].z,wt[z].size),t.bindTexture(t.TEXTURE_2D,S),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return ue.raise=({upperModel:n,lidCorners:u,plaques:k})=>{if(Le)return;const x=welded(pi(n)),[M,L]=[t.createBuffer(),t.createBuffer()],S=x.index.length-u;Nt(t,...y(10,3));const z=k.map(T=>{const _=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return T.draw(_.getContext("2d"),1024),{...T,texture:X(_)}}),D=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};D(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(x.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,x.index,t.STATIC_DRAW),Le={bind:D,draw:()=>t.drawElements(t.TRIANGLES,S,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,u,t.UNSIGNED_INT,4*S),signs(T){for(const{x:_,y:$,z:H,size:le,texture:G}of z)t.uniform4f(T,_,$,H,le),t.bindTexture(t.TEXTURE_2D,G),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},_e(Be>=0?Be:-1)},ue.furnish=(n,u)=>ht[n]??=u(t),ue.hoist=O,ue.sky=ze,ue.rest=()=>{fe.release(),Q.release(),Ue.release(),v.width=v.height=1},ue.choose=n=>{ne=n},ue.light=()=>Ae.light,ue.poses=()=>Be===7?Te.poses:me.poses(),ue.begin=n=>{st=n},ue.waves=Ue,ue.helm=Ie,ue.feed=(n,u,k)=>{xe=jn(n,u,k,xe)},ue}export function stone(){const v=new Uint8Array(262144);let E=1741;const C=()=>(E=E*16807%2147483647)/2147483647,B=[4,8,16,32,64].map(y=>({cells:y,at:Float32Array.from({length:y*y},C)}));function N(y,d,q){const{cells:g,at:f}=B[y],h=(d*g%g+g)%g,m=(q*g%g+g)%g,P=h|0,te=m|0;let b=h-P,F=m-te;b*=b*(3-2*b),F*=F*(3-2*F);const s=te*g,I=(te+1)%g*g,ae=(P+1)%g,oe=f[s+P]+(f[s+ae]-f[s+P])*b,ye=f[I+P]+(f[I+ae]-f[I+P])*b;return oe+(ye-oe)*F}for(let y=0;y<256;y++)for(let d=0;d<256;d++){const q=4*(y*256+d),g=d/256,f=y/256,h=g*2*Math.PI,m=f*2*Math.PI,P=Math.sin(4*h+3*m+1.4*Math.sin(3*m-h)+.57*Math.sin(9*h+7*m));v[q]=128+80*P+25*Math.cos(11*m+4*h),v[q+1]=128+76*Math.cos(12*h-9*m+3*P)+44*Math.sin(9*m),v[q+2]=255*(.55*C()+.45*N(4,g,f));const te=g+.17*(N(1,g,f)-.5)+.06*(N(3,g,f)-.5),b=f+.17*(N(1,g+.37,f+.61)-.5)+.06*(N(3,f,g)-.5),F=1-Math.abs(2*(.62*N(0,te,b)+.38*N(2,te,b))-1),s=1-Math.abs(2*N(2,b,te)-1),I=Math.max(0,N(1,g+.13,f+.71)*1.7-.45);v[q+3]=255*Math.min(1,F**22*I+.4*s**30*I)}return v}export const throughGlass=(t,v,E,C)=>Ri(t.x,t.y,v,E,C,t.eye);function Qt(t,v){const E=new Float32Array(t.length+v.length);return E.set(t),E.set(v,t.length),E}export function partOf(t,v){const E=Math.floor(t);return E===6||E===9||E===11&&(v===3||v===7)?2:v===8&&E===36||v===7&&(E>=22&&E<=24||E===29||E===30)?1:0}export function inParts(t,v){const E=[0,1,2].map(B=>{const N=new Float32Array(t.length);let y=0;for(let d=0;d<t.length;d+=12)partOf(t[d+3],v)===B&&(N.set(t.subarray(d,d+12),y),y+=12);return N.subarray(0,y)});let C=0;return{mesh:Qt(Qt(E[0],E[1]),E[2]),ends:E.map(B=>C+=B.length/4)}}export function welded(t,v){const E=t.length/4,C=new Uint32Array(t.buffer,t.byteOffset,t.length),B=v?new Uint32Array(v.buffer):new Uint32Array(E);let N=1024;for(;N<E*1.5;)N*=2;const y=new Int32Array(N).fill(-1),d=new Uint32Array(E),q=new Float32Array(t.length),g=new Uint32Array(q.buffer),f=new Uint32Array(E);let h=0;for(let m=0;m<t.length;m+=4){const P=C[m],te=C[m+1],b=C[m+2],F=C[m+3],s=B[m/4];let I=Math.imul(P,73856093)^Math.imul(te,19349663)^Math.imul(b,83492791)^Math.imul(F,2654435761)^Math.imul(s,1597334677);I=Math.imul(I^I>>>15,2246822519);let ae=(I^I>>>13)&N-1;for(;;){const oe=y[ae];if(oe<0){y[ae]=h,q.set(t.subarray(m,m+4),4*h),f[h]=s,d[m/4]=h++;break}if(g[4*oe]===P&&g[4*oe+1]===te&&g[4*oe+2]===b&&g[4*oe+3]===F&&f[oe]===s){d[m/4]=oe;break}ae=ae+1&N-1}}return{vertices:q.subarray(0,4*h),normals:new Int8Array(f.buffer,0,4*h),index:d}}export function roomChunks(t){const v=[];for(let E=0;E<t.length;E+=1536){const C=Math.min(t.length,E+1536);let B=1/0,N=-1/0,y=1/0,d=-1/0;for(let q=E;q<C;q+=4)B=Math.min(B,t[q]),N=Math.max(N,t[q]),y=Math.min(y,t[q+1]),d=Math.max(d,t[q+1]);v.push({start:E/4,end:C/4,x:(B+N)/2e3,y:(y+d)/2e3,radius:Math.hypot(N-B,d-y)/2e3+.35})}return v}export function visibleRanges(t,v,E,C,B,N){const y=Math.sin(C),d=Math.cos(C),q=Math.hypot(1,B);let g=0,f=0;for(const h of t){const m=h.x-v,P=h.y-E;m*y+P*d+h.radius*q<Math.abs(m*d-P*y)*B&&(g<h.start&&N(g,h.start-g),g=h.end),f=h.end}g<f&&N(g,f-g)}export function frameBudget(){let t=[],v,E,C,B=0,N=0,y=0,d=3840,q=0,g=0,f=null,h=null,m=null,P=!1,te=0;const b=[];function F(R,X,Z,U,ce){t=[R,X,Z,U,ce],E=Math.min(Math.max(X,Z)*U,3840,Math.max(X,Z)*Math.sqrt(5e6/(X*Z))),v=Math.min(Math.max(1920,y),E),C=Math.min(v,Math.max(X,Z),1e3),q=g=N=B=te=0,W.light=!1,f&&(f={...f,limit:v,light:!1}),h=m=null,P=!1,W.resetSamples()}const s=()=>({limit:v,deep:W.deep,effects:W.effects,light:W.light}),I=R=>{v=R.limit,W.deep=R.deep,W.effects=R.effects,W.light=R.light};function ae(R,X){const Z=X<=.05;if(Z&&W.deep)W.deep=!1;else if(Z&&W.effects)W.effects=!1;else{W.effects=W.deep=!1,R===6&&(v<=480||!Z)&&(W.light=!0);const U=Math.max(.5,Math.min(.74,Math.sqrt(.018/X)));v=Math.max(Math.min(v,Z?C:352),Math.round(v*U)),y=0}}function oe(R){return!m||R>=m.median*1.15?!1:(te=R,f=h=m=null,!0)}function ye(R){return!f||g||m||W.effects||R>.05||v>C?!1:(++q>=8&&!P&&Ee(R),!0)}function ie(R){return(!h||R<h.median*.88)&&(h={...s(),median:R}),R>=.1||v>h.limit*.742?!1:(I(h),te=R,f=h=null,!0)}function de(R,X){if(!(oe(X)||ye(X)))if(q=0,g)v=d=g,g=0;else if(m)d=Math.max(m.limit,f.limit*.8),I(m),f=h=m=null,P=!0;else{if(X<te*1.3)return;X<=.05&&v>1920?(v=d=1920,y=0):ie(X)||(f??=s(),ae(R,X))}}function Ee(R){q=0,m={...s(),median:R},I(f)}function J(R){if(h=null,te=0,++q<8)return;if(q=0,g){y=v,g=0;return}if(m){f=m=null;return}if(f&&!P)return Ee(R);if(!W.deep&&v>=1920)return;const X=Math.min(v*1.25,E,d);X>v*1.02&&(g=v,v=Math.round(X))}const p=()=>b.length===12||b.length===4&&Math.min(...b)>.05||b.length===2&&Math.min(...b)>=.15,W={light:!1,effects:!0,deep:!0,resetSamples(){b.length=0},sample(R,X,Z,U,ce,Q,fe){if([R,X,Z,U,ce].some((me,Te)=>me!==t[Te])&&F(R,X,Z,U,ce),!ce||!Q)return this.resetSamples(),3840;if(fe>0&&(b.push(fe),N+=fe,B=fe>=.15?B+1:0),B>=3&&(this.effects||this.deep)&&(f??=s(),this.effects=this.deep=!1),p()){b.sort((Te,V)=>Te-V);const me=b[b.length>>1];me<=.021?J(me):(me<=.05||me>=.15||N>=.6)&&de(R,me),this.resetSamples()}return v}};return W}export function bufferSize(t,v,E){let C=Math.max(1,Math.round(t*E)),B=Math.max(1,Math.round(v*E));return C*B>8294400&&(C=Math.max(1,Math.floor(t*E)),B=Math.max(1,Math.floor(v*E))),[C,B]}const Zn=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],xo={11:async(...t)=>(await import("./starroom.js?v=3ad87227ce")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=85e87ccda8")).mirrorroom(...t),[fo]:async(...t)=>(await import("./forecourt.js?v=ad2e8921f2")).forecourt(...t)};export async function createWalk(t,v,E,C,B,N){const y=document.createElement("canvas");y.setAttribute("role","img"),y.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),y.className="walk-view";const d=await renderer(y,v,B,N),q=new AbortController,g={signal:q.signal};let f,h,m,P,te,b,F=!1,s=-1,I=0,ae=0,oe=0,ye=0,ie=0,de=0,Ee=0,J=null,p=null,W=nt,R=null,X,Z=0,U=null,ce=null;const Q={};let fe=null;function me(){const e=fe?.told;fe=null,e&&Te()}function Te(){se=void 0,F&&s<0&&t.dataset.space==="-1"&&E(Ba(),!0)}const V=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),Ye=t.querySelector(".pause-reef"),et=t.querySelector(".feed"),Ne=t.querySelector(".begin"),Ue=t.querySelector(".sail"),Ie=t.querySelector(".gaze"),vt=t.querySelector(".guest-book"),ze=t.querySelector(".rest");let O=V.matches;const Le=()=>s>=0&&!O;function xe(){if(!F)return;Ye.textContent=O?"Play":"Pause",Ye.setAttribute("aria-label",Ye.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=Q[s]?.buttons;et.hidden=e?!e.feed:s!==7&&s!==9||O,Ne.hidden=e?!e.play:s!==9&&(!Se[s]||O),Ue.hidden=e?!e.sail:s!==3,F&&Le()&&Fe()}function st(e){O=e,xe(),F&&e&&Q[s]?.halt?.()}Ye.onclick=()=>st(!O),V.addEventListener("change",()=>{st(V.matches),F&&V.matches&&ei()},g);const ne=new Map;function lt(e,a){!F||ne.get(e)?.down||(["up","down","a","d"].includes(a)&&me(),ne.set(e,{action:a,down:!0,remaining:.1}),Fe())}function At(e){const a=ne.get(e);a&&(a.down=!1,a.remaining<=0&&ne.delete(e))}let Pe=null,Be=0;const Rt=e=>e===0?[...Se[0].said,[Vi(ro(0,B))*Se[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:Se[e].said;function He(){!Se[s]||O||(Pe={at:I,said:Rt(s)},Be=0,d.begin(I),ct(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),Fe())}function ct(){if(!Pe)return;const e=Pe.said[Be];e&&I-Pe.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],Be++),I-Pe.at>=Se[s].lasts&&(Pe=null)}function ft(e){const a=Q[s]?.buttons[e];return a?.[1](),!!a}Ne.onclick=()=>ft("play")||(s===9?k():He()),Ue.onclick=()=>ft("sail")||x();const tt=di(t,d.poses),Ae=ti(t);let Ke=-1;const Ce=t.querySelector(".species"),De=[".collection","strong",".caption"].map(e=>t.querySelector(e));let at,se;function be(...e){De.forEach((a,o)=>{a.textContent=e[o]}),se={x:f,y:h}}let _e=-1,yt;const xt=e=>{let a=0;for(;e>=Pt[a];)e-=Pt[a++];return a};function qe(e,a,o){const i=d.view,r=e*8,c=a[r]-i.x,l=a[r+1]-i.y,w=c*Math.sin(i.angle)+l*Math.cos(i.angle);if(w<.6)return null;const A=(c*Math.cos(i.angle)-l*Math.sin(i.angle))*i.sx/w,Y=(a[r+2]-i.eye)*i.sy/w+i.lift;return Math.abs(A)>1||Math.abs(Y)>1||!throughGlass(i,a[r],a[r+1],a[r+2])?null:{z:w,x:o.left+(A+1)/2*o.width,y:o.top+(1-Y)/2*o.height,r:Math.max(16,bi[xt(e)]*a[r+3]*i.sx/w*o.width/2)}}function Ge(e){if(Ke=e,we=void 0,d.choose(e),e<0)return;const[a,o,,i]=Ut[_e=xt(e)];be("Species guide",a,o+" · "+i),O&&re()}function Ft(e,a,o=a.width/2,i=a.height/2){const[,,r,c]=pt[e];let l;for(const[w,A,Y]of r){const j=throughGlass(d.view,w,A,Y)&&pe([w,A,Y],c,a),ge=j&&Math.hypot(j.x-o,j.y-i);j&&(!l||ge<l.gap)&&(l={...j,gap:ge,spot:[w,A,Y]})}return l}function St(e,{spot:a}){Ge(-1),_e=Ut.length+e,we={bones:e,at:()=>a},be("Species guide",pt[e][0],pt[e][1]+" · "+pt[e][4]),O&&re()}function Jt(e){const a=d.poses(),o=y.getBoundingClientRect();let i=-1,r=1/0;for(let c=0;c<a.length/8;c++){const l=qe(c,a,o);l&&l.z<r&&Math.hypot(l.x-e.clientX,l.y-e.clientY)<l.r&&(r=l.z,i=c)}for(let c=0;c<pt.length;c++){const l=Ft(c,o,e.clientX-o.left,e.clientY-o.top);if(l&&l.gap<l.r&&l.z<r)return St(c,l),!0}return i>=0&&Ge(i),i>=0}const Ve=document.createElement("i");Ve.className="pin",Ve.hidden=!0,t.append(Ve);let we,dt=new Set;function pe(e,a,o){const i=d.view,r=e[0]-i.x,c=e[1]-i.y,l=r*Math.sin(i.angle)+c*Math.cos(i.angle);if(l<.7||l>13)return null;const w=(r*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/l,A=(e[2]-i.eye)*i.sy/l+i.lift;return Math.abs(w)>.96||Math.abs(A)>.92?null:{z:l,x:(w+1)/2*o.width,y:(1-A)/2*o.height,r:Math.max(18,a*i.sx/l*o.width/2)}}function ht(e){const a=[];Ei.forEach(([i,r,c,l,...w],A)=>{const Y=pe([i,r,c],l,e);Y&&a.push({...Y,key:"r"+A,text:w,at:()=>[i,r,c]})});let o=0;return Dt.forEach(([i,r,c,l,w,A=0],Y)=>{for(const j=o+c;o<j;o++){const ge=o*8,Me=()=>{const va=d.poses();return[va[ge],va[ge+1],va[ge+2]+A]},Va=pe(Me(),w,e);Va&&a.push({...Va,key:"v"+Y,moving:o,text:[i,r,l],at:Me})}}),a.sort((i,r)=>i.z-r.z)}function bt(e){we=e,d.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];be("Garden guide",a,o?o+" · "+i:i),e&&dt.add(e.key),O&&re()}function mt(e,a,o,i){const r=d.view,c=1-2*a/o.height-r.lift;if(c>=0)return null;const l=(i-r.eye)*r.sy/c,w=(2*e/o.width-1)*l/r.sx;return{z:l,x:r.x+w*Math.cos(r.angle)+l*Math.sin(r.angle),y:r.y-w*Math.sin(r.angle)+l*Math.cos(r.angle)}}function ea(e,a,o){const i=mt(e,a,o,ki.level);if(!i)return null;const{x:r,y:c,z:l}=i;return l<14&&Ja(r,c)<.95&&Math.abs(r)>(Math.abs(c-14.4)<1.8?2.25:1.05)?{x:r,y:c}:null}let ue=-9;function It({x:e,y:a}){O||I-ue<1.2||(ue=I,d.feed(e,a,I),bt({key:"v0",text:[Dt[0][0],Dt[0][1],Dt[0][3]],at:()=>null}))}et.onclick=()=>{if(ft("feed"))return;if(s===9)return S();const e={x:f+3.3*Math.sin(m),y:h+3.3*Math.cos(m)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=Ja(e.x,e.y)<.8&&Math.abs(e.x)>2.4;It(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(h<8.4||h>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function n(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,r=ht(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),c=r.find(w=>w.moving!==void 0||w.gap<w.r*.5),l=ea(o,i,a);if(c)bt(c);else if(l&&!O)It(l);else if(r.length)bt(r[0]);else return!1;return!0}function u(e){const{name:a,said:o}=d.waves.turn(I,e,O);return be("Wave room",a,o),O?re():sa(),o}const k=()=>M([Mt.x,Mt.y,Mt.top+.34],ln,e=>d.waves.wake(e),{name:"Wave room",hours:{names:cn.map(({name:e})=>e),now:()=>d.waves.hour,turn:u}}),x=()=>M(Bt.screen,Bt.keys,e=>d.helm.wake(e),{name:"Tide hall",lab:!0});function M(e,a,o,i){const r=s,c=()=>{const j=pe(e,.17,y.getBoundingClientRect()),ge=y.getBoundingClientRect();Qe(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:j&&{x:ge.left+j.x,y:ge.top+j.y,r:2*j.r},wake(Me){if(o(Me),!(!F||s!==r)){if(Qe(),Me||(J=0),!O&&!V.matches)return Fe();J!==null&&$e(J),J=null,re()}}}}))},l=R||p?.between?X:{x:f,y:h};let w=!0;for(let j=0;j<=20;j++)w&&=Xe(l.x+(a.x-l.x)*j/20,l.y+(a.y-l.y)*j/20);if(!w)return c();const A=Math.atan2(Math.sin(a.face-m),Math.cos(a.face-m)),Y=()=>{$e(.3),c()};ve({x:a.x,y:a.y,face:m+A,arrived:Y}),V.matches&&Y()}function L(e,a,o){const i=mt(e,a,o,Ct.level);return!i||i.x<Ct.x[0]||i.x>Ct.x[1]||i.y<Ct.y[0]||i.y>Ct.y[1]||!vn(f,h,i.x,i.y)?!1:(d.waves.touch(i.x,i.y,.05,.22),$("bell"+so(i.x,i.y)),O&&re(),!0)}function S(){const[e,a]=mn(f,h,m);d.waves.touch(e,a,.05,.22);const o=so(e,a);$("bell"+o),be("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function z(e,a,o){const i=d.view,r=(2*e/o.width-1)/i.sx,c=Math.cos(i.angle),l=Math.sin(i.angle);return[l+r*c,c-r*l,(1-2*a/o.height-i.lift)/i.sy]}function D(e,a,o){return[[Bt.z,.4],[.6,.3]].some(([i,r])=>{const c=pe([Bt.x,Bt.y,i],r,o);return c&&Math.hypot(c.x-e,c.y-a)<c.r})}function T(e,a,o){const i=d.view,[r,c,l]=z(e,a,o),w=pe([Mt.x,Mt.y,Mt.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&Ma(i.x,i.y,i.x+r*w.z,i.y+c*w.z)||un(i.x,i.y,r,c,l,i.eye)}function _(e,a,o){return T(e,a,o)?(k(),!0):L(e,a,o)}const $=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let H,le;function G(){if(s!==9){H=le=void 0;return}const e=d.waves.time,a=yn(e),o=xn(e);if(a-H===1&&$("lap"),o-le===1){const i=bn(o);d.waves.touch(...gn[i],.03,.13),$("drip"+i)}[H,le]=[a,o]}const K=document.createElement("i");K.className="footing",K.hidden=!0;function ve(e){if(!p?.aboard){if(me(),R||p?.between)return je(()=>ve(e));ae=oe=ye=ie=0;for(const[a,o]of ne)o.down||ne.delete(a);if(V.matches)return Xe(e.x,e.y)&&(f=e.x,h=e.y,m=e.face??m,e.face!==void 0&&(J=null,$e(0))),re();e.face!==void 0&&(J=0),p={...e,from:Math.hypot(e.x-f,e.y-h),stuck:0},Fe()}}function Re(e,a){p={...e,between:!0,from:Math.hypot(e.x-f,e.y-h),low:W,stuck:0,arrived:a},V.matches?Oe():Fe(),ta()}function Oe(){if(!p?.between)return;const{x:e,y:a,eye:o,face:i,arrived:r}=p;[f,h,W,m]=[e,a,o,i??m],p=null,ta(),r?.(),re()}function Ze(e){ae=oe=ye=ie=0,p?.between||(X={x:f,y:h}),R=e,J=e.aim;const a=Math.atan2(Math.sin(e.face-m),Math.cos(e.face-m));Re({...e,face:m+a}),be(Q[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function je(e){if(!R){p&&(p.arrived=e);return}R=null,Re({...X,eye:nt},e),De.forEach((a,o)=>{a.textContent=at[o]}),se=void 0}const ot={10:{by:(e,a,o)=>ce.benchBy(e,a,o),on:(e,a)=>ce.onBench(e,a),way:(...e)=>ce.upperWay(...e),tops:[.46]},6:{by:Fi,on:Si,tops:[.84,.42]},9:{by:dn,ahead:pn,on:(e,a)=>wn(e,a)&&Ma(f,h,e,a),way:hn,tops:[.45,0]}};function Gt(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const Aa=()=>ot[s]?.by(f,h)??ot[s]?.ahead?.(f,h);function ta(){t.classList.toggle("seated",!!(R||p?.between));const e=!R&&(p?.between||!Aa())?"":R?"Stand up":"Sit down";(ze.hidden?!e:ze.textContent===e)||(e||Gt(ze),ze.hidden=!e,e&&(ze.textContent=e))}ze.onclick=()=>{if(R)return je();const e=!p?.between&&Aa();e?.eye?Ze(e):e&&Ra(e)};function Ot(e,a,o){if(R||!ot[s])return!1;const{by:i,on:r,tops:c}=ot[s],l=c.map(A=>mt(e,a,o,Z+A)).find(A=>A&&A.z<16&&r(A.x,A.y));if(!l)return!1;const w=i(f,h);return w&&Math.hypot(w.x-l.x,w.y-l.y)<1.2?(Ze(w),!0):Ra(l)}function Ra(e){const{by:a,way:o}=ot[s],i=[];for(let A=0;A<6.28;A+=.2)for(const Y of[.7,.95,1.2]){const j={x:e.x+Y*Math.sin(A),y:e.y+Y*Math.cos(A)};Xe(j.x,j.y)&&i.push({...j,off:Math.hypot(j.x-f,j.y-h)})}if(!i.length)return!1;const r=i.reduce((A,Y)=>Y.off<A.off?Y:A),c=()=>{const A=a(f,h,2);A&&Math.hypot(A.x-e.x,A.y-e.y)<2&&Ze(A)},l=p?.between?X:{x:f,y:h},w=!V.matches&&o?.(l.x,l.y,r.x,r.y)||[[r.x,r.y]];return ut(w,c),V.matches&&c(),!0}function ut(e,a,o={}){if(V.matches)return ve({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=r=>{if(V.matches)return ut(e,void 0,o),a?.();const[c,l]=e.shift();ve({...e.length?{}:o,led:o.led,x:c,y:l,speed:r,passing:e.length>0,arrived:e.length?i:a})};i(0)}function Fa(e,a,o){if(s<0||s===10||s===fo)return!1;const i=d.view,[r,c,l]=z(e,a,o);if(!In(s,i.x,i.y,r,c,l,i.eye))return!1;const w=Ta.at(s);return s!==9||Ma(i.x,i.y,i.x+r*(w-i.y)/c,w)&&!T(e,a,o)}function bo(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=d.view;if(V.matches)return e();ve({x:0,y:-5.8,face:a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),arrived:e})}function go(e,a,o){const i=(l,w)=>{const A=pe(l,w,o);return A&&Math.hypot(A.x-e,A.y-a)<A.r?A.z:1/0},r=wt.map(l=>({...l,far:i([l.x,l.y,l.z],l.size*.51)}));r.push({far:Math.min(...[.6,1.5,2.4].map(l=>i([ee.x,ee.y,l],.72))),lift:!0}),vt.hidden||r.push({...Je,far:i([Je.x,Je.y,Je.z],Je.reach),arrived:()=>vt.click()});const c=r.reduce((l,w)=>w.far<l.far?w:l);return c.far<1/0?c:null}function ko({turn:e,stand:a,arrived:o,lift:i}){if(i)return oa();const r=d.view.angle,c=r+Math.atan2(Math.sin(e-r),Math.cos(e-r));ve({x:a*Math.sin(e),y:a*Math.cos(e),face:c,arrived:o}),V.matches&&o?.()}const Sa=1.5,aa=t.querySelector(".enter-room"),Ia={},La=(e,a)=>Ia[e]??=a().finally(()=>{delete Ia[e]});function _a(e){let a;const o=new Promise((i,r)=>{a=setTimeout(()=>r(Error("The rooms upstairs did not come in time")),3e4)});return Promise.race([Mo(e),o]).finally(()=>clearTimeout(a))}async function Mo(e){po(e)!==void 0&&await Promise.race([d.sky.prepare(po(e)).then(()=>{F&&s===e&&O&&re()},a=>{q.signal.aborted||console.warn("The night sky did not load",a)}),new Promise(a=>setTimeout(a,6e3))]),e>=10&&e<13&&!ce&&await La("gallery",async()=>{const a=await import("./upper.js?v=e4dd4bfa01");q.signal.aborted||(d.raise(a),ce=a)}),xo[e]&&!Q[e]&&await La(e,async()=>{const a=await xo[e](d,{time:()=>I,still:()=>O,here:()=>F&&s===e,sing:$,paint:()=>{O?re():Fe()},lookUp(o){O?$e(o):J=o},horizon:wo,space:To,go:Eo,walking:()=>!!p,leave:()=>t.dispatchEvent(new CustomEvent("leave")),walk:(o,i,r)=>ut(o,i,{face:it(r),led:!0}),rename(o,i){({play:Ne,feed:et,sail:Ue,identify:Ce})[o].textContent=i},say(o,i,r){be(Q[e].title,o,i),r&&(De[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+r})),tt.shown()||Gt(t.querySelector(".compass")))}});q.signal.aborted||(Q[e]=a,ot[e]=a.seats)})}function Eo({x:e,y:a,face:o},i){R||p?.between||U||(se&&(se={x:e,y:a}),ut(i(f,h,e,a),void 0,{face:it(o),led:!0}))}function To(){Lt(),tt.reset();const{left:e,top:a,width:o,height:i}=y.getBoundingClientRect(),r=Math.min(720,o-(o>i?184:32)),c=(o-r)/2;let l=12,w=i-12;for(const ge of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const Me=ge.getBoundingClientRect();!Me.width||Me.right-e<c||Me.left-e>c+r||(Me.top+Me.bottom<2*a+i?l=Math.max(l,Me.bottom-a):w=Math.min(w,Me.top-a))}const A=Math.max(8,Math.min(30,(w-l)*.1-8)),Y=l+A,j=Math.max(120,w-A-Y);return{y:Y,w:r,h:j,width:o,height:i}}const it=e=>m+Math.atan2(Math.sin(e-m),Math.cos(e-m));function qa(e){Gt(aa),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),wa()}const $a=e=>queueMicrotask(()=>$(e));function oa(){if(U||p?.aboard)return;const e=s<0,a=fe={told:!ce},o=e?ee.stand:8.45,[i,r]=ga(0,o),c=e?ee.turn:ee.turn+Math.PI;a.told?be("The lift","On its way","It will be here in a moment."):e&&se&&Te(),_a(10).then(()=>{if(!F||U||fe!==a)return;if(me(),V.matches)return R?je(()=>gt(e)):gt(e);const l=()=>{X={x:i,y:r},Re({x:ee.x,y:ee.y,eye:nt,face:it(c),aboard:!0},()=>Na(e))};e?ve({x:i,y:r,face:it(c),arrived:l}):ut(ce.upperWay(f,h,i,r),l,{face:it(c)})}).catch(()=>{!F||fe!==a||(fe=null,be("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function Na(e){U={up:e,t:0,rate:1,rung:!1},e&&qa(10),Gt(aa),aa.hidden=!0,$a("lift"),be("The lift",e?"Going up":"Going down",e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster."),Fe()}function zo(e){U.t+=e*U.rate;const{hoist:a,ground:o,inward:i,done:r}=ka(U.up,U.t);if(d.hoist.splice(0,3,...a),Z=o,!U.turned){const c=it(ee.turn+(i?Math.PI:0));m+=(c-m)*(1-Math.exp(-e*U.rate/.75))}!U.rung&&U.t>1.1+8.5&&(U.rung=!0,$a("arrive")),r&&Ao()}function Ao(){const{up:e}=U,[a,o]=ga(0,e?8.2:ee.stand-.3);gt(e,!0),[f,h]=[ee.x,ee.y],Re({x:a,y:o,eye:nt,face:e?it(ee.turn+Sa):m,slow:.6},()=>{})}function gt(e,a){U=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),d.hoist.splice(0,3,...ka(e,99).hoist),Z=e?ee.up:0,e!==(s===10)?qa(e?10:-1):De.forEach((o,i)=>{o.textContent=at[i]}),se=void 0,!a&&([f,h]=ga(0,e?8.2:ee.stand-.3),m=e?ee.turn+Sa:ee.turn+Math.PI,re())}const Ro=(e,a,o)=>ce.portals.find(({turn:i,r})=>[.7,1.5,2.2].map(l=>pe([r*Math.sin(i),r*Math.cos(i),Z+l],.85,o)).some(l=>l&&Math.hypot(l.x-e,l.y-a)<l.r));function Fo({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(V.matches)return i();ut(ce.upperWay(f,h,a*Math.sin(e),a*Math.cos(e)),i,{face:it(e)})}const So=(e,a,o)=>[.6,1.5,2.3].some(i=>{const r=pe([ee.x,ee.y,Z+i],.72,o);return r&&Math.hypot(r.x-e,r.y-a)<r.r});function Io(e,a,o){const i=Ro(e,a,o);if(i)Fo(i);else if(So(e,a,o))oa();else if(!Ot(e,a,o))return Lo(e,a,o);return!0}function Lo(e,a,o){const i=mt(e,a,o,Z);if(!i||i.z>24)return!0;const r=Math.hypot(i.x,i.y),c=Math.max(7.6,Math.min(9.6,r));return r<6||r>11.5||!Xe(i.x*c/r,i.y*c/r)||ut(ce.upperWay(f,h,i.x*c/r,i.y*c/r),void 0,{marked:!0}),!0}const _o=(e,a,o)=>Q[s].tap(e,a,[d.view.x,d.view.y,d.view.eye],z(e,a,o),i=>qo(i,o));function qo(e,a){const o=d.view,i=e[0]-o.x,r=e[1]-o.y,c=i*Math.sin(o.angle)+r*Math.cos(o.angle);if(c<.2)return null;const l=(i*Math.cos(o.angle)-r*Math.sin(o.angle))*o.sx/c,w=(e[2]-o.eye)*o.sy/c+o.lift;return Math.abs(l)>1||Math.abs(w)>1?null:{x:(l+1)/2*a.width,y:(1-w)/2*a.height}}function $o(e,a,o){const i=mt(e,a,o,0);if(!(!i||i.z>16))for(let r=1;r>.1;r-=.03){const c={x:f+(i.x-f)*r,y:h+(i.y-h)*r,marked:!0};if(Xe(c.x,c.y))return ve(c)}}const No={3:(e,a,o,i)=>{const r=D(a,o,i);return r&&x(),r},6:(e,a,o,i)=>Jt(e)||Ot(a,o,i),7:e=>n(e),9:(e,a,o,i)=>_(a,o,i)||Ot(a,o,i),10:(e,a,o,i)=>Io(a,o,i)};function Uo(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if(U){U.rate=4;return}if(Fa(o,i,a))return bo();if(Q[s]?_o(o,i,a)||Ot(o,i,a):No[s]?.(e,o,i,a))return;if(Se[s]&&!O){const{at:c,reach:l}=Se[s],w=pe(c,l,a);if(w&&Math.hypot(w.x-o,w.y-i)<w.r)return He()}const r=s<0&&go(o,i,a);r?ko(r):Go(o,i,a)||$o(o,i,a)}function Po(){const e=ht(y.getBoundingClientRect());e.length&&e.every(a=>dt.has(a.key))&&(dt=new Set(we?[we.key]:[])),bt(e.find(a=>!dt.has(a.key))??e[0])}Ce.onclick=()=>{if(ft("identify"))return;if(s===7)return Po();const e=d.poses(),a=y.getBoundingClientRect();for(let o=1;o<=Ut.length+pt.length;o++){const i=(_e+o)%(Ut.length+pt.length),r=i-Ut.length,c=r>=0&&Ft(r,a);if(c)return St(r,c);if(r>=0)continue;const l=Pt.slice(0,i).reduce((Y,j)=>Y+j,0);let w=-1,A=1/0;for(let Y=l;Y<l+Pt[i];Y++){const j=qe(Y,e,a),ge=j&&Math.hypot(j.x-a.left-a.width/2,j.y-a.top-a.height/2);j&&ge<A&&(A=ge,w=Y)}if(w>=0)return Ge(w)}Ge(-1),_e=-1,be("Species guide","No animals in view","Turn toward the glass, then press Identify again."),O&&re()};function Bo(){if(!se||p?.led||Math.hypot(f-se.x,h-se.y)<3)return;const e=d.poses(),a=y.getBoundingClientRect(),o=()=>{for(let i=0;i<Dt[0][2]*8;i+=8)if(pe([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(s===6?we?Ft(we.bones,a):Ke>=0&&qe(Ke,e,a):we&&(we.key==="v0"?o():pe(we.at(),.3,a)))){if(s<0)return Te();De.forEach((i,r)=>{i.textContent=at[r]}),se=we=void 0,Ke=-1,d.choose(-1)}}function Lt(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",F&&e.target.tagName!=="SELECT"&&Object.hasOwn(ha,e.code)),clearTimeout(yt),F&&Ea(s)&&(yt=setTimeout(function a(){b||[...ne.values()].some(o=>o.down)?yt=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,Lt,{passive:!0,...g});let Ua=0,Pa,ia,na,ra;function sa(){clearTimeout(Pa);const e=performance.now(),a=120-(e-Ua);if(a>0){Pa=setTimeout(()=>{F&&sa()},a);return}Ua=e;let o=0;if(s===6){const r=d.poses();for(const c of[0,2])for(let l=Qa[c]*8;l<(Qa[c]+Pt[c])*8;l+=8)o=Math.max(o,1-(Math.hypot(r[l]-f,r[l+1]-h,r[l+2]-W)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[f,h,m,s,o,s===7?Wi(f,h):"stone",d.waves.hour]}));const i=(r,c,l)=>(r-c>0&&r-c<3&&t.dispatchEvent(new CustomEvent("cue",{detail:l})),r);s===7?(ia=i(Math.floor(I/Yi),ia,"spout"),na=i(mo(I),na,"frog"+Pn(mo(I)))):ia=na=void 0,s===1?ra=_n(I).map(([r,c],l)=>i(c,ra?.[l],r)):ra=void 0}function Co(){const e=we?.at(),a=e&&pe(e,.3,y.getBoundingClientRect());Ve.hidden=!a,a&&(Ve.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=p?.marked&&pe([p.x,p.y,Z],.3,y.getBoundingClientRect());K.hidden=!o,o&&(K.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function Ba(){let e=-1;const a=Math.hypot(Je.x-f,Je.y-h);return!vt.hidden&&a<1.5&&((Je.x-f)*Math.sin(m)+(Je.y-h)*Math.cos(m))/a>.85&&(e="book"),wt.forEach(({x:o,y:i,r,stand:c},l)=>{const w=Math.hypot(o-f,i-h);w<r-c+.7&&((o-f)*Math.sin(m)+(i-h)*Math.cos(m))/w>.92&&(e=l)}),ca(ee.x,ee.y,2.5,.9)&&(e="lift"),e}let _t=-1,qt=-1,kt,la;const Ca=()=>({...d.shot,lift:d.shot.lift+de-d.shot.look,camera:[f,h,Math.sin(m),Math.cos(m),d.shot.camera[4]]});function Do(){if(!zt(s)||!d.shot||d.shot.room!==s){Ga();return}const e=Math.max(0,Math.min(1,(-de-.12)/.45));if(e<.5&&!(kt&&J!==null)){Ga(),d.sky.look(-1,e);return}const a=kt&&Math.hypot(de-kt[0],m-kt[1])<.12?qt:d.sky.nearest(s,Ca(),0,.12);d.sky.look(a,e),a!==_t&&(_t=a,clearTimeout(la),la=setTimeout(()=>{!F||_t!==a||!zt(s)||(Da(a),O&&re())},450))}function Da(e){const a=d.sky.figures?.[e];!a||e===qt||(qt=e,be("The night sky",a.name,a.means+(a.star?". Its brightest star is "+a.star+".":".")+" Seen from "+Dn[s].from+"."))}function Ga(){clearTimeout(la),kt=void 0,_t=-1,!(qt<0)&&(qt=-1,!(De[0].textContent!=="The night sky"||!at)&&(De.forEach((e,a)=>{e.textContent=at[a]}),se=void 0))}function Go(e,a,o){if(!zt(s)||!d.shot)return!1;const[,,i]=z(e,a,o);if(i<.06)return!1;const r=d.sky.nearest(s,Ca(),2*e/o.width-1,1-2*a/o.height,.24);if(r<0)return!1;const c=Math.min(de,-.45);return O?$e(c):J=c,kt=[c,m],_t=r,Da(r),O?re():Fe(),!0}let Oa;const Oo=setInterval(()=>{F&&!P&&!document.hidden&&ya(s)&&Oa!==xa()&&re()},1e3);q.signal.addEventListener("abort",()=>clearInterval(Oo),{once:!0});function re(e=0,a=pa){if(F&&(cancelAnimationFrame(Wt),Q[s]?.ground&&(Z=Q[s].ground(f,h)),Q[s]?.moved?.(f,h),!!F)){Oa=ya(s)&&xa(),d.still=O||V.matches,Do();try{d(f,h,m,s,I,ne.size||b||ja(),e,Le(),de,Z+W)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}if(tt.draw(s,f,h,m,Ea(s)?Math.floor(I*8):0),Bo(),Co(),Ae(se?_e:-1,Ke<0?0:d.poses()[Ke*8+5]),G(),sa(),ta(),!(U||p?.between&&s===10||t.dataset.space!==String(s))){if(s===10)return E(jo());s<0&&E(Ba())}}}function ca(e,a,o,i){const r=Math.hypot(e-f,a-h);return r<o&&((e-f)*Math.sin(m)+(a-h)*Math.cos(m))/r>i}function jo(){if(ca(ee.x,ee.y,4.6,.9))return"lift";const e=ce.portals.find(({turn:a,r:o})=>ca(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function Xe(e,a){return s===7?wi(e,a):s===6?Ai(e,a):s===8?zn(e,a):s===9?fn(e,a):s===10?ce.upperPath(e,a):Q[s]?Q[s].path(e,a):s<0?An(e,a):vi(s,e,a)}let jt=0;function Xo(e){const a=t.querySelector(".quality");jt=a.value==="uhd"&&e>1e3?jt+1:0,!(jt<2)&&(jt=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function Wo(e){const a=new Map;for(const[o,i]of ne){const r=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(r,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&ne.delete(o)}return a}function Yo(e,a){if(V.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=r=>Math.abs(r)<.004?0:r;return ae=i(ae+(a.forward/e-ae)*o),oe=i(oe+(a.right/e-oe)*o),ye=i(ye+(a.turn/e-ye)*o),Ee=i(Ee+(a.nod/e-Ee)*o),!b&&ie&&(m+=ie*e,ie*=Math.exp(-e/.2),Math.abs(ie)<.015&&(ie=0)),{forward:ae*e,right:oe*e,turn:ye*e,nod:Ee*e}}function Ho(e,{turn:a,nod:o}){m+=a*1.85,$e(de+o*1.3),J!==null&&($e(V.matches?J:de+(J-de)*(1-Math.exp(-e/.24))),Math.abs(J-de)<.004&&($e(J),J=null))}const fa=()=>Q[s]?.pace??1;function Ko(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),r=2.7*fa()/i*Math.min(1,e/(Math.hypot(a,o)||1)),c=r*(a*Math.sin(m)+o*Math.cos(m)),l=r*(a*Math.cos(m)-o*Math.sin(m));for(let w=0;w<i;w++)Xe(f+c,h)&&(f+=c),Xe(f,h+l)&&(h+=l)}function Vo(e){p?.between&&e.turn&&(p.face=void 0);const a=!p||p.between&&Math.hypot(p.x-f,p.y-h)<.02;R&&a&&(e.forward||e.right)&&je()}function Zo(e){const a=(i,r)=>(e.get(i)||0)-(e.get(r)||0);e.size&&!p?.between&&(p=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(J=null),Vo(o),(p?.between||R||U)&&(o.forward=o.right=0),U&&(e.size||b)&&(U.turned=!!(o.turn||b)),o}function da(e){if(P=0,!F||ma||!t.open||document.hidden)return;if(!ne.size&&!b&&e-te<12){P=requestAnimationFrame(da);return}const a=Math.max(0,Math.min(.15,(e-te)/1e3));Xo(e-te),te=e;const o=Wo(a),i=Yo(a,Zo(o));Ho(a,i),p&&Jo(a),U&&zo(a),Ko(a,i);const r=Le();r&&(I+=a),ct(),re(a),F&&(o.size||r||ja())&&(P=requestAnimationFrame(da))}const ja=()=>!!(p||U||ae||oe||ye||ie||Ee||J!==null);function $e(e){de=Math.max(-.95,Math.min(.95,e));const a=Math.abs(de)>.25;a!==(Ie.dataset.away==="true")&&(Ie.dataset.away=a,Ie.textContent=a?"Look ahead":"Look up")}Ie.onclick=()=>{J=Ie.dataset.away==="true"?0:-.8,Fe()};function Qo(e,a){if(a<=1e-6)return 0;const o=[f,h],i=Math.max(1,Math.ceil(e/.1)),r=(p.x-f)/a*e/i,c=(p.y-h)/a*e/i;for(let l=0;l<i;l++){const w=f+r,A=h+c;(p.between||Xe(w,h))&&(f=w),(p.between||Xe(f,A))&&(h=A)}return Math.hypot(f-o[0],h-o[1])}function Jo(e){const a=Math.hypot(p.x-f,p.y-h);p.face!==void 0&&(m+=(p.face-m)*(1-Math.exp(-e/(p.slow??.28)))),p.between&&(W=p.eye+(p.low-p.eye)*(p.from?Math.min(1,a/p.from):0)),p.speed=Math.min((p.speed??0)+e*(p.between?3:7),p.between?1.3:2.7*fa(),p.passing?2.7*fa():.25+a*2.6);const o=Math.min(a,p.speed*e);p.stuck=Qo(o,a)<o*.3?p.stuck+e:0,!(p.face!==void 0&&Math.abs(p.face-m)>=.004)&&(a<(p.passing?.3:.02)||!p.between&&p.stuck>.25)&&Xa()}function Xa(){if(p.between)return Oe();const{arrived:e,speed:a}=p;p=null,e?.(a)}function ei(){p&&!p.between&&(Xe(p.x,p.y)&&([f,h]=[p.x,p.y]),m=p.face??m),p&&Xa(),U&&gt(U.up),re()}function Fe(){P||(te=performance.now(),P=requestAnimationFrame(da))}function Qe(){U&&gt(U.up),p?.aboard&&Object.assign(p,X),p?.between&&(p.arrived=void 0,Oe()),ne.clear(),$t(),b=p=J=null,ae=oe=ye=ie=Ee=0,cancelAnimationFrame(P),P=0,Lt()}const ha={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function Wa(e){if(Object.hasOwn(ha,e.code)){if(e.type==="keyup")return At(e.code);e.target.tagName==="SELECT"||!F||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),lt(e.code,ha[e.code]))}}t.addEventListener("keydown",Wa,g),t.addEventListener("keyup",Wa,g),window.addEventListener("blur",Qe,g);let ma=!1;function ua(){xe(),F&&!P&&re()}document.addEventListener("visibilitychange",()=>{Qe(),document.hidden||ua()},g),window.addEventListener("focus",ua,g);const Xt=[...t.querySelectorAll("[data-walk]")];function $t(){const e=new Set([...ne.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of Xt)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of Xt)e.onpointerdown=a=>{a.button!==0||!F||(e.setPointerCapture(a.pointerId),lt(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(ne.get(a.pointerId).touch=!0,$t()))},e.onpointermove=a=>{const o=ne.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),r=Xt.includes(i)?i.dataset.walk:null;r!==o.action&&((r==="up"||r==="down")&&me(),o.action=r,o.remaining=0,$t())},e.onpointerup=a=>{At(a.pointerId),$t()},e.onpointercancel=e.onlostpointercapture=a=>{ne.get(a.pointerId)?.down&&ne.delete(a.pointerId),$t()},e.onclick=a=>{a.detail||!F||(lt(e,e.dataset.walk),At(e))};const Ya=e=>e.pointerType==="touch"?10:6;y.onpointerdown=e=>{b||e.button!==0||(y.setPointerCapture(e.pointerId),ie=0,J=null,b={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},y.onpointerup=e=>{const a=Math.abs(e.clientX-b?.from[0]);if(b?.id===e.pointerId){if(!b.turned&&!b.tilted&&a<Ya(e))return Uo(e);de&&Math.abs(de)<.1&&(J=0),!V.matches&&b.turned&&e.timeStamp-b.stamp<60&&(ie=Math.max(-2.6,Math.min(2.6,b.rate)))}},y.onpointermove=e=>{if(!b&&e.pointerType==="mouse"){const i=y.getBoundingClientRect();y.style.cursor=Fa(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(b?.id!==e.pointerId)return;Math.abs(e.clientX-b.from[0])>=Ya(e)&&(b.turned=!0),!b.tilted&&Math.abs(e.clientY-b.from[1])>=24&&(b.tilted=!0,b.y=e.clientY),b.tilted&&($e(de-(e.clientY-b.y)*2/y.clientHeight),b.y=e.clientY);const a=(b.x-e.clientX)*3/y.clientWidth,o=Math.max(1,e.timeStamp-b.stamp)/1e3;m+=a,b.turned&&p&&(p.face=void 0),b.rate+=(a/o-b.rate)*Math.min(1,o/.05),b.stamp=e.timeStamp,b.x=e.clientX,Fe()},y.onlostpointercapture=e=>{b?.id===e.pointerId&&(b=null,Fe())},y.addEventListener("webglcontextlost",()=>pa("lost"),g),t.querySelector(".quality").addEventListener("change",()=>re(),g);let Wt;const Ha=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,Wt=requestAnimationFrame(()=>pa(o))};re(0,a),F&&e&&Q[s]?.reshaped()&&re(0,a)});Ha.observe(y);function Ka(){F=!1,cancelAnimationFrame(Wt),Qe(),q.abort(),d.sky.close(),Ha.disconnect(),tt.remove(),Ae.remove(),Ve.remove(),K.remove(),y.remove();for(const e of[Ye,et,Ne,Ue,Ie,ze,Ce,...Xt])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;d.close()}function pa(e){C(e),Ka()}y.hidden=!0,t.prepend(y,K);function wa(){Ye.hidden=s<0;const e=Q[s]?.buttons;Ce.hidden=e?!e.identify:s!==6&&s!==7,Ce.textContent=e?.identify?.[0]??"Identify",e?Ce.removeAttribute("aria-label"):Ce.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),we=se=void 0,at=De.map(a=>a.textContent),dt.clear(),_e=Ke=-1,d.choose(-1),d.begin(null),Pe=null,Se[s]&&(Ne.textContent=Se[s].label),s===9&&(Ne.textContent="Use the computer"),e?.play&&(Ne.textContent=e.play[0]),et.textContent=e?.feed?.[0]??(s===9?"Touch the water":"Feed the koi"),Ue.textContent=e?.sail?.[0]??"Use the computer",y.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),xe()}return{dispose:Ka,prepare:_a,takeLift:oa,diagram:()=>Q[s]?.diagram?.(),goInside:()=>Q[s]?.goInside?.(),backUpstairs(){const{turn:e,stand:a}=ce.portals.find(o=>o.room===s);Qe(),R=null,W=nt,[f,h,m]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],d.hoist.splice(0,3,...ka(!0,99).hoist),Z=ee.up,$e(0),tt.reset(),s=10,wa(),re(),F&&!V.matches&&y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),Lt()},hold(e){ma!==e&&(ma=e,e?(me(),Qe()):ua())},enter(e,a,o){U=fe=null,Qe(),R=null,W=nt,tt.reset(),s=o,Z=0,d.hoist.splice(0,3,0,1,0),wa();const{turn:i,stand:r}=wt[e];m=i,f=a?r*Math.sin(m):0,h=a?r*Math.cos(m):0;const c=Q[s]?.stop??(s===6?zi:-4.4);s>=0&&(f=m=0,h=V.matches?c:Q[s]?.start??-5.8),$e(0),Ie.hidden=!1,F=!0,xe(),y.hidden=!1,Q[s]?.enter(O),s===10&&([f,h,m]=[ee.x,ee.y,ee.turn]),s===10&&V.matches?gt(!0):s===10&&Na(!0),re(),F&&!V.matches&&(y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&s!==10&&ve({x:0,y:c})),Lt()},exit(){Ae(-1,0),Ye.hidden=Ce.hidden=et.hidden=Ne.hidden=Ue.hidden=Ie.hidden=Ve.hidden=K.hidden=!0,clearTimeout(yt),t.classList.remove("observing","by-foot"),F=!1,U=fe=null,cancelAnimationFrame(Wt),Qe(),R=null,W=nt,ze.hidden=!0,t.classList.remove("seated"),y.hidden=!0,d.rest()}}}
