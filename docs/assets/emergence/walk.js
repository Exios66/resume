import{portraitCard as pi}from"./field-guide.js?v=2f44c2ed67";import{returnable as wi,begin as Ut,compile as no,sunlight as vi,waterLight as yi,swell as bi,movement as xi,frames as ea,shadowPass as gi,reefPass as ki,finishPass as Mi,netUnit as Ei}from"./render-passes.js?v=1b2231f693";import{compass as zi}from"./compass.js?v=3d5d8b36fc";import{printPass as Ti,hitsPrint as Ai}from"./prints.js?v=4e39982918";import{mailPrints as Ri,lying as Fi,mailLabels as Si}from"./mailpieces.js?v=d2ab10ce57";import{origin as ro,livingLabels as Ii}from"./origins.js?v=446f7778fe";import{panelPrints as Li,panelLabels as qi,introductions as _i,studyLabels as $i}from"./panels.js?v=8da6ad2ae1";import{hasClock as Ta,clockHands as Aa}from"./clock.js?v=7834006b44";import{interior as Ui,hallAdditions as Ni,meshed as Pi,gardenPath as Bi,roomPath as Ci}from"./rooms.js?v=753cc5c5be";import{shoal as Di,reefSources as Gi,species as Nt,counts as Pt,reach as Oi,casters as ji,firsts as so}from"./reef.js?v=90eb6667b4";import{pond as Xi,pondField as lo,overWater as Wi,residents as Yi}from"./garden.js?v=333b90ebd8";import{bathysphere as co,dome as Hi,lamps as ta,signs as We,signSize as fo,screenHigh as ho,curtainHigh as mo,arrival as Ki,aquariumPath as Vi,clearSight as Zi,seatBy as Qi,onSeat as Ji,standing as Ye}from"./aquarium.js?v=0eebe71f5e";import{hung as bt}from"./bones.js?v=da2c8a875d";import{jellySources as en}from"./jellies.js?v=356d015ac5";import{skins as tn,skinSize as uo}from"./skins.js?v=53ffe94bb7";import{glassPass as an,glassSources as on}from"./glass.js?v=1f6262ae1d";import{chandelierPass as nn,chandelierSources as rn,chandelierLight as sn}from"./chandelier.js?v=a5100ca50c";import{creased as ln,surfaces as cn}from"./surfaces.js?v=76a735b4b6";import{paletteSource as fn,librarySource as dn}from"./materials.js?v=cba443cbcc";import{sea as hn,caustics as mn,net as Ra}from"./water.js?v=4099e10017";import{motesPass as un,motesSources as pn}from"./motes.js?v=d0efdd0fa3";import{paving as wn,spoutBeat as vn}from"./places.js?v=2b56a22585";import{acts as Ie,begun as po,glowing as yn,lasts as aa,heads as bn,runsOf as wo,parting as xn}from"./exhibits.js?v=654d97a9dd";import{crowns as gn}from"./flora.js?v=ea2b18a64e";import{wavePass as kn}from"./waveroom.js?v=3d5a4b1e39";import{helm as Bt}from"./helm.js?v=8dc41fafef";import{anthill as Ct}from"./anthill.js?v=d8d141c764";import{monitor as vo,onMonitor as yo}from"./mailscreen.js?v=baa7130ba5";import{tubePass as Mn,tubeSources as En,tubeLight as Fa}from"./tube.js?v=926b313622";import{lift as $,liftPass as zn,liftSources as Tn,hoisted as An,cabLight as Rn,galleryLight as Fn,liftWell as Sn,byLift as ct,fromLift as In,journey as Sa,descent as bo,parting as Ln}from"./lift.js?v=71f06c11d3";import{pool as Dt,desk as Et,keyboard as qn,hours as _n,wavePath as $n,waveSeat as Un,waveWay as Nn,waterAhead as Pn,ontoDesk as Bn,seatAhead as Cn,onWaveSeat as Dn,overlooks as Gn,sees as Ia,lapsBy as On,dripsBy as jn,dripAt as Xn,drips as Wn,bellAt as xo}from"./poolroom.js?v=3c6c03a27e";import{carried as Yn,pigeonholes as Hn,letters as Kn,posted as Vn,post as go,mailroomPath as Zn,mailroomWay as Qn,chairBy as ko,onChair as Jn,onDesk as er,seat as tr,gate as Mo,wall as zt}from"./mailroom.js?v=8dc70f62e0";import{cases as ar}from"./cases.js?v=845240b6ef";import{bays as xt,isGallery as La,hallPath as or}from"./bays.js?v=4b0c805008";import{lectern as Je,lecternLamp as ir}from"./lectern.js?v=a0c78a6a78";import{vault as nr}from"./ceiling.js?v=a13c97d990";import{door as qa,pivots as rr,throughDoor as sr}from"./landmarks.js?v=8dc741919d";import{fleet as lr,heard as cr,tags as Tt,masts as oa,mastHigh as fr,runways as ce,taxiway as ke,gates as Eo,terminal as ft,level as _a,movers as dr}from"./airport.js?v=41571452c5";import{lightsPass as hr,lightsSources as mr}from"./lights.js?v=3313144de9";import{croaks as zo,caller as ur}from"./fauna.js?v=3ee9893613";import{gardenLife as pr,gardenSources as wr,visitors as Gt,feeding as vr,feedingLasts as yr,pondLight as br,poolLight as xr}from"./pond.js?v=b85b54dee4";const To={11:[ro("neuron-atlas",{at:[2.52,-6.65,1.53],w:1.3,face:-.362})],12:[ro("psychometric-digital-twin",{at:[1.98,-7.01,1.52],w:1.25,face:0})]},Ao=Object.fromEntries(Object.entries(To).map(([t,[v]])=>[t,{prints:[v.print],tint:[1,.98,.96]}])),Ro=.07,gr=`#version 300 es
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
${xi}
#if hall==8
${Yn}
#endif
#if hall<0
${An}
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
}`,kr=`#version 300 es
#define PLAIN (part<=0)
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${ta.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*dr}];
#endif
${vi}
${yi}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${bi}
${po}
${yn}
${br}
#if hall==7 && PLAIN
${gn}
#endif
#if part==3
${nr}
#endif
#if hall==8
${Hn}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${zt.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${Mo.map(t=>t.toFixed(2)).join(",")})-p;
  float far=dot(to,to);
  sum+=vec3(1.,.70,.56)*(.35+.65*max(0.,dot(n,to*inversesqrt(far))))*8.5/(5.+far);
  to=lampAt-p; far=dot(to,to);
  // The green shade lets the light out below it alone.
  sum+=vec3(1.,.80,.46)*(.3+.7*max(0.,dot(n,to*inversesqrt(far))))*1.5/(.55+far)*smoothstep(-.02,.10,to.z);
  return sum;
}
#endif
#if hall==6
uniform sampler2D grown, lettering;
${hn}
${sn}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ta.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${ta.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
${cn}
#if hall<0 && PLAIN
${dn}
#endif
float cloud(vec3 p) {
  return .53*noise3(p)+.27*noise3(p*2.03+7.1)+.13*noise3(p*4.1+3.7)+.07*noise3(p*8.3+1.9);
}
// Round stars of several sizes on the sphere of view directions, so none line up in rows.
float stars(vec3 d, float scale, float share) {
  vec3 q=d*scale, cell=floor(q);
  float pick=hash(cell.xy+cell.z*vec2(57.,113.));
  if (pick<1.-share) return 0.;
  vec3 at=cell+.5+.5*(vec3(hash(cell.xz+3.),hash(cell.yz+5.),hash(cell.xy+9.))-.5);
  float size=.12+.2*fract(pick*7919.);
  float twinkle=.8+.2*sin(clockTime*1.7+pick*6000.);
  return (1.-smoothstep(size*.3,size,length(q-at)))*(.45+.55*fract(pick*3571.))*twinkle;
}
#if hall==0 || hall==2 || hall==5
// The three rooms built from equations stand inside skies built from equations too. They
// are functions of the view direction, so they have no seams, corners or stretched poles.
vec4 openSky(vec3 d) {
  float t=clockTime*.012;
  if (hall==0) {
    // The observatory: a tilted river of dust between two dark lanes.
    float tilt=dot(d,normalize(vec3(.42,-.2,.88)));
    vec3 q=d*2.6+vec3(t,0.,-t);
    float dust=cloud(q+1.7*cloud(q*1.3));
    float river=exp(-7.*pow(abs(tilt-.34+.24*(dust-.5)),2.));
    float lane=smoothstep(.35,.7,cloud(d*5.2+9.));
    vec3 rgb=mix(vec3(.010,.014,.045),vec3(.022,.040,.115),.5+.5*d.z);
    rgb+=river*dust*mix(vec3(.10,.17,.46),vec3(.52,.30,.48),smoothstep(.42,.72,dust))*(1.-.62*lane);
    float s=stars(d,92.,.010+.03*river)+.7*stars(d,170.,.012+.05*river);
    rgb+=s*mix(vec3(.72,.84,1.),vec3(1.,.86,.66),hash(floor(d.xy*40.)));
    return vec4(rgb,.6*s);
  }
  if (hall==2) {
    // The grove: haze between the fibres, with faint signals crossing it.
    vec3 q=d*1.9+vec3(0.,t*1.6,0.);
    float warp=cloud(q);
    float haze=cloud(q*1.5+2.2*warp);
    float thread=pow(1.-abs(2.*cloud(d*2.4+1.6*warp+vec3(t*2.,0.,0.))-1.),14.);
    vec3 rgb=mix(vec3(.040,.014,.070),vec3(.24,.050,.24),smoothstep(.3,.72,haze));
    rgb+=vec3(.18,.05,.03)*(1.-smoothstep(-.12,.35,d.z))*haze;
    rgb+=vec3(.62,.13,.42)*thread*.34*smoothstep(-.1,.3,d.z);
    float s=stars(d,96.,.010);
    return vec4(rgb+s*vec3(1.,.74,.88),.6*s);
  }
  // The lattice: a cube of cells, some of them switching as the ant would leave them.
  vec3 a=abs(d);
  vec2 f=a.x>a.y && a.x>a.z ? d.yz/a.x : a.y>a.z ? d.xz/a.y : d.xy/a.z;
  float face=a.x>a.y && a.x>a.z ? 3.*sign(d.x) : a.y>a.z ? 7.*sign(d.y) : 11.*sign(d.z);
  vec2 g=(f+1.)*17., cell=floor(g), edge=abs(fract(g)-.5);
  vec2 w=fwidth(g);
  float line=smoothstep(.5-.018-max(w.x,w.y),.5,max(edge.x,edge.y));
  float pick=hash(cell+face*31.);
  float beat=floor(clockTime*.35+pick*9.);
  float on=step(.90,hash(cell+face*31.+beat*vec2(13.,29.)))*(1.-smoothstep(.40,.46,max(edge.x,edge.y)));
  float fade=.35+.65*smoothstep(-.35,.5,d.z);
  vec3 rgb=mix(vec3(.010,.030,.048),vec3(.016,.105,.112),cloud(d*2.1));
  rgb+=(vec3(.03,.15,.14)*line+vec3(.03,.36,.35)*on*(.5+.5*pick))*fade;
  return vec4(rgb,.24*on*fade);
}
#endif
// Each project room looks out on its bay's painting. The sky is a cube, so one painting fills
// each wall flat and undistorted; its neighbours are mirrored, which joins them at the corners.
vec4 paintedSky(vec3 d) {
  // Beyond the mailroom lies the city, as the first bay sees it.
  float k=hall==7 ? 5. : hall==8 ? 0. : float(hall);
  vec2 wall=abs(d.x)>abs(d.y) ? vec2(d.y*sign(d.x),d.z)/abs(d.x) : vec2(d.x*sign(d.y),d.z)/abs(d.y);
  vec2 p=vec2(.5+.5*wall.x,.68-.5*wall.y);
  // Below the horizon the water slides in rows, one texel at a time.
  if (p.y>.69) p.x+=floor(1.6*sin(floor(p.y*448.)*.55+clockTime*1.1)*smoothstep(.69,.9,p.y)+.5)/448.;
  float above=max(0.,-p.y);
  p=1.-abs(1.-abs(p));
  p=clamp(p,.0025,.9975);
  // The moon hangs in the north. The other three walls take the same night without it, from the atlas's lower half.
  vec2 tile=vec2(mod(k,3.),floor(k/3.)+(d.y>=abs(d.x) ? 0. : 2.));
  vec3 rgb=texture(paintings,(p+tile)/vec2(3,4)).rgb;
  // Overhead the painting gives way to its own night: the colour of its top row, and pixel stars.
  if (above>0.) {
    // The darkest of a few places along that row, so that a painted star never tints the whole sky.
    vec3 night=vec3(1.);
    for (int i=0;i<4;i++) night=min(night,texture(paintings,(vec2(.08+.28*float(i),.02)+tile)/vec2(3,4)).rgb);
    vec2 cell=floor(vec2(wall.x,wall.y)*150.);
    float star=step(.9965,fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453));
    night=night*(1.-.5*smoothstep(0.,.9,above))+star*vec3(.42,.46,.44)*fract(cell.x*.37+cell.y*.71);
    rgb=mix(rgb,night,smoothstep(0.,.07,above));
  }
  return vec4(rgb,.5*smoothstep(.84,.97,min(rgb.r,rgb.g)));
}
#if hall==7 && SKY
${xr}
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
#if hall<0
  ${Sn}
#endif
  if (material == 7) {
    color = texture(medal,uv);
    return;
  }
  float az = atan(world.x,world.y);
#if SKY
  if (material == 6) {
    if (hall>=0) {
      vec3 d=normalize(world-vec3(0.,hall==7 ? 9. : 0.,1.8));
#if hall==0 || hall==2 || hall==5
      vec4 sky=openSky(d);
#else
      vec4 sky=paintedSky(d);
#endif
#if hall==1
      // Late, over the airfield: the painting darkens, and its moon and stars do not.
      sky.rgb*=mix(vec3(.40,.44,.62),vec3(1.),smoothstep(.62,.92,min(sky.r,sky.g)));
#endif
      color=vec4(pixelate(sky.rgb),sky.a);
      return;
    }
    float k = mod(floor(az/1.047198+.5),6.);
    float t = k*1.047198;
    vec2 p=vec2(dot(world.xy,vec2(cos(t),-sin(t)))/7.4+.5,1.-(world.z-.2)/7.4);
    p=clamp(p,.0025,.9975);
    color=vec4(texture(paintings,(p+vec2(mod(k,3.),floor(k/3.)))/vec2(3,4)).rgb,0.);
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

    // Reflect this hall's own painting. A steep face can turn the ray back
    // into the next wave; there the water stays teal instead of mirroring sky.
    vec3 r=reflect(-ray,n);
    float skyWeight=smoothstep(-.04,.23,r.z);
    base+=vec3(.14,.29,.36)*grazing*grazing*smoothstep(-.5,.1,toward);
    if(skyWeight>0.) {
      // Keep the cube projection off its pole and out of the star field.
      vec2 wall=dot(r.xy,r.xy)>1e-6 ? r.xy : vec2(0.,.001);
      float up=min(max(r.z,.012),1.25*max(abs(wall.x),abs(wall.y)));
      vec3 sky=paintedSky(vec3(wall,up)).rgb;
      base=mix(base,sky,(.085+.48*fresnel)*skyWeight);
    }
    vec3 moon=normalize(vec3(0.,1.,.34));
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
    vec3 mirror=paintedSky(reflect(ray,wave)).rgb;
    float moon=pow(max(0.,dot(reflect(ray,wave),normalize(vec3(-.58,.37,1.)))),140.)*lit(vec3(0,0,1));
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
  ${fn}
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
    // The bays are counted from 0 to 5, so that the south one is the same on both sides of the turn's end.
    float bay=mod(round(atan(world.x,world.y)/1.0471976),6.), turn=bay*1.0471976;
    vec2 front=-vec2(sin(turn),cos(turn)), away=world.xy+5.4*front;
    if (dot(away,away)<2.6) {
      n.xy=normalize(away+1e-6)*length(n.xy)*sign(dot(away,n.xy));
      if (side.z<.9) p=vec2(1.25*atan(front.x*away.y-front.y*away.x,dot(front,away)),world.z)+2.3*bay;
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
    float wash=1.05*smoothstep(${(zt.low-1.2).toFixed(2)},${(zt.low+zt.rows*zt.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${zt.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${Tt[0]})<.002 || abs(phase-${Tt[1]})<.002 || abs(phase-${Tt[2]})<.002, tarmac=world.z<${(_a+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(ke.x-ke.half-.25).toFixed(2)})*step(q.y,${ft.y.toFixed(2)}), way=(1.-smoothstep(${ke.half.toFixed(2)}+.25,${ke.half.toFixed(2)}+.25+aw,abs(ax-(${ke.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(ce.east.half+.3).toFixed(2)},${(ce.east.half+.3).toFixed(2)}+aw,abs(ax-(${ce.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${ke.x.toFixed(2)},ax);
    vec2 slab=paving(q,vec2(1.9,1.9));
    float worn=cloud(vec3(q*.55,1.)), wetness=smoothstep(.42,.66,cloud(vec3(q*vec2(.8,.35),7.)));
    vec3 grass=vec3(.018,.044,.034)*(.6+.9*noise(q*vec2(9.,5.))), asphalt=vec3(.050,.056,.074)*(.75+.55*worn), concrete=vec3(.120,.124,.140)*(.82+.26*slab.y)*(1.-.45*slab.x)*(.85+.3*worn);
    base=mix(grass,asphalt,max(way,max(strip,yard)));
    base=mix(base,concrete,apron);
    // Rubber, where the wheels come down.
    if (q.x>0.) base*=1.-.45*strip*smoothstep(${(ce.east.to-14).toFixed(1)},${(ce.east.to-7).toFixed(1)},q.y)*(1.-smoothstep(${(ce.east.to-5).toFixed(1)},${(ce.east.to-1).toFixed(1)},q.y))*(1.-smoothstep(.35,.75,abs(abs(ax-(${ce.east.x.toFixed(2)}))-.45)));
    // Paint: white on the runways, yellow for the way to a gate.
    float r=abs(ax-(${ce.east.x.toFixed(2)})), white=0., yellow=0., top=q.x>0. ? ${ce.east.to.toFixed(2)} : ${ce.west.to.toFixed(2)};
    float within=step(${ce.east.from.toFixed(2)},q.y)*step(q.y,top);
    white=within*(1.-smoothstep(.045,.045+aw,abs(r-2.12)));
    white=max(white,within*(1.-smoothstep(.055,.055+aw,r))*(1.-smoothstep(.30,.30+e.y,abs(fract(q.y/2.4)-.5)*1.)));
    float keys=(1.-smoothstep(.27,.27+aw/.52,abs(fract(r/.52)-.5)))*step(r,1.95)*step(.16,r);
    white=max(white,keys*max(step(top-2.1,q.y)*step(q.y,top-.35),step(${ce.east.from.toFixed(2)}+.35,q.y)*step(q.y,${ce.east.from.toFixed(2)}+2.1)));
    white=max(white,within*(1.-smoothstep(.30,.30+aw,abs(r-1.0)))*(1.-smoothstep(.75,.75+e.y,abs(q.y-top+6.))));
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${ke.x.toFixed(2)}))))*step(${ke.from.toFixed(2)},q.y)*step(q.y,${ke.to.toFixed(2)});
    ${Eo.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${ke.x.toFixed(2)}));`).join(" ")}
    ${Eo.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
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
    const float front=hall==6 ? ${qa.at(6).toFixed(2)} : ${qa.at(0).toFixed(2)};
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
    int k=int(phase*${go.length}.);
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
    vec3 to=vec3(${rr[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${aa(2)});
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
    if (material==8 && abs(world.x)<.5 && abs(world.y-${Mo[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${go.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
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
      float on=acting(hall==0 ? ${aa(0)} : ${aa(4)}), at=drawing();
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
      if (since>=0.) head=1.6*acting(${aa(5)})*wake(phase,since/${(Ie[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((mo[0]+mo[1])/2-.02).toFixed(3)});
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
      vec2 q=vec2(dot(from,right[which])/${fo[0].toFixed(4)},-dot(from,upward[which])/${fo[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${co[0].toFixed(3)},${co[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${Hi.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${ta.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((ho[0]+ho[1])/2).toFixed(2)})))+.10*noise(q*9.);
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
    vec3 to=vec3(${ir.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${Rn}
    ${Fn}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${oa.length}]=vec2[${oa.length}](${oa.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${oa.length};i++) {
      vec3 to=vec3(masts[i],${fr.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(ft.y-ft.deep).toFixed(2)}-world.y))*step(abs(world.x),${ft.half.toFixed(1)})*step(world.y,${ft.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${ce.east.x.toFixed(2)}))-(${ce.east.half.toFixed(2)})), b=(fract((world.y-(${ce.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(ce.east.to+1).toFixed(1)} : ${(ce.west.to+1).toFixed(1)})*step(${(ce.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${ke.x.toFixed(2)}))-(${ke.half.toFixed(2)})); b=(fract((world.y-(${(ke.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(ke.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${_a.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${_a.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(ft.y-ft.deep-.1).toFixed(2)} && world.y<${ft.y.toFixed(1)} && !side1;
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
  ${Fa(Bt.tube)}
#elif hall==5
  ${Fa(Ct.tube)}
#elif hall==8
  ${Fa(vo.tube)}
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
}`,Fo=`#version 300 es
precision lowp float;
void main() {}`,So=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${po}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,z,G){const D=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!D)throw Error("WebGL 2 unavailable");const N=wi(D),U=["murals.webp?v=817b200b74","moonless.webp?v=c09d29d0f5","signs.webp?v=865bf177d2"],y=U.map(()=>new Image),u=()=>{for(const k of y)k.removeAttribute("src")};try{G.throwIfAborted(),G.addEventListener("abort",u,{once:!0}),U.forEach((x,d)=>{y[d].src=new URL(x,import.meta.url)});const k=await Mr(D,t,v,z,G,y);return G.throwIfAborted(),k.close=N,k}catch(k){throw u(),N(),k}finally{G.removeEventListener("abort",u)}}async function Mr(t,v,z,G,D,N){const U=(r,m)=>[gr,kr].map(g=>g.replace(`
`,`
#define hall (`+r+`)
#define part (`+m+`)
`));for(const r of[U(-1,-1),U(-1,3),Gi,en,wr,on,rn,pn,mr,En,Tn])Ut(t,...r);const y=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:D}).then(r=>{if(!r.ok)throw Error("Missing room geometry");return r.arrayBuffer()}).catch(r=>{throw Object.assign(Error("The rooms did not download",{cause:r}),{again:!0})}),u=4+8*new DataView(y).getUint32(0,!0);if(u>=y.byteLength||(y.byteLength-u)%6)throw Error("Invalid mesh");const k=new Map,x={program:null};function d(r,m,g){let b=k.get(r+"/"+m);if(!b){const[M,L]=U(r,m),R=no(t,M,L);b={program:R};for(const F of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist"])b[F]=t.getUniformLocation(R,F);t.useProgram(R);for(const[F,j]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(R,F),j);if(t.uniform4f(t.getUniformLocation(R,"sunFrame"),...g),m===0){const F=j=>{const T={program:no(t,M,j)};for(const S of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])T[S]=t.getUniformLocation(T.program,S);return T};b.outline=F(Fo),(r===0||r===4)&&(b.drawing=F(So(r))),t.useProgram(R)}k.set(r+"/"+m,b)}return x.program=b.program,t.useProgram(b.program),b}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const f=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,f);const p=new Int16Array(y,4,(u-4)/2),H=Ni(),O=welded(H);for(let r=0;r<p.length;r+=4)p[r+2]===-105&&Math.hypot(p[r],p[r+1])<1e3&&(p[r+2]=-5);const E=new Int16Array(p.length+O.vertices.length);E.set(p),E.set(O.vertices,p.length),t.bufferData(t.ARRAY_BUFFER,E,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const A=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,A);const s=new Uint16Array(y,u),W=new Uint16Array(s.length+O.index.length),oe=r=>[0,1,2].every(m=>p[4*s[r+m]+2]>8600)&&ge(r)>.5,ge=r=>{const[m,g,b]=[0,1,2].map(F=>[...p.subarray(4*s[r+F],4*s[r+F]+3)]),[M,L]=[g,b].map(F=>F.map((j,T)=>j-m[T])),R=[M[1]*L[2]-M[2]*L[1],M[2]*L[0]-M[0]*L[2],M[0]*L[1]-M[1]*L[0]];return Math.abs(R[2])/(Math.hypot(...R)||1)},[le,de,he]=[[],[],[]],$e=r=>[0,1,2].some(m=>p[4*s[r+m]+2]>8560);for(let r=0;r<s.length;r+=3)(oe(r)?de:$e(r)?he:le).push(...s.subarray(r,r+3));const ee=le.length;le.push(...he),s.set(le),s.set(de,le.length),W.set(s),W.set(O.index.map(r=>r+p.length/4),s.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,W,t.STATIC_DRAW);const h=[];for(let r=0,m;r<le.length;r=m){let g=1/0,b=-1/0,M=1/0,L=-1/0;m=Math.min(r+384,r<ee?ee:le.length);for(let R=r;R<m;R++){const F=4*W[R],j=E[F]*.001,T=E[F+1]*.001;g=Math.min(g,j),b=Math.max(b,j),M=Math.min(M,T),L=Math.max(L,T)}h.push({start:r,end:m,x:(g+b)/2,y:(M+L)/2,r:Math.hypot(b-g,L-M)/2})}function P(r,m,g,b,M){const L=Math.sin(g),R=Math.cos(g),F=Math.hypot(1,b),j=M?le.length:ee;let T=0;t.enable(t.CULL_FACE);for(const S of h){if(S.start>=j)break;const C=S.x-r,V=S.y-m;C*L+V*R+S.r*F>=Math.abs(C*R-V*L)*b||(S.start>T&&t.drawElements(t.TRIANGLES,S.start-T,t.UNSIGNED_SHORT,2*T),T=S.end)}T<j&&t.drawElements(t.TRIANGLES,j-T,t.UNSIGNED_SHORT,2*T),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,O.index.length,t.UNSIGNED_SHORT,2*s.length)}function q(r){const m=t.createTexture();return t.bindTexture(t.TEXTURE_2D,m),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,r),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),m}const ie=z.map(q);await new Promise((r,m)=>{const g=()=>m(D.reason);if(D.aborted)return g();D.addEventListener("abort",g,{once:!0}),Promise.all(N.map(b=>b.decode())).then(r,m).finally(()=>D.removeEventListener("abort",g))});const Z=document.createElement("canvas"),{width:_,height:fe}=N[0],K=Z.getContext("2d");Z.width=_,Z.height=2*fe;for(const[r,m]of[[N[0],0],[N[0],fe],[N[1],fe]])K.drawImage(r,0,m);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Z),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,N[2]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const re=Er();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,re),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,uo,uo,0,t.RGBA,t.UNSIGNED_BYTE,tn()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+Ei),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,Ra.size,Ra.size,Ra.frames,0,t.RED,t.UNSIGNED_BYTE,mn()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const Re=gi(t,x),He=ki(t,x),X=Mi(t,x),Me=Di(t,x),Le=pr(t,x),Ue=an(t,x),et=nn(t,x),Ne=un(t,x),At=hr(t,x),Fe=kn(t),te=Ti(t,x,{8:Ri,...Li,...Ao},()=>v.dispatchEvent(new Event("reprinted"))),dt=Mn(t,x,{3:Bt.tube,5:Ct.tube,8:vo.tube}),tt=zn(t,x),ht=[0,1,0,0];let ae=null,Ee,at=null,ze=-1;const mt=t.createBuffer(),na=t.createBuffer(),Rt=t.createBuffer();let Ke=-1,ot=0,Te=0,it,Pe;const Be=document.querySelector(".rotunda .quality"),pe=frameBudget(),ut=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function me(r,m,g,b){const M=v.clientWidth,L=v.clientHeight,R=Math.min(2,devicePixelRatio),F=pe.sample(r,M,L,R,m,g,b),j=m?R:3840/Math.max(M,L),T=Math.min(j,F/Math.max(M,L),Math.sqrt(8294400/(M*L)),ut/Math.max(M,L)),[S,C]=bufferSize(M,L,T);return(S!==v.width||C!==v.height)&&(v.width=S,v.height=C,pe.resetSamples()),[S,C]}function we(r,m,g){return r<0?[Math.min(m*1.65,g*1.22),ea.gallery]:[Math.min(m*(r===6?1.64:1.24),g*1.16),r===6?ea.tank:r===7?ea.garden:ea.gallery]}function nt(r,m,g,b,M,L,R,F,j){const[T,S]=we(b,R,F),C=Math.max(-.9,Math.min(1.05,Ro+(b===7?.27*Wi(r,m):0)+L)),V=at!==null&&M-at<Ie[b]?.lasts?M-at:-1,se=b===0||b===4;b!==Ke&&se&&(Pe=wo(b,G));const Y=b===8&&Kn(M,V);return{x:r,y:m,angle:g,room:b,time:M,w:R,h:F,frame:S,lift:C,since:V,mail:Y,hands:Ta(b)&&Aa(),camera:[r,m,Math.sin(g),Math.cos(g),j],zoom:[T/R,T/F],lead:V>=0&&se&&bn(b,Pe,V),filled:Y&&Vn(M,V),planes:b===1&&lr(M),fish:b===7&&Le.at(M,Ee,S)}}function Se(r,m,g=m.room){const{time:b,frame:M,lift:L,since:R,camera:F,zoom:j,lead:T,mail:S,filled:C,planes:V,fish:se}=m,Y=d(g,r,M);if(t.uniform2f(Y.scale,...j),t.uniform1f(Y.lift,L),t.uniform4f(Y.eye,...F.slice(0,4)),t.uniform1f(Y.stature,F[4]),t.uniform4f(Y.dial,0,0,0,0),t.uniform1f(Y.clockTime,b),m.hands&&t.uniform2f(Y.wallClock,...m.hands),t.uniform1f(Y.since,R),Y.hoist&&t.uniform3f(Y.hoist,...ht.slice(0,3)),T&&t.uniform3fv(Y.heads,T),S&&(t.uniform4fv(Y.mail,S),t.uniform4fv(Y.posted,C)),V&&t.uniform4fv(Y.fleet,V),se){const Q=Ee&&b-Ee.at<yr;t.uniform4fv(Y.koi,se),t.uniform4f(Y.fed,...Q?[Ee.x,Ee.y,b-Ee.at,1]:[0,0,0,0])}return Y}function Ot(r){const m=[];let g=Ui(r,G,m);Te=g.length/4-g.solid,m.length&&(g=ia(g,Me.plant(m)),t.bindBuffer(t.ARRAY_BUFFER,mt));const b=inParts(g.subarray(0,g.length-4*Te),r),M=Te?ia(b.mesh,g.subarray(-4*Te)):b.mesh,{vertices:L,normals:R,index:F}=welded(M,ln(M));t.bindBuffer(t.ARRAY_BUFFER,Rt),t.bufferData(t.ARRAY_BUFFER,R,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,mt),t.bufferData(t.ARRAY_BUFFER,L,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,F,t.STATIC_DRAW),ot=g.length/4-Te,it=b.ends.map((j,T)=>{const S=T?b.ends[T-1]:0;return{start:S,count:j-S,chunks:La(r)?roomChunks(b.mesh.subarray(4*S,4*j)):null}}),k.has(r+"/0")||(Ut(t,U(r,0)[0],Fo),(r===0||r===4)&&Ut(t,U(r,0)[0],So(r)),it.forEach((j,T)=>{(j.count||!T)&&Ut(t,...U(r,T))})),Ke=r}function rt(r){r>=0?(t.bindBuffer(t.ARRAY_BUFFER,mt),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,na),r!==Ke&&Ot(r),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,Rt),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,f),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,A),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const gt=r=>{r>=0?t.drawElements(t.TRIANGLES,ot,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,s.length+H.solid,t.UNSIGNED_SHORT,0)};function pt(r){const{x:m,y:g,angle:b,room:M,time:L,frame:R,lift:F,since:j,camera:T,zoom:S,lead:C,mail:V,planes:se}=r,Y=d(M,0,R),Q=C?Y.drawing:Y.outline;function Ze({start:qe,count:st,chunks:Ae}){Ae?visibleRanges(Ae,m,g,b,S[0],(be,lt)=>t.drawElements(t.TRIANGLES,lt,t.UNSIGNED_INT,4*(qe+be))):t.drawElements(t.TRIANGLES,st,t.UNSIGNED_INT,4*qe)}t.useProgram(Q.program),t.uniform4f(Q.eye,...T.slice(0,4)),t.uniform1f(Q.stature,T[4]),t.uniform2f(Q.scale,...S),t.uniform1f(Q.clockTime,L),r.hands&&t.uniform2f(Q.wallClock,...r.hands),t.uniform1f(Q.lift,F),t.uniform1f(Q.since,j),C&&t.uniform3fv(Q.heads,C),V&&t.uniform4fv(Q.mail,V),se&&t.uniform4fv(Q.fleet,se),t.colorMask(!1,!1,!1,!1),it.forEach(Ze),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),it.forEach((qe,st)=>{qe.count&&(Se(st,r),Ze(qe))}),t.depthFunc(t.LESS),t.depthMask(!0)}function Ce(r,m){t.enable(t.BLEND),r(),t.depthMask(!1),m(),t.depthMask(!0),t.disable(t.BLEND)}const wt=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function Ve(r,m,g){const{x:b,y:M,angle:L,time:R,w:F,h:j,lift:T,camera:S,zoom:C}=r,V=g&&pe.light,se=ji(Me.at(R));He(F,j,[b,M,L,T,S[4]].join(","),()=>pt(r),S,C,T,R,se,m),Me(R,S,C,T,ze,se,V),et(R,S,C,T),Ce(wt,()=>{Ne(R,S,C,T,j,V),Me.film(R,S,C,T,ze),Ue(R,S,C,T)})}function xe(r){pt(r),Le.draw(r.time,r.camera,r.zoom,r.frame,ze,Ee,r.lift),Se(2,r),Ce(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,Te,t.UNSIGNED_INT,4*ot),Le.film(ze)})}function vt(r){pt(r),dt.draw(r.room,r.time,r.camera,r.zoom,r.lift),te.draw(r),r.planes&&Ce(()=>t.blendFunc(t.ONE,t.ONE),()=>At(r.time,r.camera,r.zoom,r.lift,r.h,r.planes))}function ve(r){Se(3,r);const m=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,de.length,t.UNSIGNED_SHORT,2*le.length),t.disable(t.CULL_FACE)};t.depthMask(!1),m(),t.depthMask(!0),Yt(r.x,r.y,r.angle,r.zoom[0],Se(-1,r).dial,!0),t.colorMask(!1,!1,!1,!1),m(),t.colorMask(!0,!0,!0,!0),Ce(wt,()=>tt(r.camera,r.zoom,r.lift,ht))}function jt(r){ae.bind(),Se(3,r,10),t.depthMask(!1),ae.vault(),t.depthMask(!0),rt(-1);const{dial:m}=Se(-1,r);Yt(r.x,r.y,r.angle,r.zoom[0],m,!1),ae.bind(),ae.draw(),Ce(wt,()=>ae.signs(m)),t.uniform4f(m,0,0,0,0),rt(-1),Ce(wt,()=>tt(r.camera,r.zoom,r.lift,ht))}function kt(r,m){Fe.draw(r,m),m&&X.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const De={};function ra(r,m,g){const b=De[r.room],M=b.sheen??0;b.draw(r,m,g),Ao[r.room]&&te.draw(r),m&&X.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:M,floor:0,deep:g&&M>0,sea:!1})}function Xt(r,m,g,b){r===6?Ve(m,g,b):r===7?xe(m):r>=0?vt(m):m.above?jt(m):ve(m)}function Wt(r,m,{w:g,h:b,auto:M,deep:L,time:R}){const F=X.begin(g,b,!M||pe.effects);t.bindFramebuffer(t.FRAMEBUFFER,F),t.viewport(0,0,g,b),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),Xt(r,m,F,M),F&&X.end({scale:m.zoom,lift:m.lift,eye:m.camera,time:R,pools:r===7,polish:zr[r+1]*(r<0?Math.max(0,Math.min(1,m.camera[4]-.6)):1),floor:r===5?.02:0,deep:L,sea:r===6&&L})}const ye=(r,m,g,b,M,L,R,F,j=0,T=Ye)=>{if(!v.clientWidth||!v.clientHeight)return;const S=b===10,C=S?-1:b,V=Be.value==="auto",[se,Y]=me(C,V,L||F,R),Q=Object.assign(nt(r,m,g,C,M,j,se,Y,T),{above:S}),{frame:Ze,lift:qe,zoom:st}=Q,Ae=C<0?-1:0,be=!V||pe.deep;if(ye.view={x:r,y:m,angle:g,sx:st[0],sy:st[1],time:M,lift:qe,eye:T},C===9)return kt(Q,X.begin(se,Y,!V||pe.effects));if(De[C])return ra(Q,X.begin(se,Y,!V||pe.effects),be);rt(C),Se(Ae,Q),Re(C,()=>gt(C),Ze,C===7&&!be?0:M,Q.since),Wt(C,Q,{w:se,h:Y,auto:V,deep:be,time:M}),d(C,Ae,Ze)};function Yt(r,m,g,b,M,L){P(r,m,g,b,L),Ce(wt,()=>ie.forEach((R,F)=>{t.uniform4f(M,xt[F].x,xt[F].y,xt[F].z,xt[F].size),t.bindTexture(t.TEXTURE_2D,R),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return ye.raise=({upperModel:r,lidCorners:m,plaques:g})=>{if(ae)return;const b=welded(Pi(r)),[M,L]=[t.createBuffer(),t.createBuffer()],R=b.index.length-m;Ut(t,...U(10,3));const F=g.map(T=>{const S=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return T.draw(S.getContext("2d"),1024),{...T,texture:q(S)}}),j=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};j(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(b.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,b.index,t.STATIC_DRAW),ae={bind:j,draw:()=>t.drawElements(t.TRIANGLES,R,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,m,t.UNSIGNED_INT,4*R),signs(T){for(const{x:S,y:C,z:V,size:se,texture:Y}of F)t.uniform4f(T,S,C,V,se),t.bindTexture(t.TEXTURE_2D,Y),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},rt(Ke>=0?Ke:-1)},ye.printed=te,ye.furnish=(r,m)=>De[r]??=m(t),ye.hoist=ht,ye.rest=()=>{X.release(),He.release(),Fe.release(),v.width=v.height=1},ye.choose=r=>{ze=r},ye.light=()=>pe.light,ye.poses=()=>Ke===7?Le.poses:Me.poses(),ye.begin=r=>{at=r},ye.waves=Fe,ye.tubes=dt,ye.feed=(r,m,g)=>{Ee=vr(r,m,g,Ee)},ye}function Er(){const v=new Uint8Array(262144);let z=1741;const G=()=>(z=z*16807%2147483647)/2147483647,D=[4,8,16,32,64].map(U=>({cells:U,at:Float32Array.from({length:U*U},G)}));function N(U,y,u){const{cells:k,at:x}=D[U],d=(y*k%k+k)%k,f=(u*k%k+k)%k,p=d|0,H=f|0;let O=d-p,E=f-H;O*=O*(3-2*O),E*=E*(3-2*E);const A=H*k,s=(H+1)%k*k,W=(p+1)%k,oe=x[A+p]+(x[A+W]-x[A+p])*O,ge=x[s+p]+(x[s+W]-x[s+p])*O;return oe+(ge-oe)*E}for(let U=0;U<256;U++)for(let y=0;y<256;y++){const u=4*(U*256+y),k=y/256,x=U/256,d=k*2*Math.PI,f=x*2*Math.PI,p=Math.sin(4*d+3*f+1.4*Math.sin(3*f-d)+.57*Math.sin(9*d+7*f));v[u]=128+80*p+25*Math.cos(11*f+4*d),v[u+1]=128+76*Math.cos(12*d-9*f+3*p)+44*Math.sin(9*f),v[u+2]=255*(.55*G()+.45*N(4,k,x));const H=k+.17*(N(1,k,x)-.5)+.06*(N(3,k,x)-.5),O=x+.17*(N(1,k+.37,x+.61)-.5)+.06*(N(3,x,k)-.5),E=1-Math.abs(2*(.62*N(0,H,O)+.38*N(2,H,O))-1),A=1-Math.abs(2*N(2,O,H)-1),s=Math.max(0,N(1,k+.13,x+.71)*1.7-.45);v[u+3]=255*Math.min(1,E**22*s+.4*A**30*s)}return v}export const throughGlass=(t,v,z,G)=>Zi(t.x,t.y,v,z,G,t.eye);function ia(t,v){const z=new Float32Array(t.length+v.length);return z.set(t),z.set(v,t.length),z}export function partOf(t,v){const z=Math.floor(t);return z===6||z===9||z===11&&(v===3||v===7)?2:v===8&&z===36||v===7&&(z>=22&&z<=24||z===29||z===30)?1:0}export function inParts(t,v){const z=[0,1,2].map(D=>{const N=new Float32Array(t.length);let U=0;for(let y=0;y<t.length;y+=12)partOf(t[y+3],v)===D&&(N.set(t.subarray(y,y+12),U),U+=12);return N.subarray(0,U)});let G=0;return{mesh:ia(ia(z[0],z[1]),z[2]),ends:z.map(D=>G+=D.length/4)}}export function welded(t,v){const z=t.length/4,G=new Uint32Array(t.buffer,t.byteOffset,t.length),D=v?new Uint32Array(v.buffer):new Uint32Array(z);let N=1024;for(;N<z*1.5;)N*=2;const U=new Int32Array(N).fill(-1),y=new Uint32Array(z),u=new Float32Array(t.length),k=new Uint32Array(u.buffer),x=new Uint32Array(z);let d=0;for(let f=0;f<t.length;f+=4){const p=G[f],H=G[f+1],O=G[f+2],E=G[f+3],A=D[f/4];let s=Math.imul(p,73856093)^Math.imul(H,19349663)^Math.imul(O,83492791)^Math.imul(E,2654435761)^Math.imul(A,1597334677);s=Math.imul(s^s>>>15,2246822519);let W=(s^s>>>13)&N-1;for(;;){const oe=U[W];if(oe<0){U[W]=d,u.set(t.subarray(f,f+4),4*d),x[d]=A,y[f/4]=d++;break}if(k[4*oe]===p&&k[4*oe+1]===H&&k[4*oe+2]===O&&k[4*oe+3]===E&&x[oe]===A){y[f/4]=oe;break}W=W+1&N-1}}return{vertices:u.subarray(0,4*d),normals:new Int8Array(x.buffer,0,4*d),index:y}}export function roomChunks(t){const v=[];for(let z=0;z<t.length;z+=1536){const G=Math.min(t.length,z+1536);let D=1/0,N=-1/0,U=1/0,y=-1/0;for(let u=z;u<G;u+=4)D=Math.min(D,t[u]),N=Math.max(N,t[u]),U=Math.min(U,t[u+1]),y=Math.max(y,t[u+1]);v.push({start:z/4,end:G/4,x:(D+N)/2e3,y:(U+y)/2e3,radius:Math.hypot(N-D,y-U)/2e3+.35})}return v}export function visibleRanges(t,v,z,G,D,N){const U=Math.sin(G),y=Math.cos(G),u=Math.hypot(1,D);let k=0,x=0;for(const d of t){const f=d.x-v,p=d.y-z;f*U+p*y+d.radius*u<Math.abs(f*y-p*U)*D&&(k<d.start&&N(k,d.start-k),k=d.end),x=d.end}k<x&&N(k,x-k)}export function frameBudget(){let t=[],v,z,G,D=0,N=0,U=0,y=3840,u=0,k=0,x=null,d=null,f=null,p=!1,H=0;const O=[];function E(P,q,ie,Z,_){t=[P,q,ie,Z,_],z=Math.min(Math.max(q,ie)*Z,3840,Math.max(q,ie)*Math.sqrt(5e6/(q*ie))),v=Math.min(Math.max(1920,U),z),G=Math.min(v,Math.max(q,ie),1e3),u=k=N=D=H=0,h.light=!1,x&&(x={...x,limit:v,light:!1}),d=f=null,p=!1,h.resetSamples()}const A=()=>({limit:v,deep:h.deep,effects:h.effects,light:h.light}),s=P=>{v=P.limit,h.deep=P.deep,h.effects=P.effects,h.light=P.light};function W(P,q){const ie=q<=.05;if(ie&&h.deep)h.deep=!1;else if(ie&&h.effects)h.effects=!1;else{h.effects=h.deep=!1,P===6&&(v<=480||!ie)&&(h.light=!0);const Z=Math.max(.5,Math.min(.74,Math.sqrt(.018/q)));v=Math.max(Math.min(v,ie?G:352),Math.round(v*Z)),U=0}}function oe(P){return!f||P>=f.median*1.15?!1:(H=P,x=d=f=null,!0)}function ge(P){return!x||k||f||h.effects||P>.05||v>G?!1:(++u>=8&&!p&&he(P),!0)}function le(P){return(!d||P<d.median*.88)&&(d={...A(),median:P}),P>=.1||v>d.limit*.742?!1:(s(d),H=P,x=d=null,!0)}function de(P,q){if(!(oe(q)||ge(q)))if(u=0,k)v=y=k,k=0;else if(f)y=Math.max(f.limit,x.limit*.8),s(f),x=d=f=null,p=!0;else{if(q<H*1.3)return;q<=.05&&v>1920?(v=y=1920,U=0):le(q)||(x??=A(),W(P,q))}}function he(P){u=0,f={...A(),median:P},s(x)}function $e(P){if(d=null,H=0,++u<8)return;if(u=0,k){U=v,k=0;return}if(f){x=f=null;return}if(x&&!p)return he(P);if(!h.deep&&v>=1920)return;const q=Math.min(v*1.25,z,y);q>v*1.02&&(k=v,v=Math.round(q))}const ee=()=>O.length===12||O.length===4&&Math.min(...O)>.05||O.length===2&&Math.min(...O)>=.15,h={light:!1,effects:!0,deep:!0,resetSamples(){O.length=0},sample(P,q,ie,Z,_,fe,K){if([P,q,ie,Z,_].some((re,Re)=>re!==t[Re])&&E(P,q,ie,Z,_),!_||!fe)return this.resetSamples(),3840;if(K>0&&(O.push(K),N+=K,D=K>=.15?D+1:0),D>=3&&(this.effects||this.deep)&&(x??=A(),this.effects=this.deep=!1),ee()){O.sort((Re,He)=>Re-He);const re=O[O.length>>1];re<=.021?$e(re):(re<=.05||re>=.15||N>=.6)&&de(P,re),this.resetSamples()}return v}};return h}export function bufferSize(t,v,z){let G=Math.max(1,Math.round(t*z)),D=Math.max(1,Math.round(v*z));return G*D>8294400&&(G=Math.max(1,Math.floor(t*z)),D=Math.max(1,Math.floor(v*z))),[G,D]}const zr=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],Io={11:async(...t)=>(await import("./starroom.js?v=5d9c9acd17")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=9343af2323")).mirrorroom(...t),13:async(...t)=>(await import("./lowerroom.js?v=738b48578d")).lowerroom(...t)};export async function createWalk(t,v,z,G,D,N,U){const y=document.createElement("canvas");y.setAttribute("role","img"),y.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),y.className="walk-view";const u=await renderer(y,v,D,N),k=new AbortController,x={signal:k.signal};let d,f,p,H,O,E,A=!1,s=-1,W=0,oe=0,ge=0,le=0,de=0,he=0,$e=0,ee=null,h=null,P=Ye,q=null,ie,Z=0,_=null,fe=null;const K={};let re=null;function Re(){const e=re?.told;re=null,e&&He()}function He(){me=void 0,A&&s<0&&t.dataset.space==="-1"&&z(Ka(),!0)}const X=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),Me=t.querySelector(".pause-reef"),Le=t.querySelector(".feed"),Ue=t.querySelector(".begin"),et=t.querySelector(".sail"),Ne=t.querySelector(".gaze"),At=t.querySelector(".guest-book"),Fe=t.querySelector(".rest");let te=X.matches;const dt=()=>s>=0&&!te;function tt(){if(!A)return;Me.textContent=te?"Play":"Pause",Me.setAttribute("aria-label",Me.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=K[s]?.buttons;Le.hidden=e?!e.feed:s!==8&&(s!==7&&s!==9||te),Ue.hidden=e?!e.play:s!==9&&(!Ie[s]||te),et.hidden=e?!e.sail:s!==3&&s!==5&&s!==8,A&&dt()&&_e()}function ht(e){te=e,tt(),A&&e&&K[s]?.halt?.()}Me.onclick=()=>ht(!te),X.addEventListener("change",()=>{ht(X.matches),A&&X.matches&&ui()},x);const ae=new Map;function Ee(e,a){!A||ae.get(e)?.down||(["up","down","a","d"].includes(a)&&Re(),ae.set(e,{action:a,down:!0,remaining:.1}),_e())}function at(e){const a=ae.get(e);a&&(a.down=!1,a.remaining<=0&&ae.delete(e))}let ze=null,mt=0;const na=e=>e===0?[...Ie[0].said,[xn(wo(0,D))*Ie[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:Ie[e].said;function Rt(){!Ie[s]||te||(ze={at:W,said:na(s)},mt=0,u.begin(W),Ke(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),_e())}function Ke(){if(!ze)return;const e=ze.said[mt];e&&W-ze.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],mt++),W-ze.at>=Ie[s].lasts&&(ze=null)}function ot(e){const a=K[s]?.buttons[e];return a?.[1](),!!a}Ue.onclick=()=>ot("play")||(s===9?r():Rt()),et.onclick=()=>ot("sail")||(s===8?L():s===5?g():m());const Te=zi(t,u.poses),it=pi(t);let Pe=-1;const Be=t.querySelector(".species"),pe=[".collection","strong",".caption"].map(e=>t.querySelector(e));let ut,me;function we(...e){pe.forEach((a,o)=>{a.textContent=e[o]}),me={x:d,y:f}}let nt=-1,Se;const Ot=e=>{let a=0;for(;e>=Pt[a];)e-=Pt[a++];return a};function rt(e,a,o){const i=u.view,n=e*8,l=a[n]-i.x,c=a[n+1]-i.y,w=l*Math.sin(i.angle)+c*Math.cos(i.angle);if(w<.6)return null;const I=(l*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/w,B=(a[n+2]-i.eye)*i.sy/w+i.lift;return Math.abs(I)>1||Math.abs(B)>1||!throughGlass(i,a[n],a[n+1],a[n+2])?null:{z:w,x:o.left+(I+1)/2*o.width,y:o.top+(1-B)/2*o.height,r:Math.max(16,Oi[Ot(e)]*a[n+3]*i.sx/w*o.width/2)}}function gt(e){if(Pe=e,xe=void 0,u.choose(e),e<0)return;const[a,o,,i]=Nt[nt=Ot(e)];we("Species guide",a,o+" · "+i),te&&ne()}function pt(e,a,o=a.width/2,i=a.height/2){const[,,n,l]=bt[e];let c;for(const[w,I,B]of n){const J=throughGlass(u.view,w,I,B)&&ve([w,I,B],l,a),ue=J&&Math.hypot(J.x-o,J.y-i);J&&(!c||ue<c.gap)&&(c={...J,gap:ue,spot:[w,I,B]})}return c}function Ce(e,{spot:a}){gt(-1),nt=Nt.length+e,xe={bones:e,at:()=>a},we("Species guide",bt[e][0],bt[e][1]+" · "+bt[e][4]),te&&ne()}function wt(e){const a=u.poses(),o=y.getBoundingClientRect();let i=-1,n=1/0;for(let l=0;l<a.length/8;l++){const c=rt(l,a,o);c&&c.z<n&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<c.r&&(n=c.z,i=l)}for(let l=0;l<bt.length;l++){const c=pt(l,o,e.clientX-o.left,e.clientY-o.top);if(c&&c.gap<c.r&&c.z<n)return Ce(l,c),!0}return i>=0&&gt(i),i>=0}const Ve=document.createElement("i");Ve.className="pin",Ve.hidden=!0,t.append(Ve);let xe,vt=new Set;function ve(e,a,o){const i=u.view,n=e[0]-i.x,l=e[1]-i.y,c=n*Math.sin(i.angle)+l*Math.cos(i.angle);if(c<.7||c>13)return null;const w=(n*Math.cos(i.angle)-l*Math.sin(i.angle))*i.sx/c,I=(e[2]-i.eye)*i.sy/c+i.lift;return Math.abs(w)>.96||Math.abs(I)>.92?null:{z:c,x:(w+1)/2*o.width,y:(1-I)/2*o.height,r:Math.max(18,a*i.sx/c*o.width/2)}}function jt(e){const a=[];Yi.forEach(([i,n,l,c,...w],I)=>{const B=ve([i,n,l],c,e);B&&a.push({...B,key:"r"+I,text:w,at:()=>[i,n,l]})});let o=0;return Gt.forEach(([i,n,l,c,w,I=0],B)=>{for(const J=o+l;o<J;o++){const ue=o*8,Xe=()=>{const za=u.poses();return[za[ue],za[ue+1],za[ue+2]+I]},io=ve(Xe(),w,e);io&&a.push({...io,key:"v"+B,moving:o,text:[i,n,c],at:Xe})}}),a.sort((i,n)=>i.z-n.z)}function kt(e){xe=e,u.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];we("Garden guide",a,o?o+" · "+i:i),e&&vt.add(e.key),te&&ne()}function De(e,a,o,i){const n=u.view,l=1-2*a/o.height-n.lift;if(l>=0)return null;const c=(i-n.eye)*n.sy/l,w=(2*e/o.width-1)*c/n.sx;return{z:c,x:n.x+w*Math.cos(n.angle)+c*Math.sin(n.angle),y:n.y-w*Math.sin(n.angle)+c*Math.cos(n.angle)}}function ra(e,a,o){const i=De(e,a,o,Xi.level);if(!i)return null;const{x:n,y:l,z:c}=i;return c<14&&lo(n,l)<.95&&Math.abs(n)>(Math.abs(l-14.4)<1.8?2.25:1.05)?{x:n,y:l}:null}let Xt=-9;function Wt({x:e,y:a}){te||W-Xt<1.2||(Xt=W,u.feed(e,a,W),kt({key:"v0",text:[Gt[0][0],Gt[0][1],Gt[0][3]],at:()=>null}))}Le.onclick=()=>{if(ot("feed"))return;if(s===8)return b();if(s===9)return T();const e={x:d+3.3*Math.sin(p),y:f+3.3*Math.cos(p)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=lo(e.x,e.y)<.8&&Math.abs(e.x)>2.4;Wt(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(f<8.4||f>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function ye(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,n=jt(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),l=n.find(w=>w.moving!==void 0||w.gap<w.r*.5),c=ra(o,i,a);if(l)kt(l);else if(c&&!te)Wt(c);else if(n.length)kt(n[0]);else return!1;return!0}function Yt(e){const{name:a,said:o}=u.waves.turn(W,e,te);return we("Wave room",a,o),te?ne():va(),o}const r=()=>F([Et.x,Et.y,Et.top+.34],qn,e=>u.waves.wake(e),{name:"Wave room",button:".begin",hours:{names:_n.map(({name:e})=>e),now:()=>u.waves.hour,turn:Yt}}),m=()=>F(Bt.screen,Bt.keys,e=>u.tubes.wake(3,e),{name:"Tide hall",button:".sail",lab:"waves"}),g=()=>F(Ct.screen,Ct.keys,e=>u.tubes.wake(5,e),{name:"The lattice",button:".sail",lab:"ants"});function b(){h?.between||M(()=>R(yo,.17,e=>u.tubes.wake(8,e),{name:"Sorting hall",button:".feed",shell:"mail",papers:L}))}function M(e){if(q)return e();const a=ko(d,f);a?Ht(a,e):ca(tr,e)}function L(){if(h?.between)return;M(()=>t.dispatchEvent(new CustomEvent("papers",{detail:{show(a,o){u.printed.redraw(8,"review",Fi(ar[a],o)),A&&s===8&&!H&&ne()},away(){A&&s===8&&tt()}}})))}function R(e,a,o,i){const n=s,l=ve(e,a,y.getBoundingClientRect()),c=y.getBoundingClientRect();Qe(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:l&&{x:c.left+l.x,y:c.top+l.y,r:2*l.r},wake(w){if(o(w),!(!A||s!==n)){if(Qe(),w||(ee=q?.3:0),!te&&!X.matches)return _e();ee!==null&&je(ee),ee=null,ne()}}}}))}function F(e,a,o,i){const n=()=>R(e,.17,o,i),l=q||h?.between?ie:{x:d,y:f};let c=!0;for(let B=0;B<=20;B++)c&&=Oe(l.x+(a.x-l.x)*B/20,l.y+(a.y-l.y)*B/20);if(!c)return n();const w=Math.atan2(Math.sin(a.face-p),Math.cos(a.face-p)),I=()=>{je(.3),n()};be({x:a.x,y:a.y,face:p+w,arrived:I}),X.matches&&I()}function j(e,a,o){const i=De(e,a,o,Dt.level);return!i||i.x<Dt.x[0]||i.x>Dt.x[1]||i.y<Dt.y[0]||i.y>Dt.y[1]||!Gn(d,f,i.x,i.y)?!1:(u.waves.touch(i.x,i.y,.05,.22),Q("bell"+xo(i.x,i.y)),te&&ne(),!0)}function T(){const[e,a]=Pn(d,f,p);u.waves.touch(e,a,.05,.22);const o=xo(e,a);Q("bell"+o),we("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function S(e,a,o){const i=u.view,n=(2*e/o.width-1)/i.sx,l=Math.cos(i.angle),c=Math.sin(i.angle);return[c+n*l,l-n*c,(1-2*a/o.height-i.lift)/i.sy]}const C=(e,a,o,i)=>[[e.z,.4],[.6,.3]].some(([n,l])=>V([e.x,e.y,n],l,a,o,i));function V(e,a,o,i,n){const l=ve(e,a,n);return!!l&&Math.hypot(l.x-o,l.y-i)<l.r}function se(e,a,o){const i=u.view,[n,l,c]=S(e,a,o),w=ve([Et.x,Et.y,Et.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&Ia(i.x,i.y,i.x+n*w.z,i.y+l*w.z)||Bn(i.x,i.y,n,l,c,i.eye)}function Y(e,a,o){return se(e,a,o)?(r(),!0):j(e,a,o)}const Q=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let Ze,qe;function st(){if(s!==9){Ze=qe=void 0;return}const e=u.waves.time,a=On(e),o=jn(e);if(a-Ze===1&&Q("lap"),o-qe===1){const i=Xn(o);u.waves.touch(...Wn[i],.03,.13),Q("drip"+i)}[Ze,qe]=[a,o]}const Ae=document.createElement("i");Ae.className="footing",Ae.hidden=!0;function be(e){if(!h?.aboard){if(Re(),q||h?.between)return Ft(()=>be(e));oe=ge=le=de=0;for(const[a,o]of ae)o.down||ae.delete(a);if(X.matches)return Oe(e.x,e.y)&&(d=e.x,f=e.y,p=e.face??p,e.face!==void 0&&(ee=null,je(0))),ne();e.face!==void 0&&(ee=0),h={...e,from:Math.hypot(e.x-d,e.y-f),stuck:0},_e()}}function lt(e,a){h={...e,between:!0,from:Math.hypot(e.x-d,e.y-f),low:P,stuck:0,arrived:a},X.matches?sa():_e(),la()}function sa(){if(!h?.between)return;const{x:e,y:a,eye:o,face:i,arrived:n}=h;[d,f,P,p]=[e,a,o,i??p],h=null,la(),n?.(),ne()}function Ht(e,a){oe=ge=le=de=0,h?.between||(ie={x:d,y:f}),q=e,ee=e.aim;const o=Math.atan2(Math.sin(e.face-p),Math.cos(e.face-p));if(lt({...e,face:p+o},a),s===8)return we("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");we(K[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function Ft(e){if(!q){h&&(h.arrived=e);return}q=null,lt({...ie,eye:Ye},e),pe.forEach((a,o)=>{a.textContent=ut[o]}),me=void 0}const Mt={10:{by:(e,a,o)=>fe.benchBy(e,a,o),on:(e,a)=>fe.onBench(e,a),way:(...e)=>fe.upperWay(...e),tops:[.46]},6:{by:Qi,on:Ji,tops:[.84,.42]},9:{by:Un,ahead:Cn,on:(e,a)=>Dn(e,a)&&Ia(d,f,e,a),way:Nn,tops:[.45,0]},8:{by:ko,on:Jn,way:Qn,tops:[.51]}};function Kt(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const $a=()=>Mt[s]?.by(d,f)??Mt[s]?.ahead?.(d,f);function la(){t.classList.toggle("seated",!!(q||h?.between));const e=!q&&(h?.between||!$a())?"":q?"Stand up":"Sit down";(Fe.hidden?!e:Fe.textContent===e)||(e||Kt(Fe),Fe.hidden=!e,e&&(Fe.textContent=e))}Fe.onclick=()=>{if(q)return Ft();const e=!h?.between&&$a();e?.eye?Ht(e):e&&ca(e)};function St(e,a,o){if(q||!Mt[s])return!1;const{by:i,on:n,tops:l}=Mt[s],c=l.map(I=>De(e,a,o,Z+I)).find(I=>I&&I.z<16&&n(I.x,I.y));if(!c)return!1;const w=i(d,f);return w&&Math.hypot(w.x-c.x,w.y-c.y)<1.2?(Ht(w),!0):ca(c)}function ca(e,a){const{by:o,way:i}=Mt[s],n=[];for(let B=0;B<6.28;B+=.2)for(const J of[.7,.95,1.2]){const ue={x:e.x+J*Math.sin(B),y:e.y+J*Math.cos(B)};Oe(ue.x,ue.y)&&n.push({...ue,off:Math.hypot(ue.x-d,ue.y-f)})}if(!n.length)return!1;const l=n.reduce((B,J)=>J.off<B.off?J:B),c=()=>{const B=o(d,f,2);B&&Math.hypot(B.x-e.x,B.y-e.y)<2&&Ht(B,a)},w=h?.between?ie:{x:d,y:f},I=!X.matches&&i?.(w.x,w.y,l.x,l.y)||[[l.x,l.y]];return yt(I,c),X.matches&&c(),!0}function yt(e,a,o={}){if(X.matches)return be({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=n=>{if(X.matches)return yt(e,void 0,o),a?.();const[l,c]=e.shift();be({...e.length?{}:o,led:o.led,x:l,y:c,speed:n,passing:e.length>0,arrived:e.length?i:a})};i(0)}function Ua(e,a,o){if(s<0||s===10||s===13)return!1;const i=u.view,[n,l,c]=S(e,a,o);if(!sr(s,i.x,i.y,n,l,c,i.eye))return!1;const w=qa.at(s);return s!==9||Ia(i.x,i.y,i.x+n*(w-i.y)/l,w)&&!se(e,a,o)}function Lo(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=u.view;if(X.matches)return e();be({x:0,y:-5.8,face:a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),arrived:e})}function qo(e,a,o){const i=(c,w)=>{const I=ve(c,w,o);return I&&Math.hypot(I.x-e,I.y-a)<I.r?I.z:1/0},n=xt.map(c=>({...c,far:i([c.x,c.y,c.z],c.size*.51)}));n.push({far:Math.min(...[.6,1.5,2.4].map(c=>i([$.x,$.y,c],.72))),lift:!0}),At.hidden||n.push({...Je,far:i([Je.x,Je.y,Je.z],Je.reach),arrived:()=>At.click()});const l=n.reduce((c,w)=>w.far<c.far?w:c);return l.far<1/0?l:null}function _o({turn:e,stand:a,arrived:o,lift:i}){if(i)return Vt();const n=u.view.angle,l=n+Math.atan2(Math.sin(e-n),Math.cos(e-n));be({x:a*Math.sin(e),y:a*Math.cos(e),face:l,arrived:o}),X.matches&&o?.()}const Na=1.5,fa=t.querySelector(".enter-room"),Pa={},Ba=(e,a)=>Pa[e]??=a().finally(()=>{delete Pa[e]});function da(e){let a;const o=new Promise((i,n)=>{a=setTimeout(()=>n(Error("The rooms by the lift did not come in time")),3e4)});return Promise.race([$o(e),o]).finally(()=>clearTimeout(a))}async function $o(e){e>=10&&e<13&&!fe&&await Ba("gallery",async()=>{const a=await import("./upper.js?v=4e09150d33");k.signal.aborted||(u.raise(a),fe=a)}),Io[e]&&!K[e]&&await Ba(e,async()=>{const a=await Io[e](u,{time:()=>W,still:()=>te,here:()=>A&&s===e,sing:Q,paint:()=>{te?ne():_e()},lookUp(o){te?je(o):ee=o},horizon:Ro,space:No,go:Uo,ride:()=>Vt(),rename(o,i){({play:Ue,feed:Le,sail:et,identify:Be})[o].textContent=i},say(o,i,n){we(K[e].title,o,i),n&&(pe[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+n})),Te.shown()||Kt(t.querySelector(".compass")))}});k.signal.aborted||(K[e]=a,Mt[e]=a.seats)})}function Uo({x:e,y:a,face:o},i){q||h?.between||_||(me&&(me={x:e,y:a}),yt(i(d,f,e,a),void 0,{face:Ge(o),led:!0}))}function No(){_t(),Te.reset();const{left:e,top:a,width:o,height:i}=y.getBoundingClientRect(),n=Math.min(720,o-(o>i?184:32)),l=(o-n)/2;let c=12,w=i-12;for(const ue of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const Xe=ue.getBoundingClientRect();!Xe.width||Xe.right-e<l||Xe.left-e>l+n||(Xe.top+Xe.bottom<2*a+i?c=Math.max(c,Xe.bottom-a):w=Math.min(w,Xe.top-a))}const I=Math.max(8,Math.min(30,(w-c)*.1-8)),B=c+I,J=Math.max(120,w-I-B);return{y:B,w:n,h:J,width:o,height:i}}const Ge=e=>p+Math.atan2(Math.sin(e-p),Math.cos(e-p));function It(e){Kt(fa),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),Ea()}const Ca=e=>queueMicrotask(()=>Q(e)),ha=[.045,-.13];function ma(e){[d,f]=e?In(d,f):ct(d,f+$.r),e&&(f-=$.r),p+=e?-$.turn:$.turn}function Vt(e){if(s===13||e)return Po(s===13);if(_||h?.aboard)return;const a=s<0,o=re={told:!fe},i=a?$.stand:8.45,[n,l]=ct(0,i),c=a?$.turn:$.turn+Math.PI;o.told?we("The lift","On its way","It will be here in a moment."):a&&me&&He(),da(10).then(()=>{if(!A||_||re!==o)return;if(Re(),X.matches)return q?Ft(()=>qt(a)):qt(a);const w=()=>{ie={x:n,y:l},lt({x:$.x,y:$.y,eye:Ye,face:Ge(c),aboard:!0},()=>Ga(a))};a?be({x:n,y:l,face:Ge(c),arrived:w}):yt(fe.upperWay(d,f,n,l),w,{face:Ge(c)})}).catch(()=>{!A||re!==o||(re=null,we("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function Po(e){if(_||h?.aboard)return;const a=re={told:!e&&!K[13]},o=2.05,[i,n]=e?[0,o]:ct(0,$.stand),l=e?Math.PI:$.turn;a.told?we("The lift","On its way","It will be here in a moment."):me&&He(),da(e?-1:13).then(()=>{if(!A||_||re!==a)return;if(Re(),X.matches)return q?Ft(()=>Lt(e)):Lt(e);const[c,w]=e?ha:[$.x,$.y],I=()=>{ie={x:i,y:n},lt({x:c,y:w,eye:Ye,face:Ge(l),aboard:!0},()=>Da(e))};e?yt(K[13].way(d,f,i,n),I,{face:Ge(l)}):be({x:i,y:n,face:Ge(l),arrived:I})}).catch(()=>{!A||re!==a||(re=null,we("The lift","It is not running","The lower level did not load. Check the connection, then try again."))})}function Da(e){_={up:e,below:!0,t:0,rate:1,rung:!1},!e&&s!==13&&(ma(!0),It(13)),e||([d,f]=ha,Z=$.deep),Oa(e,e?"To the hall. Tap to go faster.":"To the lower level. Tap to go faster.")}function Lt(e,a){_=null,u.hoist.splice(0,4,...bo(e,99).hoist),Z=0,e?s===13&&(ma(!1),It(-1)):(t.dispatchEvent(new CustomEvent("landed",{detail:13})),s!==13?(ma(!0),It(13)):pe.forEach((o,i)=>{o.textContent=ut[i]})),me=void 0,!a&&([d,f]=e?ct(0,$.stand-.3):[0,K[13].stop],p=e?$.turn+Math.PI:0,ne())}function Ga(e){_={up:e,t:0,rate:1,rung:!1},e&&It(10),Oa(e,e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster.")}function Oa(e,a){Kt(fa),fa.hidden=!0,Ca("lift"),we("The lift",e?"Going up":"Going down",a),_e()}function Bo(e){_.t+=e*_.rate;const{hoist:a,ground:o,inward:i,done:n}=(_.below?bo:Sa)(_.up,_.t);if(u.hoist.splice(0,a.length,...a),Z=o,!_.turned&&!_.below){const l=Ge($.turn+(i?Math.PI:0));p+=(l-p)*(1-Math.exp(-e*_.rate/.75))}!_.rung&&_.t>1.1+8.5&&(_.rung=!0,Ca("arrive")),n&&Co()}function Co(){const{up:e}=_;if(_.below){Lt(e,!0),[d,f]=e?[$.x,$.y]:[...ha];const[i,n]=e?ct(0,$.stand-.3):[0,K[13].stop];return lt({x:i,y:n,eye:Ye,face:p,slow:.6},()=>{})}const[a,o]=ct(0,e?8.2:$.stand-.3);qt(e,!0),[d,f]=[$.x,$.y],lt({x:a,y:o,eye:Ye,face:e?Ge($.turn+Na):p,slow:.6},()=>{})}const ja=()=>_.below?Lt(_.up):qt(_.up);function qt(e,a){_=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),u.hoist.splice(0,3,...Sa(e,99).hoist),Z=e?$.up:0,e!==(s===10)?It(e?10:-1):pe.forEach((o,i)=>{o.textContent=ut[i]}),me=void 0,!a&&([d,f]=ct(0,e?8.2:$.stand-.3),p=e?$.turn+Na:$.turn+Math.PI,ne())}const Do=(e,a,o)=>fe.portals.find(({turn:i,r:n})=>[.7,1.5,2.2].map(c=>ve([n*Math.sin(i),n*Math.cos(i),Z+c],.85,o)).some(c=>c&&Math.hypot(c.x-e,c.y-a)<c.r));function Go({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(X.matches)return i();yt(fe.upperWay(d,f,a*Math.sin(e),a*Math.cos(e)),i,{face:Ge(e)})}const Oo=(e,a,o)=>[.6,1.5,2.3].some(i=>{const n=ve([$.x,$.y,Z+i],.72,o);return n&&Math.hypot(n.x-e,n.y-a)<n.r});function jo(e,a,o){const i=Do(e,a,o);if(i)Go(i);else if(Oo(e,a,o))Vt();else if(!St(e,a,o))return Xo(e,a,o);return!0}function Xo(e,a,o){const i=De(e,a,o,Z);if(!i||i.z>24)return!0;const n=Math.hypot(i.x,i.y),l=Math.max(7.6,Math.min(9.6,n));return n<6||n>11.5||!Oe(i.x*l/n,i.y*l/n)||yt(fe.upperWay(d,f,i.x*l/n,i.y*l/n),void 0,{marked:!0}),!0}const Wo=(e,a,o)=>K[s].tap(e,a,[u.view.x,u.view.y,u.view.eye],S(e,a,o),i=>Yo(i,o));function Yo(e,a){const o=u.view,i=e[0]-o.x,n=e[1]-o.y,l=i*Math.sin(o.angle)+n*Math.cos(o.angle);if(l<.2)return null;const c=(i*Math.cos(o.angle)-n*Math.sin(o.angle))*o.sx/l,w=(e[2]-o.eye)*o.sy/l+o.lift;return Math.abs(c)>1||Math.abs(w)>1?null:{x:(c+1)/2*a.width,y:(1-w)/2*a.height}}function Ho(e,a,o){const i=De(e,a,o,0);if(!(!i||i.z>16))for(let n=1;n>.1;n-=.03){const l={x:d+(i.x-d)*n,y:f+(i.y-f)*n,marked:!0};if(Oe(l.x,l.y))return be(l)}}const Ko={3:(e,a,o,i)=>{const n=C(Bt,a,o,i);return n&&m(),n},5:(e,a,o,i)=>{const n=C(Ct,a,o,i);return n&&g(),n},6:(e,a,o,i)=>wt(e)||St(a,o,i),7:e=>ye(e),8:(e,a,o,i)=>{if(V(yo,.2,a,o,i))return b(),!0;const n=De(a,o,i,.8),l=n&&n.z<16&&er(n.x,n.y);return l&&L(),l||St(a,o,i)},9:(e,a,o,i)=>Y(a,o,i)||St(a,o,i),10:(e,a,o,i)=>jo(a,o,i)},Xa={8:Si,...Ii,...To,...$i(U)};for(const[e,a]of Object.entries(qi))Xa[e]=[_i[e],a];const Wa=()=>Xa[s]??K[s]?.labels??[];function Vo(e){const a=y.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if(_){_.rate=4;return}if(Ua(o,i,a))return Lo();const n=u.view,l=S(o,i,a),c=Wa().findIndex(({print:I})=>I&&Ai(I,[n.x,n.y,n.eye],l));if(c>=0){t.dispatchEvent(new CustomEvent("inspect-print",{detail:c}));return}if(K[s]?Wo(o,i,a)||St(o,i,a):Ko[s]?.(e,o,i,a))return;if(Ie[s]&&!te){const{at:I,reach:B}=Ie[s],J=ve(I,B,a);if(J&&Math.hypot(J.x-o,J.y-i)<J.r)return Rt()}const w=s<0&&qo(o,i,a);w?_o(w):Ho(o,i,a)}function Zo(){const e=jt(y.getBoundingClientRect());e.length&&e.every(a=>vt.has(a.key))&&(vt=new Set(xe?[xe.key]:[])),kt(e.find(a=>!vt.has(a.key))??e[0])}Be.onclick=()=>{if(ot("identify"))return;if(s===7)return Zo();const e=u.poses(),a=y.getBoundingClientRect();for(let o=1;o<=Nt.length+bt.length;o++){const i=(nt+o)%(Nt.length+bt.length),n=i-Nt.length,l=n>=0&&pt(n,a);if(l)return Ce(n,l);if(n>=0)continue;const c=Pt.slice(0,i).reduce((B,J)=>B+J,0);let w=-1,I=1/0;for(let B=c;B<c+Pt[i];B++){const J=rt(B,e,a),ue=J&&Math.hypot(J.x-a.left-a.width/2,J.y-a.top-a.height/2);J&&ue<I&&(I=ue,w=B)}if(w>=0)return gt(w)}gt(-1),nt=-1,we("Species guide","No animals in view","Turn toward the glass, then press Identify again."),te&&ne()};function Qo(){if(!me||h?.led||Math.hypot(d-me.x,f-me.y)<3)return;const e=u.poses(),a=y.getBoundingClientRect(),o=()=>{for(let i=0;i<Gt[0][2]*8;i+=8)if(ve([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(s===6?xe?pt(xe.bones,a):Pe>=0&&rt(Pe,e,a):xe&&(xe.key==="v0"?o():ve(xe.at(),.3,a)))){if(s<0)return He();pe.forEach((i,n)=>{i.textContent=ut[n]}),me=xe=void 0,Pe=-1,u.choose(-1)}}function _t(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",A&&e.target.tagName!=="SELECT"&&Object.hasOwn(xa,e.code)),clearTimeout(Se),A&&La(s)&&(Se=setTimeout(function a(){E||[...ae.values()].some(o=>o.down)?Se=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,_t,{passive:!0,...x});let Ya=0,Ha,ua,pa,wa;function va(){clearTimeout(Ha);const e=performance.now(),a=120-(e-Ya);if(a>0){Ha=setTimeout(()=>{A&&va()},a);return}Ya=e;let o=0;if(s===6){const n=u.poses();for(const l of[0,2])for(let c=so[l]*8;c<(so[l]+Pt[l])*8;c+=8)o=Math.max(o,1-(Math.hypot(n[c]-d,n[c+1]-f,n[c+2]-P)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[d,f,p,s,o,s===7?wn(d,f):"stone",u.waves.hour]}));const i=(n,l,c)=>(n-l>0&&n-l<3&&t.dispatchEvent(new CustomEvent("cue",{detail:c})),n);s===7?(ua=i(Math.floor(W/vn),ua,"spout"),pa=i(zo(W),pa,"frog"+ur(zo(W)))):ua=pa=void 0,s===1?wa=cr(W).map(([n,l],c)=>i(l,wa?.[c],n)):wa=void 0}function Jo(){const e=xe?.at(),a=e&&ve(e,.3,y.getBoundingClientRect());Ve.hidden=!a,a&&(Ve.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=h?.marked&&ve([h.x,h.y,Z],.3,y.getBoundingClientRect());Ae.hidden=!o,o&&(Ae.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function Ka(){let e=-1;const a=Math.hypot(Je.x-d,Je.y-f);return!At.hidden&&a<1.5&&((Je.x-d)*Math.sin(p)+(Je.y-f)*Math.cos(p))/a>.85&&(e="book"),xt.forEach(({x:o,y:i,r:n,stand:l},c)=>{const w=Math.hypot(o-d,i-f);w<n-l+.7&&((o-d)*Math.sin(p)+(i-f)*Math.cos(p))/w>.92&&(e=c)}),ya($.x,$.y,2.5,.9)&&(e="lift"),e}const Va=()=>s===10||s===13;function ei(){const e=s===10;[d,f,p]=e?[$.x,$.y,$.turn]:[0,0,0],e?X.matches?qt(!0):Ga(!0):X.matches?Lt(!1):Da(!1)}let Za;const ti=setInterval(()=>{A&&!H&&!document.hidden&&Ta(s)&&Za!==Aa()&&ne()},1e3);k.signal.addEventListener("abort",()=>clearInterval(ti),{once:!0});function ai(e){const a=ae.size||E||Qa();K[13]?.pose(u.hoist[0]+$.deep,u.hoist[3]),s===13&&Z>Ln?u(...ct(d,f+$.r),p+$.turn,-1,W,a,e,dt(),he,Z-$.deep+P):u(d,f,p,s,W,a,e,dt(),he,Z+P)}function oi(){_||h?.between&&s===10||t.dataset.space!==String(s)||(s===10?z(ii()):s===13?z(K[13].before(d,f,p)):s<0&&z(Ka()))}function ne(e=0,a=Ma){if(A){cancelAnimationFrame(Jt),Za=Ta(s)&&Aa();try{ai(e)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}Te.draw(s,d,f,p,La(s)?Math.floor(W*8):0),Qo(),Jo(),it(me?nt:-1,Pe<0?0:u.poses()[Pe*8+5]),st(),va(),la(),oi()}}function ya(e,a,o,i){const n=Math.hypot(e-d,a-f);return n<o&&((e-d)*Math.sin(p)+(a-f)*Math.cos(p))/n>i}function ii(){if(ya($.x,$.y,4.6,.9))return"lift";const e=fe.portals.find(({turn:a,r:o})=>ya(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function Oe(e,a){return s===7?Bi(e,a):s===6?Vi(e,a):s===8?Zn(e,a):s===9?$n(e,a):s===10?fe.upperPath(e,a):K[s]?K[s].path(e,a):s<0?or(e,a):Ci(s,e,a)}let Zt=0;function ni(e){const a=t.querySelector(".quality");Zt=a.value==="uhd"&&e>1e3?Zt+1:0,!(Zt<2)&&(Zt=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function ri(e){const a=new Map;for(const[o,i]of ae){const n=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(n,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&ae.delete(o)}return a}function si(e,a){if(X.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=n=>Math.abs(n)<.004?0:n;return oe=i(oe+(a.forward/e-oe)*o),ge=i(ge+(a.right/e-ge)*o),le=i(le+(a.turn/e-le)*o),$e=i($e+(a.nod/e-$e)*o),!E&&de&&(p+=de*e,de*=Math.exp(-e/.2),Math.abs(de)<.015&&(de=0)),{forward:oe*e,right:ge*e,turn:le*e,nod:$e*e}}function li(e,{turn:a,nod:o}){p+=a*1.85,je(he+o*1.3),ee!==null&&(je(X.matches?ee:he+(ee-he)*(1-Math.exp(-e/.24))),Math.abs(ee-he)<.004&&(je(ee),ee=null))}function ci(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),n=2.7/i*Math.min(1,e/(Math.hypot(a,o)||1)),l=n*(a*Math.sin(p)+o*Math.cos(p)),c=n*(a*Math.cos(p)-o*Math.sin(p));for(let w=0;w<i;w++)Oe(d+l,f)&&(d+=l),Oe(d,f+c)&&(f+=c)}function fi(e){h?.between&&e.turn&&(h.face=void 0);const a=!h||h.between&&Math.hypot(h.x-d,h.y-f)<.02;q&&a&&(e.forward||e.right)&&Ft()}function di(e){const a=(i,n)=>(e.get(i)||0)-(e.get(n)||0);e.size&&!h?.between&&(h=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(ee=null),fi(o),(h?.between||q||_)&&(o.forward=o.right=0),_&&(e.size||E)&&(_.turned=!!(o.turn||E)),o}function ba(e){if(H=0,!A||ga||!t.open||document.hidden)return;if(!ae.size&&!E&&e-O<12){H=requestAnimationFrame(ba);return}const a=Math.max(0,Math.min(.15,(e-O)/1e3));ni(e-O),O=e;const o=ri(a),i=si(a,di(o));li(a,i),h&&mi(a),_&&Bo(a),ci(a,i);const n=dt();n&&(W+=a),Ke(),ne(a),A&&(o.size||n||Qa())&&(H=requestAnimationFrame(ba))}const Qa=()=>!!(h||_||oe||ge||le||de||$e||ee!==null);function je(e){he=Math.max(-.95,Math.min(.95,e));const a=Math.abs(he)>.25;a!==(Ne.dataset.away==="true")&&(Ne.dataset.away=a,Ne.textContent=a?"Look ahead":"Look up")}Ne.onclick=()=>{ee=Ne.dataset.away==="true"?0:-.8,_e()};function hi(e,a){if(a<=1e-6)return 0;const o=[d,f],i=Math.max(1,Math.ceil(e/.1)),n=(h.x-d)/a*e/i,l=(h.y-f)/a*e/i;for(let c=0;c<i;c++){const w=d+n,I=f+l;(h.between||Oe(w,f))&&(d=w),(h.between||Oe(d,I))&&(f=I)}return Math.hypot(d-o[0],f-o[1])}function mi(e){const a=Math.hypot(h.x-d,h.y-f);h.face!==void 0&&(p+=(h.face-p)*(1-Math.exp(-e/(h.slow??.28)))),h.between&&(P=h.eye+(h.low-h.eye)*(h.from?Math.min(1,a/h.from):0)),h.speed=Math.min((h.speed??0)+e*(h.between?3:7),h.between?1.3:2.7,h.passing?2.7:.25+a*2.6);const o=Math.min(a,h.speed*e);h.stuck=hi(o,a)<o*.3?h.stuck+e:0,!(h.face!==void 0&&Math.abs(h.face-p)>=.004)&&(a<(h.passing?.3:.02)||!h.between&&h.stuck>.25)&&Ja()}function Ja(){if(h.between)return sa();const{arrived:e,speed:a}=h;h=null,e?.(a)}function ui(){h&&!h.between&&(Oe(h.x,h.y)&&([d,f]=[h.x,h.y]),p=h.face??p),h&&Ja(),_&&ja(),ne()}function _e(){H||(O=performance.now(),H=requestAnimationFrame(ba))}function Qe(){_&&ja(),h?.aboard&&Object.assign(h,ie),h?.between&&(h.arrived=void 0,sa()),ae.clear(),$t(),E=h=ee=null,oe=ge=le=de=$e=0,cancelAnimationFrame(H),H=0,_t()}const xa={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function eo(e){if(Object.hasOwn(xa,e.code)){if(e.type==="keyup")return at(e.code);e.target.tagName==="SELECT"||!A||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),Ee(e.code,xa[e.code]))}}t.addEventListener("keydown",eo,x),t.addEventListener("keyup",eo,x),window.addEventListener("blur",Qe,x);let ga=!1;function ka(){tt(),A&&!H&&ne()}document.addEventListener("visibilitychange",()=>{Qe(),document.hidden||ka()},x),window.addEventListener("focus",ka,x);const Qt=[...t.querySelectorAll("[data-walk]")];function $t(){const e=new Set([...ae.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of Qt)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of Qt)e.onpointerdown=a=>{a.button!==0||!A||(e.setPointerCapture(a.pointerId),Ee(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(ae.get(a.pointerId).touch=!0,$t()))},e.onpointermove=a=>{const o=ae.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),n=Qt.includes(i)?i.dataset.walk:null;n!==o.action&&((n==="up"||n==="down")&&Re(),o.action=n,o.remaining=0,$t())},e.onpointerup=a=>{at(a.pointerId),$t()},e.onpointercancel=e.onlostpointercapture=a=>{ae.get(a.pointerId)?.down&&ae.delete(a.pointerId),$t()},e.onclick=a=>{a.detail||!A||(Ee(e,e.dataset.walk),at(e))};const to=e=>e.pointerType==="touch"?10:6;y.onpointerdown=e=>{E||e.button!==0||(y.setPointerCapture(e.pointerId),de=0,ee=null,E={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},y.onpointerup=e=>{const a=Math.abs(e.clientX-E?.from[0]);if(E?.id===e.pointerId){if(!E.turned&&!E.tilted&&a<to(e))return Vo(e);he&&Math.abs(he)<.1&&(ee=0),!X.matches&&E.turned&&e.timeStamp-E.stamp<60&&(de=Math.max(-2.6,Math.min(2.6,E.rate)))}},y.onpointermove=e=>{if(!E&&e.pointerType==="mouse"){const i=y.getBoundingClientRect();y.style.cursor=Ua(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(E?.id!==e.pointerId)return;Math.abs(e.clientX-E.from[0])>=to(e)&&(E.turned=!0),!E.tilted&&Math.abs(e.clientY-E.from[1])>=24&&(E.tilted=!0,E.y=e.clientY),E.tilted&&(je(he-(e.clientY-E.y)*2/y.clientHeight),E.y=e.clientY);const a=(E.x-e.clientX)*3/y.clientWidth,o=Math.max(1,e.timeStamp-E.stamp)/1e3;p+=a,E.turned&&h&&(h.face=void 0),E.rate+=(a/o-E.rate)*Math.min(1,o/.05),E.stamp=e.timeStamp,E.x=e.clientX,_e()},y.onlostpointercapture=e=>{E?.id===e.pointerId&&(E=null,_e())},y.addEventListener("webglcontextlost",()=>Ma("lost"),x),t.querySelector(".quality").addEventListener("change",()=>ne(),x),y.addEventListener("reprinted",()=>{A&&!H&&ne()},x);let Jt;const ao=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,Jt=requestAnimationFrame(()=>Ma(o))};ne(0,a),A&&e&&K[s]?.reshaped()&&ne(0,a)});ao.observe(y);function oo(){A=!1,cancelAnimationFrame(Jt),Qe(),k.abort(),ao.disconnect(),Te.remove(),it.remove(),Ve.remove(),Ae.remove(),y.remove();for(const e of[Me,Le,Ue,et,Ne,Fe,Be,...Qt])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;u.close()}function Ma(e){G(e),oo()}y.hidden=!0,t.prepend(y,Ae);function Ea(){Me.hidden=s<0;const e=K[s]?.buttons;Be.hidden=e?!e.identify:s!==6&&s!==7,Be.textContent=e?.identify?.[0]??"Identify",e?Be.removeAttribute("aria-label"):Be.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),xe=me=void 0,ut=pe.map(a=>a.textContent),vt.clear(),nt=Pe=-1,u.choose(-1),u.begin(null),ze=null,Ie[s]&&(Ue.textContent=Ie[s].label),s===9&&(Ue.textContent="Use the computer"),e?.play&&(Ue.textContent=e.play[0]),Le.textContent=e?.feed?.[0]??(s===8?"Use the computer":s===9?"Touch the water":"Feed the koi"),et.textContent=e?.sail?.[0]??(s===8?"Review desk":"Use the computer"),y.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),tt()}return{dispose:oo,prepare:da,takeLift:Vt,labels:Wa,diagram:()=>K[s]?.diagram?.(),backUpstairs(){const{turn:e,stand:a}=fe.portals.find(o=>o.room===s);Qe(),q=null,P=Ye,[d,f,p]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],u.hoist.splice(0,3,...Sa(!0,99).hoist),Z=$.up,je(0),Te.reset(),s=10,Ea(),ne(),A&&!X.matches&&y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),_t()},hold(e){ga!==e&&(ga=e,e?(Re(),Qe()):ka())},enter(e,a,o){_=re=null,Qe(),q=null,P=Ye,Te.reset(),s=o,Z=0,u.hoist.splice(0,4,0,1,0,0),Ea();const{turn:i,stand:n}=xt[e];p=i,d=a?n*Math.sin(p):0,f=a?n*Math.cos(p):0;const l=K[s]?.stop??(s===6?Ki:-4.4);s>=0&&(d=p=0,f=X.matches?l:-5.8),je(0),Ne.hidden=!1,A=!0,tt(),y.hidden=!1,K[s]?.enter(te),Va()&&ei(),ne(),A&&!X.matches&&(y.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&!Va()&&be({x:0,y:l})),_t()},exit(){it(-1,0),Me.hidden=Be.hidden=Le.hidden=Ue.hidden=et.hidden=Ne.hidden=Ve.hidden=Ae.hidden=!0,clearTimeout(Se),t.classList.remove("observing","by-foot"),A=!1,_=re=null,cancelAnimationFrame(Jt),Qe(),q=null,P=Ye,Fe.hidden=!0,t.classList.remove("seated"),y.hidden=!0,u.rest()}}}
