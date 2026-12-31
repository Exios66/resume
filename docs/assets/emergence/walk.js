import{portraitCard as Zo}from"./field-guide.js?v=2f44c2ed67";import{returnable as Qo,begin as qt,compile as Ka,sunlight as Jo,waterLight as ei,swell as ti,movement as ai,frames as Zt,shadowPass as oi,reefPass as ii,finishPass as ni,netUnit as ri}from"./render-passes.js?v=7a6e15e7db";import{compass as si}from"./compass.js?v=ea3213a4ed";import{printPass as li}from"./prints.js?v=91ac208e18";import{mailPrints as ci,lying as fi}from"./mailpieces.js?v=95757f1e7a";import{panelPrints as di}from"./panels.js?v=7cca63e888";import{hasClock as ba,clockHands as ya}from"./clock.js?v=7834006b44";import{interior as hi,hallAdditions as mi,meshed as ui,gardenPath as pi,roomPath as wi}from"./rooms.js?v=30bd1fd829";import{shoal as vi,reefSources as xi,species as Ut,counts as $t,reach as bi,casters as yi,firsts as Va}from"./reef.js?v=1d7319fd3e";import{pond as gi,pondField as Za,overWater as ki,residents as Mi}from"./garden.js?v=333b90ebd8";import{bathysphere as Qa,dome as Ei,lamps as Qt,signs as Ye,signSize as Ja,screenHigh as eo,curtainHigh as to,arrival as zi,aquariumPath as Ti,clearSight as Ai,seatBy as Ri,onSeat as Fi,standing as rt}from"./aquarium.js?v=0eebe71f5e";import{hung as ft}from"./bones.js?v=da2c8a875d";import{jellySources as Si}from"./jellies.js?v=5877d23299";import{skins as Ii,skinSize as ao}from"./skins.js?v=53ffe94bb7";import{glassPass as Li,glassSources as _i}from"./glass.js?v=d5a220fcfb";import{chandelierPass as qi,chandelierSources as Ui,chandelierLight as $i}from"./chandelier.js?v=1d46550205";import{creased as Ni,surfaces as Pi}from"./surfaces.js?v=76a735b4b6";import{sea as Bi,caustics as Di,net as ga}from"./water.js?v=4099e10017";import{motesPass as Ci,motesSources as Gi}from"./motes.js?v=7030620078";import{paving as Oi,spoutBeat as Xi}from"./places.js?v=2b56a22585";import{acts as Le,begun as oo,glowing as ji,lasts as Jt,heads as Yi,runsOf as io,parting as Wi}from"./exhibits.js?v=654d97a9dd";import{crowns as Hi}from"./flora.js?v=ea2b18a64e";import{wavePass as Ki}from"./waveroom.js?v=548f43c883";import{helm as Nt}from"./helm.js?v=8dc41fafef";import{anthill as Pt}from"./anthill.js?v=d8d141c764";import{monitor as no,onMonitor as ro}from"./mailscreen.js?v=9c698c8daa";import{tubePass as Vi,tubeSources as Zi,tubeLight as ka}from"./tube.js?v=28069eab90";import{lift as V,liftPass as Qi,liftSources as Ji,hoisted as en,cabLight as tn,galleryLight as an,byLift as Ma,journey as Ea}from"./lift.js?v=970a0f5fb1";import{pool as Bt,desk as xt,keyboard as on,hours as nn,wavePath as rn,waveSeat as sn,waveWay as ln,waterAhead as cn,ontoDesk as fn,seatAhead as dn,onWaveSeat as hn,overlooks as mn,sees as za,lapsBy as un,dripsBy as pn,dripAt as wn,drips as vn,bellAt as so}from"./poolroom.js?v=3c6c03a27e";import{carried as xn,pigeonholes as bn,letters as yn,posted as gn,post as lo,mailroomPath as kn,mailroomWay as Mn,chairBy as co,onChair as En,onDesk as zn,seat as Tn,gate as fo,wall as bt}from"./mailroom.js?v=8dc70f62e0";import{cases as An}from"./cases.js?v=cf6214ea02";import{bays as dt,isGallery as Ta,hallPath as Rn}from"./bays.js?v=e71952df3c";import{lectern as et,lecternLamp as Fn}from"./lectern.js?v=a0c78a6a78";import{vault as Sn}from"./ceiling.js?v=a13c97d990";import{door as Aa,pivots as In,throughDoor as Ln}from"./landmarks.js?v=8dc741919d";import{fleet as _n,heard as qn,tags as yt,masts as ea,mastHigh as Un,runways as ce,taxiway as Me,gates as ho,terminal as st,level as Ra,movers as $n}from"./airport.js?v=41571452c5";import{lightsPass as Nn,lightsSources as Pn}from"./lights.js?v=2d2591903d";import{croaks as mo,caller as Bn}from"./fauna.js?v=3ee9893613";import{gardenLife as Dn,gardenSources as Cn,visitors as Dt,feeding as Gn,feedingLasts as On,pondLight as Xn,poolLight as jn}from"./pond.js?v=2a93e42405";const uo=.07,Yn=`#version 300 es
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
${ai}
#if hall==8
${xn}
#endif
#if hall<0
${en}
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
    // The lift's cab, its doors and its dial (lift.js).
    if (material>31) { world = hoisted(world,material>>5); material &= 31; }
#endif
    // What an exhibit has moved is lit by its faces: its smooth normals describe it at rest.
    if (distance(world,point.xyz*.001)<1e-4) soft = smoothed.xyz;
#if hall==1
    // An airliner is stiff: its normals turn with it.
    if (phase==${yt[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${yt[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${yt[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,Wn=`#version 300 es
#define PLAIN (part<=0)
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${Qt.length}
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
${Jo}
${ei}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${ti}
${oo}
${ji}
${Xn}
#if hall==7 && PLAIN
${Hi}
#endif
#if part==3
${Sn}
#endif
#if hall==8
${bn}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${bt.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${fo.map(t=>t.toFixed(2)).join(",")})-p;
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
${Bi}
${$i}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Qt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Qt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
${Pi}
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
${jn}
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
    vec2 uv=world.xy*vec2(.63,1.4)+slope*.12+vec2(-.05,.11)*clockTime;
    vec2 ripple=texture(grains,uv*.73).rg-.5;
    vec3 n=normalize(vec3(-slope+.32*ripple,1.));
    vec3 ray=normalize(vec3(eye.xy,stature)-world);
    // A slope that faces away is seen through the water, not off its skin.
    float toward=dot(n,ray), grazing=pow(1.-min(1.,abs(toward)),3.)*smoothstep(-.5,.1,toward);
    float crest=smoothstep(.62,1.05,world.z+.34*ripple.x);
    float foam=crest*(.55+.45*smoothstep(.42,.62,noise(uv*13.)));
    float sun=pow(max(0.,dot(reflect(-ray,n),normalize(vec3(0.,1.,.34)))),72.);
    // Deep teal in the troughs; light comes through the thin crests from behind.
    vec3 base=mix(vec3(.010,.085,.17),vec3(.022,.42,.49),smoothstep(-.9,1.05,world.z));
    base+=vec3(.10,.46,.38)*smoothstep(.2,1.,world.z)*pow(max(0.,-dot(normalize(vec3(slope,0.)+1e-4),ray)),2.)*.6;
    base+=vec3(.20,.40,.50)*grazing+vec3(.12,.44,.42)*caustic(uv,clockTime*.6)*.30;
    base=mix(base,vec3(.80,.97,.95),foam*.86);
    base+=vec3(1.,.84,.48)*sun;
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
  const vec3 palette[37] = vec3[37](vec3(.95,.58,.21),vec3(.88,.78,.68),
    vec3(.12,.16,.255),vec3(.07,.38,.37),vec3(.56,1.,1.),vec3(1.,.86,.50),
    vec3(0),vec3(0),vec3(1.,.35,.65),vec3(0),vec3(.42,.57,.72),
    vec3(.04,.40,.53),vec3(.47,.25,.145),vec3(1.,.55,.66),vec3(.21,.58,.29),vec3(.42,.73,.43),
    vec3(0),vec3(.60,.42,.90),vec3(.97,.92,.82),vec3(.78,.16,.10),vec3(.20,.36,.92),vec3(.09,.36,.20),
    vec3(.52,.47,.40),vec3(.16,.32,.13),vec3(.62,.85,.90),vec3(0),vec3(1.,.74,.38),vec3(1.,.50,.10),vec3(.96,.95,.92),vec3(.40,.41,.42),vec3(.72,.16,.08),vec3(1.,.70,.79),vec3(.72,.16,.08),vec3(.56,.62,.27),vec3(.95,.88,.76),vec3(1.,.70,.30),vec3(.30,.165,.09));
  // Lay the stone along the face it is cut into, so fluting and steps keep its scale.
  vec3 side=abs(n);
  // Round things are lit as round, facing whichever way their triangle does.
  if (dot(soft,soft)>.2) {
    vec3 s=normalize(soft)*sign(dot(soft,flatFace)+1e-6);
    if (dot(s,flatFace)>.3) n=s;
  }
  vec2 p=side.z>max(side.x,side.y) ? world.xy : side.x>side.y ? world.yz+3.1 : world.xz+7.7;
  // Snap the grain to 11 mm texels, but filter it by the smooth coordinate: derivatives of
  // the snapped one are zero or huge, which turned every distant floor to static.
  vec2 texel=floor(p*88.)/88.*.21, right=dFdx(p)*.21, down=dFdy(p)*.21;
  vec4 grain=textureGrad(grains,texel,right,down);
  float wide=sqrt(max(dot(right,right),dot(down,down)))/.21;
  vec3 base=palette[material];
  float glow=0.;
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
    float wash=1.05*smoothstep(${(bt.low-1.2).toFixed(2)},${(bt.low+bt.rows*bt.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${bt.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${yt[0]})<.002 || abs(phase-${yt[1]})<.002 || abs(phase-${yt[2]})<.002, tarmac=world.z<${(Ra+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(Me.x-Me.half-.25).toFixed(2)})*step(q.y,${st.y.toFixed(2)}), way=(1.-smoothstep(${Me.half.toFixed(2)}+.25,${Me.half.toFixed(2)}+.25+aw,abs(ax-(${Me.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(ce.east.half+.3).toFixed(2)},${(ce.east.half+.3).toFixed(2)}+aw,abs(ax-(${ce.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${Me.x.toFixed(2)},ax);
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
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${Me.x.toFixed(2)}))))*step(${Me.from.toFixed(2)},q.y)*step(q.y,${Me.to.toFixed(2)});
    ${ho.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${Me.x.toFixed(2)}));`).join(" ")}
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
  if (material==0 && hall!=6) {
    // Metal has no colour of its own but what it mirrors, tinted.
    vec3 seen=surroundings(reflect(-view,n));
    rgb=mix(rgb*.42,seen*mix(base*1.35,vec3(1.,.93,.80),fresnel*.6)*(.55+.55*shadow),.72);
  }
  rgb+=key*shadow*pow(spec,material==0?48.:19.)*(material==0?.82:.19);
  rgb+=fresnel*mix(vec3(.075,.16,.22),key,.33)*.31;
  if(material==0) rgb+=vec3(.10,.050,.012);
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
    const float front=hall==6 ? ${Aa.at(6).toFixed(2)} : ${Aa.at(0).toFixed(2)};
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
    vec3 to=vec3(${In[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${Jt(2)});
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
    if (material==8 && abs(world.x)<.5 && abs(world.y-${fo[1].toFixed(2)})<.5) {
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
      float on=acting(hall==0 ? ${Jt(0)} : ${Jt(4)}), at=drawing();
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
      if (since>=0.) head=1.6*acting(${Jt(5)})*wake(phase,since/${(Le[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((to[0]+to[1])/2-.02).toFixed(3)});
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
      const vec3 middle[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 right[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 upward[${Ye.length}]=vec3[${Ye.length}](${Ye.map(([,,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${Ye.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${Ja[0].toFixed(4)},-dot(from,upward[which])/${Ja[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${Qa[0].toFixed(3)},${Qa[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${Ei.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${Qt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((eo[0]+eo[1])/2).toFixed(2)})))+.10*noise(q*9.);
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
    vec3 to=vec3(${Fn.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${tn}
    ${an}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${ea.length}]=vec2[${ea.length}](${ea.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${ea.length};i++) {
      vec3 to=vec3(masts[i],${Un.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(st.y-st.deep).toFixed(2)}-world.y))*step(abs(world.x),${st.half.toFixed(1)})*step(world.y,${st.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${ce.east.x.toFixed(2)}))-(${ce.east.half.toFixed(2)})), b=(fract((world.y-(${ce.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(ce.east.to+1).toFixed(1)} : ${(ce.west.to+1).toFixed(1)})*step(${(ce.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${Me.x.toFixed(2)}))-(${Me.half.toFixed(2)})); b=(fract((world.y-(${(Me.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(Me.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${Ra.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${Ra.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(st.y-st.deep-.1).toFixed(2)} && world.y<${st.y.toFixed(1)} && !side1;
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
  ${ka(Nt.tube)}
#elif hall==5
  ${ka(Pt.tube)}
#elif hall==8
  ${ka(no.tube)}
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
}`,po=`#version 300 es
precision lowp float;
void main() {}`,wo=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${oo}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,z,G){const D=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!D)throw Error("WebGL 2 unavailable");const _=Qo(D),x=["murals.webp?v=817b200b74","moonless.webp?v=c09d29d0f5","signs.webp?v=865bf177d2"],m=x.map(()=>new Image),U=()=>{for(const g of m)g.removeAttribute("src")};try{G.throwIfAborted(),G.addEventListener("abort",U,{once:!0}),x.forEach((f,d)=>{m[d].src=new URL(f,import.meta.url)});const g=await Hn(D,t,v,z,G,m);return G.throwIfAborted(),g.close=_,g}catch(g){throw U(),_(),g}finally{G.removeEventListener("abort",U)}}async function Hn(t,v,z,G,D,_){const x=(r,h)=>[Yn,Wn].map(k=>k.replace(`
`,`
#define hall (`+r+`)
#define part (`+h+`)
`));for(const r of[x(-1,-1),x(-1,3),xi,Si,Cn,_i,Ui,Gi,Pn,Zi,Ji])qt(t,...r);const m=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:D}).then(r=>{if(!r.ok)throw Error("Missing room geometry");return r.arrayBuffer()}).catch(r=>{throw Object.assign(Error("The rooms did not download",{cause:r}),{again:!0})}),U=4+8*new DataView(m).getUint32(0,!0);if(U>=m.byteLength||(m.byteLength-U)%6)throw Error("Invalid mesh");const g=new Map,f={program:null};function d(r,h,k){let b=g.get(r+"/"+h);if(!b){const[M,L]=x(r,h),A=Ka(t,M,L);b={program:A};for(const S of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist"])b[S]=t.getUniformLocation(A,S);t.useProgram(A);for(const[S,O]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(A,S),O);if(t.uniform4f(t.getUniformLocation(A,"sunFrame"),...k),h===0){const S=O=>{const E={program:Ka(t,M,O)};for(const I of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])E[I]=t.getUniformLocation(E.program,I);return E};b.outline=S(po),(r===0||r===4)&&(b.drawing=S(wo(r))),t.useProgram(A)}g.set(r+"/"+h,b)}return f.program=b.program,t.useProgram(b.program),b}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const u=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,u);const $=new Int16Array(m,4,(U-4)/2),Z=mi(),y=welded(Z),R=new Int16Array($.length+y.vertices.length);R.set($),R.set(y.vertices,$.length),t.bufferData(t.ARRAY_BUFFER,R,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const s=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s);const F=new Uint16Array(m,U),ee=new Uint16Array(F.length+y.index.length),te=r=>[0,1,2].every(h=>$[4*F[r+h]+2]>8600)&&ye(r)>.5,ye=r=>{const[h,k,b]=[0,1,2].map(S=>[...$.subarray(4*F[r+S],4*F[r+S]+3)]),[M,L]=[k,b].map(S=>S.map((O,E)=>O-h[E])),A=[M[1]*L[2]-M[2]*L[1],M[2]*L[0]-M[0]*L[2],M[0]*L[1]-M[1]*L[0]];return Math.abs(A[2])/(Math.hypot(...A)||1)},[ae,de,Re]=[[],[],[]],Q=r=>[0,1,2].some(h=>$[4*F[r+h]+2]>8560);for(let r=0;r<F.length;r+=3)(te(r)?de:Q(r)?Re:ae).push(...F.subarray(r,r+3));const p=ae.length;ae.push(...Re),F.set(ae),F.set(de,ae.length),ee.set(F),ee.set(y.index.map(r=>r+$.length/4),F.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,ee,t.STATIC_DRAW);const j=[];for(let r=0,h;r<ae.length;r=h){let k=1/0,b=-1/0,M=1/0,L=-1/0;h=Math.min(r+384,r<p?p:ae.length);for(let A=r;A<h;A++){const S=4*ee[A],O=R[S]*.001,E=R[S+1]*.001;k=Math.min(k,O),b=Math.max(b,O),M=Math.min(M,E),L=Math.max(L,E)}j.push({start:r,end:h,x:(k+b)/2,y:(M+L)/2,r:Math.hypot(b-k,L-M)/2})}function T(r,h,k,b,M){const L=Math.sin(k),A=Math.cos(k),S=Math.hypot(1,b),O=M?ae.length:p;let E=0;t.enable(t.CULL_FACE);for(const I of j){if(I.start>=O)break;const B=I.x-r,W=I.y-h;B*L+W*A+I.r*S>=Math.abs(B*A-W*L)*b||(I.start>E&&t.drawElements(t.TRIANGLES,I.start-E,t.UNSIGNED_SHORT,2*E),E=I.end)}E<O&&t.drawElements(t.TRIANGLES,O-E,t.UNSIGNED_SHORT,2*E),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,y.index.length,t.UNSIGNED_SHORT,2*F.length)}function X(r){const h=t.createTexture();return t.bindTexture(t.TEXTURE_2D,h),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,r),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),h}const H=z.map(X);await new Promise((r,h)=>{const k=()=>h(D.reason);if(D.aborted)return k();D.addEventListener("abort",k,{once:!0}),Promise.all(_.map(b=>b.decode())).then(r,h).finally(()=>D.removeEventListener("abort",k))});const q=document.createElement("canvas"),{width:se,height:oe}=_[0],ue=q.getContext("2d");q.width=se,q.height=2*oe;for(const[r,h]of[[_[0],0],[_[0],oe],[_[1],oe]])ue.drawImage(r,0,h);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,q),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,_[2]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const pe=Kn();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,pe),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,ao,ao,0,t.RGBA,t.UNSIGNED_BYTE,Ii()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+ri),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,ga.size,ga.size,ga.frames,0,t.RED,t.UNSIGNED_BYTE,Di()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const We=oi(t,f),Y=ii(t,f),we=ni(t,f),Fe=vi(t,f),Ee=Dn(t,f),tt=Li(t,f),Ne=qi(t,f),gt=Ci(t,f),Pe=Nn(t,f),K=Ki(t),ht=li(t,f,{8:ci,...di},()=>v.dispatchEvent(new Event("reprinted"))),at=Vi(t,f,{3:Nt.tube,5:Pt.tube,8:no.tube}),kt=Qi(t,f),ie=[0,1,0];let _e=null,ze,Se=null,He=-1;const Mt=t.createBuffer(),Ct=t.createBuffer(),Et=t.createBuffer();let qe=-1,Be=0,De=0,Ie,Ue;const ot=document.querySelector(".rotunda .quality"),Te=frameBudget(),ve=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function ge(r,h,k,b){const M=v.clientWidth,L=v.clientHeight,A=Math.min(2,devicePixelRatio),S=Te.sample(r,M,L,A,h,k,b),O=h?A:3840/Math.max(M,L),E=Math.min(O,S/Math.max(M,L),Math.sqrt(8294400/(M*L)),ve/Math.max(M,L)),[I,B]=bufferSize(M,L,E);return(I!==v.width||B!==v.height)&&(v.width=I,v.height=B,Te.resetSamples()),[I,B]}function it(r,h,k){return r<0?[Math.min(h*1.65,k*1.22),Zt.gallery]:[Math.min(h*(r===6?1.64:1.24),k*1.16),r===6?Zt.tank:r===7?Zt.garden:Zt.gallery]}function mt(r,h,k,b,M,L,A,S,O){const[E,I]=it(b,A,S),B=Math.max(-.9,Math.min(1.05,uo+(b===7?.27*ki(r,h):0)+L)),W=Se!==null&&M-Se<Le[b]?.lasts?M-Se:-1,le=b===0||b===4;b!==qe&&le&&(Ue=io(b,G));const C=b===8&&yn(M,W);return{x:r,y:h,angle:k,room:b,time:M,w:A,h:S,frame:I,lift:B,since:W,mail:C,hands:ba(b)&&ya(),camera:[r,h,Math.sin(k),Math.cos(k),O],zoom:[E/A,E/S],lead:W>=0&&le&&Yi(b,Ue,W),filled:C&&gn(M,W),planes:b===1&&_n(M),fish:b===7&&Ee.at(M,ze,I)}}function Ce(r,h,k=h.room){const{time:b,frame:M,lift:L,since:A,camera:S,zoom:O,lead:E,mail:I,filled:B,planes:W,fish:le}=h,C=d(k,r,M);if(t.uniform2f(C.scale,...O),t.uniform1f(C.lift,L),t.uniform4f(C.eye,...S.slice(0,4)),t.uniform1f(C.stature,S[4]),t.uniform4f(C.dial,0,0,0,0),t.uniform1f(C.clockTime,b),h.hands&&t.uniform2f(C.wallClock,...h.hands),t.uniform1f(C.since,A),C.hoist&&t.uniform3f(C.hoist,...ie),E&&t.uniform3fv(C.heads,E),I&&(t.uniform4fv(C.mail,I),t.uniform4fv(C.posted,B)),W&&t.uniform4fv(C.fleet,W),le){const J=ze&&b-ze.at<On;t.uniform4fv(C.koi,le),t.uniform4f(C.fed,...J?[ze.x,ze.y,b-ze.at,1]:[0,0,0,0])}return C}function zt(r){const h=[];let k=hi(r,G,h);De=k.length/4-k.solid,h.length&&(k=ta(k,Fe.plant(h)),t.bindBuffer(t.ARRAY_BUFFER,Mt));const b=inParts(k.subarray(0,k.length-4*De),r),M=De?ta(b.mesh,k.subarray(-4*De)):b.mesh,{vertices:L,normals:A,index:S}=welded(M,Ni(M));t.bindBuffer(t.ARRAY_BUFFER,Et),t.bufferData(t.ARRAY_BUFFER,A,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,Mt),t.bufferData(t.ARRAY_BUFFER,L,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,S,t.STATIC_DRAW),Be=k.length/4-De,Ie=b.ends.map((O,E)=>{const I=E?b.ends[E-1]:0;return{start:I,count:O-I,chunks:Ta(r)?roomChunks(b.mesh.subarray(4*I,4*O)):null}}),g.has(r+"/0")||(qt(t,x(r,0)[0],po),(r===0||r===4)&&qt(t,x(r,0)[0],wo(r)),Ie.forEach((O,E)=>{(O.count||!E)&&qt(t,...x(r,E))})),qe=r}function Ke(r){r>=0?(t.bindBuffer(t.ARRAY_BUFFER,Mt),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Ct),r!==qe&&zt(r),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,Et),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,u),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const Tt=r=>{r>=0?t.drawElements(t.TRIANGLES,Be,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,F.length+Z.solid,t.UNSIGNED_SHORT,0)};function ut(r){const{x:h,y:k,angle:b,room:M,time:L,frame:A,lift:S,since:O,camera:E,zoom:I,lead:B,mail:W,planes:le}=r,C=d(M,0,A),J=B?C.drawing:C.outline;function Ze({start:Qe,count:ke,chunks:be}){be?visibleRanges(be,h,k,b,I[0],(Ge,Ft)=>t.drawElements(t.TRIANGLES,Ft,t.UNSIGNED_INT,4*(Qe+Ge))):t.drawElements(t.TRIANGLES,ke,t.UNSIGNED_INT,4*Qe)}t.useProgram(J.program),t.uniform4f(J.eye,...E.slice(0,4)),t.uniform1f(J.stature,E[4]),t.uniform2f(J.scale,...I),t.uniform1f(J.clockTime,L),r.hands&&t.uniform2f(J.wallClock,...r.hands),t.uniform1f(J.lift,S),t.uniform1f(J.since,O),B&&t.uniform3fv(J.heads,B),W&&t.uniform4fv(J.mail,W),le&&t.uniform4fv(J.fleet,le),t.colorMask(!1,!1,!1,!1),Ie.forEach(Ze),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),Ie.forEach((Qe,ke)=>{Qe.count&&(Ce(ke,r),Ze(Qe))}),t.depthFunc(t.LESS),t.depthMask(!0)}function Ve(r,h){t.enable(t.BLEND),r(),t.depthMask(!1),h(),t.depthMask(!0),t.disable(t.BLEND)}const Ae=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function xe(r,h,k){const{x:b,y:M,angle:L,time:A,w:S,h:O,lift:E,camera:I,zoom:B}=r,W=k&&Te.light,le=yi(Fe.at(A));Y(S,O,[b,M,L,E,I[4]].join(","),()=>ut(r),I,B,E,A,le,h),Fe(A,I,B,E,He,le,W),Ne(A,I,B,E),Ve(Ae,()=>{gt(A,I,B,E,O,W),Fe.film(A,I,B,E,He),tt(A,I,B,E)})}function lt(r){ut(r),Ee.draw(r.time,r.camera,r.zoom,r.frame,He,ze,r.lift),Ce(2,r),Ve(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,De,t.UNSIGNED_INT,4*Be),Ee.film(He)})}function he(r){ut(r),at.draw(r.room,r.time,r.camera,r.zoom,r.lift),ht.draw(r),r.planes&&Ve(()=>t.blendFunc(t.ONE,t.ONE),()=>Pe(r.time,r.camera,r.zoom,r.lift,r.h,r.planes))}function Gt(r){Ce(3,r);const h=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,de.length,t.UNSIGNED_SHORT,2*ae.length),t.disable(t.CULL_FACE)};t.depthMask(!1),h(),t.depthMask(!0),Rt(r.x,r.y,r.angle,r.zoom[0],Ce(-1,r).dial,!0),t.colorMask(!1,!1,!1,!1),h(),t.colorMask(!0,!0,!0,!0),Ve(Ae,()=>kt(r.camera,r.zoom,r.lift,ie))}function pt(r){_e.bind(),Ce(3,r,10),t.depthMask(!1),_e.vault(),t.depthMask(!0),Ke(-1);const{dial:h}=Ce(-1,r);Rt(r.x,r.y,r.angle,r.zoom[0],h,!1),_e.bind(),_e.draw(),Ve(Ae,()=>_e.signs(h)),t.uniform4f(h,0,0,0,0),Ke(-1),Ve(Ae,()=>kt(r.camera,r.zoom,r.lift,ie))}function nt(r,h){K.draw(r,h),h&&we.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const At={};function Ot(r,h,k){const b=At[r.room],M=b.sheen??0;b.draw(r,h,k),h&&we.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:M,floor:0,deep:k&&M>0,sea:!1})}function Xt(r,h,k,b){r===6?xe(h,k,b):r===7?lt(h):r>=0?he(h):h.above?pt(h):Gt(h)}function aa(r,h,{w:k,h:b,auto:M,deep:L,time:A}){const S=we.begin(k,b,!M||Te.effects);t.bindFramebuffer(t.FRAMEBUFFER,S),t.viewport(0,0,k,b),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),Xt(r,h,S,M),S&&we.end({scale:h.zoom,lift:h.lift,eye:h.camera,time:A,pools:r===7,polish:Vn[r+1],floor:r===5?.02:0,deep:L,sea:r===6&&L})}const me=(r,h,k,b,M,L,A,S,O=0,E=rt)=>{if(!v.clientWidth||!v.clientHeight)return;const I=b===10,B=I?-1:b,W=ot.value==="auto",[le,C]=ge(B,W,L||S,A),J=Object.assign(mt(r,h,k,B,M,O,le,C,E),{above:I}),{frame:Ze,lift:Qe,zoom:ke}=J,be=B<0?-1:0,Ge=!W||Te.deep;if(me.view={x:r,y:h,angle:k,sx:ke[0],sy:ke[1],time:M,lift:Qe,eye:E},B===9)return nt(J,we.begin(le,C,!W||Te.effects));if(At[B])return Ot(J,we.begin(le,C,!W||Te.effects),Ge);Ke(B),Ce(be,J),We(B,()=>Tt(B),Ze,B===7&&!Ge?0:M,J.since),aa(B,J,{w:le,h:C,auto:W,deep:Ge,time:M}),d(B,be,Ze)};function Rt(r,h,k,b,M,L){T(r,h,k,b,L),Ve(Ae,()=>H.forEach((A,S)=>{t.uniform4f(M,dt[S].x,dt[S].y,dt[S].z,dt[S].size),t.bindTexture(t.TEXTURE_2D,A),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return me.raise=({upperModel:r,lidCorners:h,plaques:k})=>{if(_e)return;const b=welded(ui(r)),[M,L]=[t.createBuffer(),t.createBuffer()],A=b.index.length-h;qt(t,...x(10,3));const S=k.map(E=>{const I=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return E.draw(I.getContext("2d"),1024),{...E,texture:X(I)}}),O=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};O(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(b.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,b.index,t.STATIC_DRAW),_e={bind:O,draw:()=>t.drawElements(t.TRIANGLES,A,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,h,t.UNSIGNED_INT,4*A),signs(E){for(const{x:I,y:B,z:W,size:le,texture:C}of S)t.uniform4f(E,I,B,W,le),t.bindTexture(t.TEXTURE_2D,C),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},Ke(qe>=0?qe:-1)},me.printed=ht,me.furnish=(r,h)=>At[r]??=h(t),me.hoist=ie,me.rest=()=>{we.release(),Y.release(),K.release(),v.width=v.height=1},me.choose=r=>{He=r},me.light=()=>Te.light,me.poses=()=>qe===7?Ee.poses:Fe.poses(),me.begin=r=>{Se=r},me.waves=K,me.tubes=at,me.feed=(r,h,k)=>{ze=Gn(r,h,k,ze)},me}function Kn(){const v=new Uint8Array(262144);let z=1741;const G=()=>(z=z*16807%2147483647)/2147483647,D=[4,8,16,32,64].map(x=>({cells:x,at:Float32Array.from({length:x*x},G)}));function _(x,m,U){const{cells:g,at:f}=D[x],d=(m*g%g+g)%g,u=(U*g%g+g)%g,$=d|0,Z=u|0;let y=d-$,R=u-Z;y*=y*(3-2*y),R*=R*(3-2*R);const s=Z*g,F=(Z+1)%g*g,ee=($+1)%g,te=f[s+$]+(f[s+ee]-f[s+$])*y,ye=f[F+$]+(f[F+ee]-f[F+$])*y;return te+(ye-te)*R}for(let x=0;x<256;x++)for(let m=0;m<256;m++){const U=4*(x*256+m),g=m/256,f=x/256,d=g*2*Math.PI,u=f*2*Math.PI,$=Math.sin(4*d+3*u+1.4*Math.sin(3*u-d)+.57*Math.sin(9*d+7*u));v[U]=128+80*$+25*Math.cos(11*u+4*d),v[U+1]=128+76*Math.cos(12*d-9*u+3*$)+44*Math.sin(9*u),v[U+2]=255*(.55*G()+.45*_(4,g,f));const Z=g+.17*(_(1,g,f)-.5)+.06*(_(3,g,f)-.5),y=f+.17*(_(1,g+.37,f+.61)-.5)+.06*(_(3,f,g)-.5),R=1-Math.abs(2*(.62*_(0,Z,y)+.38*_(2,Z,y))-1),s=1-Math.abs(2*_(2,y,Z)-1),F=Math.max(0,_(1,g+.13,f+.71)*1.7-.45);v[U+3]=255*Math.min(1,R**22*F+.4*s**30*F)}return v}export const throughGlass=(t,v,z,G)=>Ai(t.x,t.y,v,z,G,t.eye);function ta(t,v){const z=new Float32Array(t.length+v.length);return z.set(t),z.set(v,t.length),z}export function partOf(t,v){const z=Math.floor(t);return z===6||z===9||z===11&&(v===3||v===7)?2:v===8&&z===36||v===7&&(z>=22&&z<=24||z===29||z===30)?1:0}export function inParts(t,v){const z=[0,1,2].map(D=>{const _=new Float32Array(t.length);let x=0;for(let m=0;m<t.length;m+=12)partOf(t[m+3],v)===D&&(_.set(t.subarray(m,m+12),x),x+=12);return _.subarray(0,x)});let G=0;return{mesh:ta(ta(z[0],z[1]),z[2]),ends:z.map(D=>G+=D.length/4)}}export function welded(t,v){const z=t.length/4,G=new Uint32Array(t.buffer,t.byteOffset,t.length),D=v?new Uint32Array(v.buffer):new Uint32Array(z);let _=1024;for(;_<z*1.5;)_*=2;const x=new Int32Array(_).fill(-1),m=new Uint32Array(z),U=new Float32Array(t.length),g=new Uint32Array(U.buffer),f=new Uint32Array(z);let d=0;for(let u=0;u<t.length;u+=4){const $=G[u],Z=G[u+1],y=G[u+2],R=G[u+3],s=D[u/4];let F=Math.imul($,73856093)^Math.imul(Z,19349663)^Math.imul(y,83492791)^Math.imul(R,2654435761)^Math.imul(s,1597334677);F=Math.imul(F^F>>>15,2246822519);let ee=(F^F>>>13)&_-1;for(;;){const te=x[ee];if(te<0){x[ee]=d,U.set(t.subarray(u,u+4),4*d),f[d]=s,m[u/4]=d++;break}if(g[4*te]===$&&g[4*te+1]===Z&&g[4*te+2]===y&&g[4*te+3]===R&&f[te]===s){m[u/4]=te;break}ee=ee+1&_-1}}return{vertices:U.subarray(0,4*d),normals:new Int8Array(f.buffer,0,4*d),index:m}}export function roomChunks(t){const v=[];for(let z=0;z<t.length;z+=1536){const G=Math.min(t.length,z+1536);let D=1/0,_=-1/0,x=1/0,m=-1/0;for(let U=z;U<G;U+=4)D=Math.min(D,t[U]),_=Math.max(_,t[U]),x=Math.min(x,t[U+1]),m=Math.max(m,t[U+1]);v.push({start:z/4,end:G/4,x:(D+_)/2e3,y:(x+m)/2e3,radius:Math.hypot(_-D,m-x)/2e3+.35})}return v}export function visibleRanges(t,v,z,G,D,_){const x=Math.sin(G),m=Math.cos(G),U=Math.hypot(1,D);let g=0,f=0;for(const d of t){const u=d.x-v,$=d.y-z;u*x+$*m+d.radius*U<Math.abs(u*m-$*x)*D&&(g<d.start&&_(g,d.start-g),g=d.end),f=d.end}g<f&&_(g,f-g)}export function frameBudget(){let t=[],v,z,G,D=0,_=0,x=0,m=3840,U=0,g=0,f=null,d=null,u=null,$=!1,Z=0;const y=[];function R(T,X,H,q,se){t=[T,X,H,q,se],z=Math.min(Math.max(X,H)*q,3840,Math.max(X,H)*Math.sqrt(5e6/(X*H))),v=Math.min(Math.max(1920,x),z),G=Math.min(v,Math.max(X,H),1e3),U=g=_=D=Z=0,j.light=!1,f&&(f={...f,limit:v,light:!1}),d=u=null,$=!1,j.resetSamples()}const s=()=>({limit:v,deep:j.deep,effects:j.effects,light:j.light}),F=T=>{v=T.limit,j.deep=T.deep,j.effects=T.effects,j.light=T.light};function ee(T,X){const H=X<=.05;if(H&&j.deep)j.deep=!1;else if(H&&j.effects)j.effects=!1;else{j.effects=j.deep=!1,T===6&&(v<=480||!H)&&(j.light=!0);const q=Math.max(.5,Math.min(.74,Math.sqrt(.018/X)));v=Math.max(Math.min(v,H?G:352),Math.round(v*q)),x=0}}function te(T){return!u||T>=u.median*1.15?!1:(Z=T,f=d=u=null,!0)}function ye(T){return!f||g||u||j.effects||T>.05||v>G?!1:(++U>=8&&!$&&Re(T),!0)}function ae(T){return(!d||T<d.median*.88)&&(d={...s(),median:T}),T>=.1||v>d.limit*.742?!1:(F(d),Z=T,f=d=null,!0)}function de(T,X){if(!(te(X)||ye(X)))if(U=0,g)v=m=g,g=0;else if(u)m=Math.max(u.limit,f.limit*.8),F(u),f=d=u=null,$=!0;else{if(X<Z*1.3)return;X<=.05&&v>1920?(v=m=1920,x=0):ae(X)||(f??=s(),ee(T,X))}}function Re(T){U=0,u={...s(),median:T},F(f)}function Q(T){if(d=null,Z=0,++U<8)return;if(U=0,g){x=v,g=0;return}if(u){f=u=null;return}if(f&&!$)return Re(T);if(!j.deep&&v>=1920)return;const X=Math.min(v*1.25,z,m);X>v*1.02&&(g=v,v=Math.round(X))}const p=()=>y.length===12||y.length===4&&Math.min(...y)>.05||y.length===2&&Math.min(...y)>=.15,j={light:!1,effects:!0,deep:!0,resetSamples(){y.length=0},sample(T,X,H,q,se,oe,ue){if([T,X,H,q,se].some((pe,We)=>pe!==t[We])&&R(T,X,H,q,se),!se||!oe)return this.resetSamples(),3840;if(ue>0&&(y.push(ue),_+=ue,D=ue>=.15?D+1:0),D>=3&&(this.effects||this.deep)&&(f??=s(),this.effects=this.deep=!1),p()){y.sort((We,Y)=>We-Y);const pe=y[y.length>>1];pe<=.021?Q(pe):(pe<=.05||pe>=.15||_>=.6)&&de(T,pe),this.resetSamples()}return v}};return j}export function bufferSize(t,v,z){let G=Math.max(1,Math.round(t*z)),D=Math.max(1,Math.round(v*z));return G*D>8294400&&(G=Math.max(1,Math.floor(t*z)),D=Math.max(1,Math.floor(v*z))),[G,D]}const Vn=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],vo={11:async(...t)=>(await import("./starroom.js?v=367ed0b98e")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=0bd7f819b2")).mirrorroom(...t)};export async function createWalk(t,v,z,G,D,_){const x=document.createElement("canvas");x.setAttribute("role","img"),x.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),x.className="walk-view";const m=await renderer(x,v,D,_),U=new AbortController,g={signal:U.signal};let f,d,u,$,Z,y,R=!1,s=-1,F=0,ee=0,te=0,ye=0,ae=0,de=0,Re=0,Q=null,p=null,j=rt,T=null,X,H=0,q=null,se=null;const oe={};let ue=null;function pe(){const e=ue?.told;ue=null,e&&We()}function We(){ve=void 0,R&&s<0&&t.dataset.space==="-1"&&z(Da(),!0)}const Y=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),we=t.querySelector(".pause-reef"),Fe=t.querySelector(".feed"),Ee=t.querySelector(".begin"),tt=t.querySelector(".sail"),Ne=t.querySelector(".gaze"),gt=t.querySelector(".guest-book"),Pe=t.querySelector(".rest");let K=Y.matches;const ht=()=>s>=0&&!K;function at(){if(!R)return;we.textContent=K?"Play":"Pause",we.setAttribute("aria-label",we.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=oe[s]?.buttons;Fe.hidden=e?!e.feed:s!==8&&(s!==7&&s!==9||K),Ee.hidden=e?!e.play:s!==9&&(!Le[s]||K),tt.hidden=e?!e.sail:s!==3&&s!==5&&s!==8,R&&ht()&&$e()}function kt(e){K=e,at(),R&&e&&oe[s]?.halt?.()}we.onclick=()=>kt(!K),Y.addEventListener("change",()=>{kt(Y.matches),R&&Y.matches&&Vo()},g);const ie=new Map;function _e(e,a){!R||ie.get(e)?.down||(["up","down","a","d"].includes(a)&&pe(),ie.set(e,{action:a,down:!0,remaining:.1}),$e())}function ze(e){const a=ie.get(e);a&&(a.down=!1,a.remaining<=0&&ie.delete(e))}let Se=null,He=0;const Mt=e=>e===0?[...Le[0].said,[Wi(io(0,D))*Le[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:Le[e].said;function Ct(){!Le[s]||K||(Se={at:F,said:Mt(s)},He=0,m.begin(F),Et(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),$e())}function Et(){if(!Se)return;const e=Se.said[He];e&&F-Se.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],He++),F-Se.at>=Le[s].lasts&&(Se=null)}function qe(e){const a=oe[s]?.buttons[e];return a?.[1](),!!a}Ee.onclick=()=>qe("play")||(s===9?Rt():Ct()),tt.onclick=()=>qe("sail")||(s===8?M():s===5?h():r());const Be=si(t,m.poses),De=Zo(t);let Ie=-1;const Ue=t.querySelector(".species"),ot=[".collection","strong",".caption"].map(e=>t.querySelector(e));let Te,ve;function ge(...e){ot.forEach((a,o)=>{a.textContent=e[o]}),ve={x:f,y:d}}let it=-1,mt;const Ce=e=>{let a=0;for(;e>=$t[a];)e-=$t[a++];return a};function zt(e,a,o){const i=m.view,n=e*8,l=a[n]-i.x,c=a[n+1]-i.y,w=l*Math.sin(i.angle)+c*Math.cos(i.angle);if(w<.6)return null;const N=(l*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/w,P=(a[n+2]-i.eye)*i.sy/w+i.lift;return Math.abs(N)>1||Math.abs(P)>1||!throughGlass(i,a[n],a[n+1],a[n+2])?null:{z:w,x:o.left+(N+1)/2*o.width,y:o.top+(1-P)/2*o.height,r:Math.max(16,bi[Ce(e)]*a[n+3]*i.sx/w*o.width/2)}}function Ke(e){if(Ie=e,xe=void 0,m.choose(e),e<0)return;const[a,o,,i]=Ut[it=Ce(e)];ge("Species guide",a,o+" · "+i),K&&ne()}function Tt(e,a,o=a.width/2,i=a.height/2){const[,,n,l]=ft[e];let c;for(const[w,N,P]of n){const re=throughGlass(m.view,w,N,P)&&he([w,N,P],l,a),fe=re&&Math.hypot(re.x-o,re.y-i);re&&(!c||fe<c.gap)&&(c={...re,gap:fe,spot:[w,N,P]})}return c}function ut(e,{spot:a}){Ke(-1),it=Ut.length+e,xe={bones:e,at:()=>a},ge("Species guide",ft[e][0],ft[e][1]+" · "+ft[e][4]),K&&ne()}function Ve(e){const a=m.poses(),o=x.getBoundingClientRect();let i=-1,n=1/0;for(let l=0;l<a.length/8;l++){const c=zt(l,a,o);c&&c.z<n&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<c.r&&(n=c.z,i=l)}for(let l=0;l<ft.length;l++){const c=Tt(l,o,e.clientX-o.left,e.clientY-o.top);if(c&&c.gap<c.r&&c.z<n)return ut(l,c),!0}return i>=0&&Ke(i),i>=0}const Ae=document.createElement("i");Ae.className="pin",Ae.hidden=!0,t.append(Ae);let xe,lt=new Set;function he(e,a,o){const i=m.view,n=e[0]-i.x,l=e[1]-i.y,c=n*Math.sin(i.angle)+l*Math.cos(i.angle);if(c<.7||c>13)return null;const w=(n*Math.cos(i.angle)-l*Math.sin(i.angle))*i.sx/c,N=(e[2]-i.eye)*i.sy/c+i.lift;return Math.abs(w)>.96||Math.abs(N)>.92?null:{z:c,x:(w+1)/2*o.width,y:(1-N)/2*o.height,r:Math.max(18,a*i.sx/c*o.width/2)}}function Gt(e){const a=[];Mi.forEach(([i,n,l,c,...w],N)=>{const P=he([i,n,l],c,e);P&&a.push({...P,key:"r"+N,text:w,at:()=>[i,n,l]})});let o=0;return Dt.forEach(([i,n,l,c,w,N=0],P)=>{for(const re=o+l;o<re;o++){const fe=o*8,je=()=>{const xa=m.poses();return[xa[fe],xa[fe+1],xa[fe+2]+N]},Ha=he(je(),w,e);Ha&&a.push({...Ha,key:"v"+P,moving:o,text:[i,n,c],at:je})}}),a.sort((i,n)=>i.z-n.z)}function pt(e){xe=e,m.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];ge("Garden guide",a,o?o+" · "+i:i),e&&lt.add(e.key),K&&ne()}function nt(e,a,o,i){const n=m.view,l=1-2*a/o.height-n.lift;if(l>=0)return null;const c=(i-n.eye)*n.sy/l,w=(2*e/o.width-1)*c/n.sx;return{z:c,x:n.x+w*Math.cos(n.angle)+c*Math.sin(n.angle),y:n.y-w*Math.sin(n.angle)+c*Math.cos(n.angle)}}function At(e,a,o){const i=nt(e,a,o,gi.level);if(!i)return null;const{x:n,y:l,z:c}=i;return c<14&&Za(n,l)<.95&&Math.abs(n)>(Math.abs(l-14.4)<1.8?2.25:1.05)?{x:n,y:l}:null}let Ot=-9;function Xt({x:e,y:a}){K||F-Ot<1.2||(Ot=F,m.feed(e,a,F),pt({key:"v0",text:[Dt[0][0],Dt[0][1],Dt[0][3]],at:()=>null}))}Fe.onclick=()=>{if(qe("feed"))return;if(s===8)return k();if(s===9)return O();const e={x:f+3.3*Math.sin(u),y:d+3.3*Math.cos(u)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=Za(e.x,e.y)<.8&&Math.abs(e.x)>2.4;Xt(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(d<8.4||d>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function aa(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,n=Gt(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),l=n.find(w=>w.moving!==void 0||w.gap<w.r*.5),c=At(o,i,a);if(l)pt(l);else if(c&&!K)Xt(c);else if(n.length)pt(n[0]);else return!1;return!0}function me(e){const{name:a,said:o}=m.waves.turn(F,e,K);return ge("Wave room",a,o),K?ne():fa(),o}const Rt=()=>A([xt.x,xt.y,xt.top+.34],on,e=>m.waves.wake(e),{name:"Wave room",button:".begin",hours:{names:nn.map(({name:e})=>e),now:()=>m.waves.hour,turn:me}}),r=()=>A(Nt.screen,Nt.keys,e=>m.tubes.wake(3,e),{name:"Tide hall",button:".sail",lab:"waves"}),h=()=>A(Pt.screen,Pt.keys,e=>m.tubes.wake(5,e),{name:"The lattice",button:".sail",lab:"ants"});function k(){p?.between||b(()=>L(ro,.17,e=>m.tubes.wake(8,e),{name:"Sorting hall",button:".feed",shell:"mail",papers:M}))}function b(e){if(T)return e();const a=co(f,d);a?jt(a,e):ia(Tn,e)}function M(){if(p?.between)return;b(()=>t.dispatchEvent(new CustomEvent("papers",{detail:{show(a,o){m.printed.redraw(8,"review",fi(An[a],o)),R&&s===8&&!$&&ne()},away(){R&&s===8&&at()}}})))}function L(e,a,o,i){const n=s,l=he(e,a,x.getBoundingClientRect()),c=x.getBoundingClientRect();Je(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:l&&{x:c.left+l.x,y:c.top+l.y,r:2*l.r},wake(w){if(o(w),!(!R||s!==n)){if(Je(),w||(Q=T?.3:0),!K&&!Y.matches)return $e();Q!==null&&Xe(Q),Q=null,ne()}}}}))}function A(e,a,o,i){const n=()=>L(e,.17,o,i),l=T||p?.between?X:{x:f,y:d};let c=!0;for(let P=0;P<=20;P++)c&&=Oe(l.x+(a.x-l.x)*P/20,l.y+(a.y-l.y)*P/20);if(!c)return n();const w=Math.atan2(Math.sin(a.face-u),Math.cos(a.face-u)),N=()=>{Xe(.3),n()};be({x:a.x,y:a.y,face:u+w,arrived:N}),Y.matches&&N()}function S(e,a,o){const i=nt(e,a,o,Bt.level);return!i||i.x<Bt.x[0]||i.x>Bt.x[1]||i.y<Bt.y[0]||i.y>Bt.y[1]||!mn(f,d,i.x,i.y)?!1:(m.waves.touch(i.x,i.y,.05,.22),C("bell"+so(i.x,i.y)),K&&ne(),!0)}function O(){const[e,a]=cn(f,d,u);m.waves.touch(e,a,.05,.22);const o=so(e,a);C("bell"+o),ge("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function E(e,a,o){const i=m.view,n=(2*e/o.width-1)/i.sx,l=Math.cos(i.angle),c=Math.sin(i.angle);return[c+n*l,l-n*c,(1-2*a/o.height-i.lift)/i.sy]}const I=(e,a,o,i)=>[[e.z,.4],[.6,.3]].some(([n,l])=>B([e.x,e.y,n],l,a,o,i));function B(e,a,o,i,n){const l=he(e,a,n);return!!l&&Math.hypot(l.x-o,l.y-i)<l.r}function W(e,a,o){const i=m.view,[n,l,c]=E(e,a,o),w=he([xt.x,xt.y,xt.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&za(i.x,i.y,i.x+n*w.z,i.y+l*w.z)||fn(i.x,i.y,n,l,c,i.eye)}function le(e,a,o){return W(e,a,o)?(Rt(),!0):S(e,a,o)}const C=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let J,Ze;function Qe(){if(s!==9){J=Ze=void 0;return}const e=m.waves.time,a=un(e),o=pn(e);if(a-J===1&&C("lap"),o-Ze===1){const i=wn(o);m.waves.touch(...vn[i],.03,.13),C("drip"+i)}[J,Ze]=[a,o]}const ke=document.createElement("i");ke.className="footing",ke.hidden=!0;function be(e){if(!p?.aboard){if(pe(),T||p?.between)return Yt(()=>be(e));ee=te=ye=ae=0;for(const[a,o]of ie)o.down||ie.delete(a);if(Y.matches)return Oe(e.x,e.y)&&(f=e.x,d=e.y,u=e.face??u,e.face!==void 0&&(Q=null,Xe(0))),ne();e.face!==void 0&&(Q=0),p={...e,from:Math.hypot(e.x-f,e.y-d),stuck:0},$e()}}function Ge(e,a){p={...e,between:!0,from:Math.hypot(e.x-f,e.y-d),low:j,stuck:0,arrived:a},Y.matches?Ft():$e(),oa()}function Ft(){if(!p?.between)return;const{x:e,y:a,eye:o,face:i,arrived:n}=p;[f,d,j,u]=[e,a,o,i??u],p=null,oa(),n?.(),ne()}function jt(e,a){ee=te=ye=ae=0,p?.between||(X={x:f,y:d}),T=e,Q=e.aim;const o=Math.atan2(Math.sin(e.face-u),Math.cos(e.face-u));if(Ge({...e,face:u+o},a),s===8)return ge("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");ge(oe[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function Yt(e){if(!T){p&&(p.arrived=e);return}T=null,Ge({...X,eye:rt},e),ot.forEach((a,o)=>{a.textContent=Te[o]}),ve=void 0}const St={10:{by:(e,a,o)=>se.benchBy(e,a,o),on:(e,a)=>se.onBench(e,a),way:(...e)=>se.upperWay(...e),tops:[.46]},6:{by:Ri,on:Fi,tops:[.84,.42]},9:{by:sn,ahead:dn,on:(e,a)=>hn(e,a)&&za(f,d,e,a),way:ln,tops:[.45,0]},8:{by:co,on:En,way:Mn,tops:[.51]}};function Wt(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const Fa=()=>St[s]?.by(f,d)??St[s]?.ahead?.(f,d);function oa(){t.classList.toggle("seated",!!(T||p?.between));const e=!T&&(p?.between||!Fa())?"":T?"Stand up":"Sit down";(Pe.hidden?!e:Pe.textContent===e)||(e||Wt(Pe),Pe.hidden=!e,e&&(Pe.textContent=e))}Pe.onclick=()=>{if(T)return Yt();const e=!p?.between&&Fa();e?.eye?jt(e):e&&ia(e)};function It(e,a,o){if(T)return!1;const{by:i,on:n,tops:l}=St[s],c=l.map(N=>nt(e,a,o,H+N)).find(N=>N&&N.z<16&&n(N.x,N.y));if(!c)return!1;const w=i(f,d);return w&&Math.hypot(w.x-c.x,w.y-c.y)<1.2?(jt(w),!0):ia(c)}function ia(e,a){const{by:o,way:i}=St[s],n=[];for(let P=0;P<6.28;P+=.2)for(const re of[.7,.95,1.2]){const fe={x:e.x+re*Math.sin(P),y:e.y+re*Math.cos(P)};Oe(fe.x,fe.y)&&n.push({...fe,off:Math.hypot(fe.x-f,fe.y-d)})}if(!n.length)return!1;const l=n.reduce((P,re)=>re.off<P.off?re:P),c=()=>{const P=o(f,d,2);P&&Math.hypot(P.x-e.x,P.y-e.y)<2&&jt(P,a)},w=p?.between?X:{x:f,y:d},N=!Y.matches&&i?.(w.x,w.y,l.x,l.y)||[[l.x,l.y]];return wt(N,c),Y.matches&&c(),!0}function wt(e,a,o={}){if(Y.matches)return be({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=n=>{if(Y.matches)return wt(e,void 0,o),a?.();const[l,c]=e.shift();be({...e.length?{}:o,led:o.led,x:l,y:c,speed:n,passing:e.length>0,arrived:e.length?i:a})};i(0)}function Sa(e,a,o){if(s<0||s===10)return!1;const i=m.view,[n,l,c]=E(e,a,o);if(!Ln(s,i.x,i.y,n,l,c,i.eye))return!1;const w=Aa.at(s);return s!==9||za(i.x,i.y,i.x+n*(w-i.y)/l,w)&&!W(e,a,o)}function xo(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=m.view;if(Y.matches)return e();be({x:0,y:-5.8,face:a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),arrived:e})}function bo(e,a,o){const i=(c,w)=>{const N=he(c,w,o);return N&&Math.hypot(N.x-e,N.y-a)<N.r?N.z:1/0},n=dt.map(c=>({...c,far:i([c.x,c.y,c.z],c.size*.51)}));n.push({far:Math.min(...[.6,1.5,2.4].map(c=>i([V.x,V.y,c],.72))),lift:!0}),gt.hidden||n.push({...et,far:i([et.x,et.y,et.z],et.reach),arrived:()=>gt.click()});const l=n.reduce((c,w)=>w.far<c.far?w:c);return l.far<1/0?l:null}function yo({turn:e,stand:a,arrived:o,lift:i}){if(i)return ra();const n=m.view.angle,l=n+Math.atan2(Math.sin(e-n),Math.cos(e-n));be({x:a*Math.sin(e),y:a*Math.cos(e),face:l,arrived:o}),Y.matches&&o?.()}const Ia=1.5,na=t.querySelector(".enter-room"),La={},_a=(e,a)=>La[e]??=a().finally(()=>{delete La[e]});function qa(e){let a;const o=new Promise((i,n)=>{a=setTimeout(()=>n(Error("The rooms upstairs did not come in time")),3e4)});return Promise.race([go(e),o]).finally(()=>clearTimeout(a))}async function go(e){e>=10&&!se&&await _a("gallery",async()=>{const a=await import("./upper.js?v=cfdbcde7a7");U.signal.aborted||(m.raise(a),se=a)}),vo[e]&&!oe[e]&&await _a(e,async()=>{const a=await vo[e](m,{time:()=>F,still:()=>K,here:()=>R&&s===e,sing:C,paint:()=>{K?ne():$e()},lookUp(o){K?Xe(o):Q=o},horizon:uo,space:Mo,go:ko,rename(o,i){({play:Ee,feed:Fe,sail:tt,identify:Ue})[o].textContent=i},say(o,i,n){ge(oe[e].title,o,i),n&&(ot[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+n})),Be.shown()||Wt(t.querySelector(".compass")))}});U.signal.aborted||(oe[e]=a,St[e]=a.seats)})}function ko({x:e,y:a,face:o},i){T||p?.between||q||(ve&&(ve={x:e,y:a}),wt(i(f,d,e,a),void 0,{face:ct(o),led:!0}))}function Mo(){Lt(),Be.reset();const{left:e,top:a,width:o,height:i}=x.getBoundingClientRect(),n=Math.min(720,o-(o>i?184:32)),l=(o-n)/2;let c=12,w=i-12;for(const fe of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const je=fe.getBoundingClientRect();!je.width||je.right-e<l||je.left-e>l+n||(je.top+je.bottom<2*a+i?c=Math.max(c,je.bottom-a):w=Math.min(w,je.top-a))}const N=Math.max(8,Math.min(30,(w-c)*.1-8)),P=c+N,re=Math.max(120,w-N-P);return{y:P,w:n,h:re,width:o,height:i}}const ct=e=>u+Math.atan2(Math.sin(e-u),Math.cos(e-u));function Ua(e){Wt(na),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),va()}const $a=e=>queueMicrotask(()=>C(e));function ra(){if(q||p?.aboard)return;const e=s<0,a=ue={told:!se},o=e?V.stand:8.45,[i,n]=Ma(0,o),l=e?V.turn:V.turn+Math.PI;a.told?ge("The lift","On its way","It will be here in a moment."):e&&ve&&We(),qa(10).then(()=>{if(!R||q||ue!==a)return;if(pe(),Y.matches)return T?Yt(()=>vt(e)):vt(e);const c=()=>{X={x:i,y:n},Ge({x:V.x,y:V.y,eye:rt,face:ct(l),aboard:!0},()=>Na(e))};e?be({x:i,y:n,face:ct(l),arrived:c}):wt(se.upperWay(f,d,i,n),c,{face:ct(l)})}).catch(()=>{!R||ue!==a||(ue=null,ge("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function Na(e){q={up:e,t:0,rate:1,rung:!1},e&&Ua(10),Wt(na),na.hidden=!0,$a("lift"),ge("The lift",e?"Going up":"Going down",e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster."),$e()}function Eo(e){q.t+=e*q.rate;const{hoist:a,ground:o,inward:i,done:n}=Ea(q.up,q.t);if(m.hoist.splice(0,3,...a),H=o,!q.turned){const l=ct(V.turn+(i?Math.PI:0));u+=(l-u)*(1-Math.exp(-e*q.rate/.75))}!q.rung&&q.t>1.1+8.5&&(q.rung=!0,$a("arrive")),n&&zo()}function zo(){const{up:e}=q,[a,o]=Ma(0,e?8.2:V.stand-.3);vt(e,!0),[f,d]=[V.x,V.y],Ge({x:a,y:o,eye:rt,face:e?ct(V.turn+Ia):u,slow:.6},()=>{})}function vt(e,a){q=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),m.hoist.splice(0,3,...Ea(e,99).hoist),H=e?V.up:0,e!==(s===10)?Ua(e?10:-1):ot.forEach((o,i)=>{o.textContent=Te[i]}),ve=void 0,!a&&([f,d]=Ma(0,e?8.2:V.stand-.3),u=e?V.turn+Ia:V.turn+Math.PI,ne())}const To=(e,a,o)=>se.portals.find(({turn:i,r:n})=>[.7,1.5,2.2].map(c=>he([n*Math.sin(i),n*Math.cos(i),H+c],.85,o)).some(c=>c&&Math.hypot(c.x-e,c.y-a)<c.r));function Ao({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(Y.matches)return i();wt(se.upperWay(f,d,a*Math.sin(e),a*Math.cos(e)),i,{face:ct(e)})}const Ro=(e,a,o)=>[.6,1.5,2.3].some(i=>{const n=he([V.x,V.y,H+i],.72,o);return n&&Math.hypot(n.x-e,n.y-a)<n.r});function Fo(e,a,o){const i=To(e,a,o);if(i)Ao(i);else if(Ro(e,a,o))ra();else if(!It(e,a,o))return So(e,a,o);return!0}function So(e,a,o){const i=nt(e,a,o,H);if(!i||i.z>24)return!0;const n=Math.hypot(i.x,i.y),l=Math.max(7.6,Math.min(9.6,n));return n<6||n>11.5||!Oe(i.x*l/n,i.y*l/n)||wt(se.upperWay(f,d,i.x*l/n,i.y*l/n),void 0,{marked:!0}),!0}const Io=(e,a,o)=>oe[s].tap(e,a,[m.view.x,m.view.y,m.view.eye],E(e,a,o),i=>Lo(i,o));function Lo(e,a){const o=m.view,i=e[0]-o.x,n=e[1]-o.y,l=i*Math.sin(o.angle)+n*Math.cos(o.angle);if(l<.2)return null;const c=(i*Math.cos(o.angle)-n*Math.sin(o.angle))*o.sx/l,w=(e[2]-o.eye)*o.sy/l+o.lift;return Math.abs(c)>1||Math.abs(w)>1?null:{x:(c+1)/2*a.width,y:(1-w)/2*a.height}}function _o(e,a,o){const i=nt(e,a,o,0);if(!(!i||i.z>16))for(let n=1;n>.1;n-=.03){const l={x:f+(i.x-f)*n,y:d+(i.y-d)*n,marked:!0};if(Oe(l.x,l.y))return be(l)}}const qo={3:(e,a,o,i)=>{const n=I(Nt,a,o,i);return n&&r(),n},5:(e,a,o,i)=>{const n=I(Pt,a,o,i);return n&&h(),n},6:(e,a,o,i)=>Ve(e)||It(a,o,i),7:e=>aa(e),8:(e,a,o,i)=>{if(B(ro,.2,a,o,i))return k(),!0;const n=nt(a,o,i,.8),l=n&&n.z<16&&zn(n.x,n.y);return l&&M(),l||It(a,o,i)},9:(e,a,o,i)=>le(a,o,i)||It(a,o,i),10:(e,a,o,i)=>Fo(a,o,i)};function Uo(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if(q){q.rate=4;return}if(Sa(o,i,a))return xo();if(oe[s]?Io(o,i,a)||It(o,i,a):qo[s]?.(e,o,i,a))return;if(Le[s]&&!K){const{at:l,reach:c}=Le[s],w=he(l,c,a);if(w&&Math.hypot(w.x-o,w.y-i)<w.r)return Ct()}const n=s<0&&bo(o,i,a);n?yo(n):_o(o,i,a)}function $o(){const e=Gt(x.getBoundingClientRect());e.length&&e.every(a=>lt.has(a.key))&&(lt=new Set(xe?[xe.key]:[])),pt(e.find(a=>!lt.has(a.key))??e[0])}Ue.onclick=()=>{if(qe("identify"))return;if(s===7)return $o();const e=m.poses(),a=x.getBoundingClientRect();for(let o=1;o<=Ut.length+ft.length;o++){const i=(it+o)%(Ut.length+ft.length),n=i-Ut.length,l=n>=0&&Tt(n,a);if(l)return ut(n,l);if(n>=0)continue;const c=$t.slice(0,i).reduce((P,re)=>P+re,0);let w=-1,N=1/0;for(let P=c;P<c+$t[i];P++){const re=zt(P,e,a),fe=re&&Math.hypot(re.x-a.left-a.width/2,re.y-a.top-a.height/2);re&&fe<N&&(N=fe,w=P)}if(w>=0)return Ke(w)}Ke(-1),it=-1,ge("Species guide","No animals in view","Turn toward the glass, then press Identify again."),K&&ne()};function No(){if(!ve||p?.led||Math.hypot(f-ve.x,d-ve.y)<3)return;const e=m.poses(),a=x.getBoundingClientRect(),o=()=>{for(let i=0;i<Dt[0][2]*8;i+=8)if(he([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(s===6?xe?Tt(xe.bones,a):Ie>=0&&zt(Ie,e,a):xe&&(xe.key==="v0"?o():he(xe.at(),.3,a)))){if(s<0)return We();ot.forEach((i,n)=>{i.textContent=Te[n]}),ve=xe=void 0,Ie=-1,m.choose(-1)}}function Lt(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",R&&e.target.tagName!=="SELECT"&&Object.hasOwn(ma,e.code)),clearTimeout(mt),R&&Ta(s)&&(mt=setTimeout(function a(){y||[...ie.values()].some(o=>o.down)?mt=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,Lt,{passive:!0,...g});let Pa=0,Ba,sa,la,ca;function fa(){clearTimeout(Ba);const e=performance.now(),a=120-(e-Pa);if(a>0){Ba=setTimeout(()=>{R&&fa()},a);return}Pa=e;let o=0;if(s===6){const n=m.poses();for(const l of[0,2])for(let c=Va[l]*8;c<(Va[l]+$t[l])*8;c+=8)o=Math.max(o,1-(Math.hypot(n[c]-f,n[c+1]-d,n[c+2]-j)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[f,d,u,s,o,s===7?Oi(f,d):"stone",m.waves.hour]}));const i=(n,l,c)=>(n-l>0&&n-l<3&&t.dispatchEvent(new CustomEvent("cue",{detail:c})),n);s===7?(sa=i(Math.floor(F/Xi),sa,"spout"),la=i(mo(F),la,"frog"+Bn(mo(F)))):sa=la=void 0,s===1?ca=qn(F).map(([n,l],c)=>i(l,ca?.[c],n)):ca=void 0}function Po(){const e=xe?.at(),a=e&&he(e,.3,x.getBoundingClientRect());Ae.hidden=!a,a&&(Ae.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=p?.marked&&he([p.x,p.y,H],.3,x.getBoundingClientRect());ke.hidden=!o,o&&(ke.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function Da(){let e=-1;const a=Math.hypot(et.x-f,et.y-d);return!gt.hidden&&a<1.5&&((et.x-f)*Math.sin(u)+(et.y-d)*Math.cos(u))/a>.85&&(e="book"),dt.forEach(({x:o,y:i,r:n,stand:l},c)=>{const w=Math.hypot(o-f,i-d);w<n-l+.7&&((o-f)*Math.sin(u)+(i-d)*Math.cos(u))/w>.92&&(e=c)}),da(V.x,V.y,2.5,.9)&&(e="lift"),e}let Ca;const Bo=setInterval(()=>{R&&!$&&!document.hidden&&ba(s)&&Ca!==ya()&&ne()},1e3);U.signal.addEventListener("abort",()=>clearInterval(Bo),{once:!0});function ne(e=0,a=wa){if(R){cancelAnimationFrame(Vt),Ca=ba(s)&&ya();try{m(f,d,u,s,F,ie.size||y||Ga(),e,ht(),de,H+j)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}if(Be.draw(s,f,d,u,Ta(s)?Math.floor(F*8):0),No(),Po(),De(ve?it:-1,Ie<0?0:m.poses()[Ie*8+5]),Qe(),fa(),oa(),!(q||p?.between&&s===10||t.dataset.space!==String(s))){if(s===10)return z(Do());s<0&&z(Da())}}}function da(e,a,o,i){const n=Math.hypot(e-f,a-d);return n<o&&((e-f)*Math.sin(u)+(a-d)*Math.cos(u))/n>i}function Do(){if(da(V.x,V.y,4.6,.9))return"lift";const e=se.portals.find(({turn:a,r:o})=>da(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function Oe(e,a){return s===7?pi(e,a):s===6?Ti(e,a):s===8?kn(e,a):s===9?rn(e,a):s===10?se.upperPath(e,a):oe[s]?oe[s].path(e,a):s<0?Rn(e,a):wi(s,e,a)}let Ht=0;function Co(e){const a=t.querySelector(".quality");Ht=a.value==="uhd"&&e>1e3?Ht+1:0,!(Ht<2)&&(Ht=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function Go(e){const a=new Map;for(const[o,i]of ie){const n=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(n,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&ie.delete(o)}return a}function Oo(e,a){if(Y.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=n=>Math.abs(n)<.004?0:n;return ee=i(ee+(a.forward/e-ee)*o),te=i(te+(a.right/e-te)*o),ye=i(ye+(a.turn/e-ye)*o),Re=i(Re+(a.nod/e-Re)*o),!y&&ae&&(u+=ae*e,ae*=Math.exp(-e/.2),Math.abs(ae)<.015&&(ae=0)),{forward:ee*e,right:te*e,turn:ye*e,nod:Re*e}}function Xo(e,{turn:a,nod:o}){u+=a*1.85,Xe(de+o*1.3),Q!==null&&(Xe(Y.matches?Q:de+(Q-de)*(1-Math.exp(-e/.24))),Math.abs(Q-de)<.004&&(Xe(Q),Q=null))}function jo(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),n=2.7/i*Math.min(1,e/(Math.hypot(a,o)||1)),l=n*(a*Math.sin(u)+o*Math.cos(u)),c=n*(a*Math.cos(u)-o*Math.sin(u));for(let w=0;w<i;w++)Oe(f+l,d)&&(f+=l),Oe(f,d+c)&&(d+=c)}function Yo(e){p?.between&&e.turn&&(p.face=void 0);const a=!p||p.between&&Math.hypot(p.x-f,p.y-d)<.02;T&&a&&(e.forward||e.right)&&Yt()}function Wo(e){const a=(i,n)=>(e.get(i)||0)-(e.get(n)||0);e.size&&!p?.between&&(p=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(Q=null),Yo(o),(p?.between||T||q)&&(o.forward=o.right=0),q&&(e.size||y)&&(q.turned=!!(o.turn||y)),o}function ha(e){if($=0,!R||ua||!t.open||document.hidden)return;if(!ie.size&&!y&&e-Z<12){$=requestAnimationFrame(ha);return}const a=Math.max(0,Math.min(.15,(e-Z)/1e3));Co(e-Z),Z=e;const o=Go(a),i=Oo(a,Wo(o));Xo(a,i),p&&Ko(a),q&&Eo(a),jo(a,i);const n=ht();n&&(F+=a),Et(),ne(a),R&&(o.size||n||Ga())&&($=requestAnimationFrame(ha))}const Ga=()=>!!(p||q||ee||te||ye||ae||Re||Q!==null);function Xe(e){de=Math.max(-.95,Math.min(.95,e));const a=Math.abs(de)>.25;a!==(Ne.dataset.away==="true")&&(Ne.dataset.away=a,Ne.textContent=a?"Look ahead":"Look up")}Ne.onclick=()=>{Q=Ne.dataset.away==="true"?0:-.8,$e()};function Ho(e,a){if(a<=1e-6)return 0;const o=[f,d],i=Math.max(1,Math.ceil(e/.1)),n=(p.x-f)/a*e/i,l=(p.y-d)/a*e/i;for(let c=0;c<i;c++){const w=f+n,N=d+l;(p.between||Oe(w,d))&&(f=w),(p.between||Oe(f,N))&&(d=N)}return Math.hypot(f-o[0],d-o[1])}function Ko(e){const a=Math.hypot(p.x-f,p.y-d);p.face!==void 0&&(u+=(p.face-u)*(1-Math.exp(-e/(p.slow??.28)))),p.between&&(j=p.eye+(p.low-p.eye)*(p.from?Math.min(1,a/p.from):0)),p.speed=Math.min((p.speed??0)+e*(p.between?3:7),p.between?1.3:2.7,p.passing?2.7:.25+a*2.6);const o=Math.min(a,p.speed*e);p.stuck=Ho(o,a)<o*.3?p.stuck+e:0,!(p.face!==void 0&&Math.abs(p.face-u)>=.004)&&(a<(p.passing?.3:.02)||!p.between&&p.stuck>.25)&&Oa()}function Oa(){if(p.between)return Ft();const{arrived:e,speed:a}=p;p=null,e?.(a)}function Vo(){p&&!p.between&&(Oe(p.x,p.y)&&([f,d]=[p.x,p.y]),u=p.face??u),p&&Oa(),q&&vt(q.up),ne()}function $e(){$||(Z=performance.now(),$=requestAnimationFrame(ha))}function Je(){q&&vt(q.up),p?.aboard&&Object.assign(p,X),p?.between&&(p.arrived=void 0,Ft()),ie.clear(),_t(),y=p=Q=null,ee=te=ye=ae=Re=0,cancelAnimationFrame($),$=0,Lt()}const ma={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function Xa(e){if(Object.hasOwn(ma,e.code)){if(e.type==="keyup")return ze(e.code);e.target.tagName==="SELECT"||!R||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),_e(e.code,ma[e.code]))}}t.addEventListener("keydown",Xa,g),t.addEventListener("keyup",Xa,g),window.addEventListener("blur",Je,g);let ua=!1;function pa(){at(),R&&!$&&ne()}document.addEventListener("visibilitychange",()=>{Je(),document.hidden||pa()},g),window.addEventListener("focus",pa,g);const Kt=[...t.querySelectorAll("[data-walk]")];function _t(){const e=new Set([...ie.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of Kt)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of Kt)e.onpointerdown=a=>{a.button!==0||!R||(e.setPointerCapture(a.pointerId),_e(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(ie.get(a.pointerId).touch=!0,_t()))},e.onpointermove=a=>{const o=ie.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),n=Kt.includes(i)?i.dataset.walk:null;n!==o.action&&((n==="up"||n==="down")&&pe(),o.action=n,o.remaining=0,_t())},e.onpointerup=a=>{ze(a.pointerId),_t()},e.onpointercancel=e.onlostpointercapture=a=>{ie.get(a.pointerId)?.down&&ie.delete(a.pointerId),_t()},e.onclick=a=>{a.detail||!R||(_e(e,e.dataset.walk),ze(e))};const ja=e=>e.pointerType==="touch"?10:6;x.onpointerdown=e=>{y||e.button!==0||(x.setPointerCapture(e.pointerId),ae=0,Q=null,y={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},x.onpointerup=e=>{const a=Math.abs(e.clientX-y?.from[0]);if(y?.id===e.pointerId){if(!y.turned&&!y.tilted&&a<ja(e))return Uo(e);de&&Math.abs(de)<.1&&(Q=0),!Y.matches&&y.turned&&e.timeStamp-y.stamp<60&&(ae=Math.max(-2.6,Math.min(2.6,y.rate)))}},x.onpointermove=e=>{if(!y&&e.pointerType==="mouse"){const i=x.getBoundingClientRect();x.style.cursor=Sa(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(y?.id!==e.pointerId)return;Math.abs(e.clientX-y.from[0])>=ja(e)&&(y.turned=!0),!y.tilted&&Math.abs(e.clientY-y.from[1])>=24&&(y.tilted=!0,y.y=e.clientY),y.tilted&&(Xe(de-(e.clientY-y.y)*2/x.clientHeight),y.y=e.clientY);const a=(y.x-e.clientX)*3/x.clientWidth,o=Math.max(1,e.timeStamp-y.stamp)/1e3;u+=a,y.turned&&p&&(p.face=void 0),y.rate+=(a/o-y.rate)*Math.min(1,o/.05),y.stamp=e.timeStamp,y.x=e.clientX,$e()},x.onlostpointercapture=e=>{y?.id===e.pointerId&&(y=null,$e())},x.addEventListener("webglcontextlost",()=>wa("lost"),g),t.querySelector(".quality").addEventListener("change",()=>ne(),g),x.addEventListener("reprinted",()=>{R&&!$&&ne()},g);let Vt;const Ya=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,Vt=requestAnimationFrame(()=>wa(o))};ne(0,a),R&&e&&oe[s]?.reshaped()&&ne(0,a)});Ya.observe(x);function Wa(){R=!1,cancelAnimationFrame(Vt),Je(),U.abort(),Ya.disconnect(),Be.remove(),De.remove(),Ae.remove(),ke.remove(),x.remove();for(const e of[we,Fe,Ee,tt,Ne,Pe,Ue,...Kt])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;m.close()}function wa(e){G(e),Wa()}x.hidden=!0,t.prepend(x,ke);function va(){we.hidden=s<0;const e=oe[s]?.buttons;Ue.hidden=e?!e.identify:s!==6&&s!==7,Ue.textContent=e?.identify?.[0]??"Identify",e?Ue.removeAttribute("aria-label"):Ue.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),xe=ve=void 0,Te=ot.map(a=>a.textContent),lt.clear(),it=Ie=-1,m.choose(-1),m.begin(null),Se=null,Le[s]&&(Ee.textContent=Le[s].label),s===9&&(Ee.textContent="Use the computer"),e?.play&&(Ee.textContent=e.play[0]),Fe.textContent=e?.feed?.[0]??(s===8?"Use the computer":s===9?"Touch the water":"Feed the koi"),tt.textContent=e?.sail?.[0]??(s===8?"Review desk":"Use the computer"),x.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),at()}return{dispose:Wa,prepare:qa,takeLift:ra,diagram:()=>oe[s]?.diagram?.(),backUpstairs(){const{turn:e,stand:a}=se.portals.find(o=>o.room===s);Je(),T=null,j=rt,[f,d,u]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],m.hoist.splice(0,3,...Ea(!0,99).hoist),H=V.up,Xe(0),Be.reset(),s=10,va(),ne(),R&&!Y.matches&&x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),Lt()},hold(e){ua!==e&&(ua=e,e?(pe(),Je()):pa())},enter(e,a,o){q=ue=null,Je(),T=null,j=rt,Be.reset(),s=o,H=0,m.hoist.splice(0,3,0,1,0),va();const{turn:i,stand:n}=dt[e];u=i,f=a?n*Math.sin(u):0,d=a?n*Math.cos(u):0;const l=oe[s]?.stop??(s===6?zi:-4.4);s>=0&&(f=u=0,d=Y.matches?l:-5.8),Xe(0),Ne.hidden=!1,R=!0,at(),x.hidden=!1,oe[s]?.enter(K),s===10&&([f,d,u]=[V.x,V.y,V.turn]),s===10&&Y.matches?vt(!0):s===10&&Na(!0),ne(),R&&!Y.matches&&(x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&s!==10&&be({x:0,y:l})),Lt()},exit(){De(-1,0),we.hidden=Ue.hidden=Fe.hidden=Ee.hidden=tt.hidden=Ne.hidden=Ae.hidden=ke.hidden=!0,clearTimeout(mt),t.classList.remove("observing","by-foot"),R=!1,q=ue=null,cancelAnimationFrame(Vt),Je(),T=null,j=rt,Pe.hidden=!0,t.classList.remove("seated"),x.hidden=!0,m.rest()}}}
