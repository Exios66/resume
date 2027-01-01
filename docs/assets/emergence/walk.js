import{portraitCard as ci}from"./field-guide.js?v=2f44c2ed67";import{returnable as fi,begin as Pt,compile as ao,sunlight as di,waterLight as hi,swell as mi,movement as ui,frames as ta,shadowPass as pi,reefPass as wi,finishPass as vi,netUnit as xi}from"./render-passes.js?v=7a6e15e7db";import{compass as yi}from"./compass.js?v=4b78a33952";import{printPass as bi}from"./prints.js?v=91ac208e18";import{mailPrints as gi,lying as ki}from"./mailpieces.js?v=95757f1e7a";import{panelPrints as Mi}from"./panels.js?v=7cca63e888";import{hasClock as za,clockHands as Ta}from"./clock.js?v=7834006b44";import{interior as Ei,hallAdditions as zi,meshed as Ti,gardenPath as Ai,roomPath as Ri}from"./rooms.js?v=c93e4c9635";import{shoal as Fi,reefSources as Si,species as Bt,counts as Ct,reach as Ii,casters as Li,firsts as oo}from"./reef.js?v=1d7319fd3e";import{pond as qi,pondField as io,overWater as _i,residents as Ui}from"./garden.js?v=333b90ebd8";import{bathysphere as no,dome as $i,lamps as aa,signs as He,signSize as ro,screenHigh as so,curtainHigh as lo,arrival as Ni,aquariumPath as Pi,clearSight as Bi,seatBy as Ci,onSeat as Di,standing as Ke}from"./aquarium.js?v=0eebe71f5e";import{hung as mt}from"./bones.js?v=da2c8a875d";import{jellySources as Gi}from"./jellies.js?v=5877d23299";import{skins as Oi,skinSize as co}from"./skins.js?v=53ffe94bb7";import{glassPass as Xi,glassSources as ji}from"./glass.js?v=d5a220fcfb";import{chandelierPass as Wi,chandelierSources as Yi,chandelierLight as Hi}from"./chandelier.js?v=1d46550205";import{creased as Ki,surfaces as Vi}from"./surfaces.js?v=76a735b4b6";import{sea as Zi,caustics as Qi,net as Aa}from"./water.js?v=4099e10017";import{motesPass as Ji,motesSources as en}from"./motes.js?v=7030620078";import{paving as tn,spoutBeat as an}from"./places.js?v=2b56a22585";import{acts as qe,begun as fo,glowing as on,lasts as oa,heads as nn,runsOf as ho,parting as rn}from"./exhibits.js?v=654d97a9dd";import{crowns as sn}from"./flora.js?v=ea2b18a64e";import{wavePass as ln}from"./waveroom.js?v=548f43c883";import{helm as Dt}from"./helm.js?v=8dc41fafef";import{anthill as Gt}from"./anthill.js?v=d8d141c764";import{monitor as mo,onMonitor as uo}from"./mailscreen.js?v=9c698c8daa";import{tubePass as cn,tubeSources as fn,tubeLight as Ra}from"./tube.js?v=28069eab90";import{lift as _,liftPass as dn,liftSources as hn,hoisted as mn,cabLight as un,galleryLight as pn,liftWell as wn,byLift as lt,fromLift as vn,journey as Fa,descent as po,parting as xn}from"./lift.js?v=9817594794";import{pool as Ot,desk as yt,keyboard as yn,hours as bn,wavePath as gn,waveSeat as kn,waveWay as Mn,waterAhead as En,ontoDesk as zn,seatAhead as Tn,onWaveSeat as An,overlooks as Rn,sees as Sa,lapsBy as Fn,dripsBy as Sn,dripAt as In,drips as Ln,bellAt as wo}from"./poolroom.js?v=3c6c03a27e";import{carried as qn,pigeonholes as _n,letters as Un,posted as $n,post as vo,mailroomPath as Nn,mailroomWay as Pn,chairBy as xo,onChair as Bn,onDesk as Cn,seat as Dn,gate as yo,wall as bt}from"./mailroom.js?v=8dc70f62e0";import{cases as Gn}from"./cases.js?v=cf6214ea02";import{bays as ut,isGallery as Ia,hallPath as On}from"./bays.js?v=51c6ba0714";import{lectern as ot,lecternLamp as Xn}from"./lectern.js?v=a0c78a6a78";import{vault as jn}from"./ceiling.js?v=a13c97d990";import{door as La,pivots as Wn,throughDoor as Yn}from"./landmarks.js?v=8dc741919d";import{fleet as Hn,heard as Kn,tags as gt,masts as ia,mastHigh as Vn,runways as ce,taxiway as Ee,gates as bo,terminal as ct,level as qa,movers as Zn}from"./airport.js?v=41571452c5";import{lightsPass as Qn,lightsSources as Jn}from"./lights.js?v=2d2591903d";import{croaks as go,caller as er}from"./fauna.js?v=3ee9893613";import{gardenLife as tr,gardenSources as ar,visitors as Xt,feeding as or,feedingLasts as ir,pondLight as nr,poolLight as rr}from"./pond.js?v=2a93e42405";const ko=.07,sr=`#version 300 es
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
${ui}
#if hall==8
${qn}
#endif
#if hall<0
${mn}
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
    if (phase==${gt[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${gt[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${gt[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,lr=`#version 300 es
#define PLAIN (part<=0)
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${aa.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*Zn}];
#endif
${di}
${hi}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${mi}
${fo}
${on}
${nr}
#if hall==7 && PLAIN
${sn}
#endif
#if part==3
${jn}
#endif
#if hall==8
${_n}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${bt.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${yo.map(t=>t.toFixed(2)).join(",")})-p;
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
${Zi}
${Hi}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${aa.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${aa.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
${Vi}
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
${rr}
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
  ${wn}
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
  bool craft=abs(phase-${gt[0]})<.002 || abs(phase-${gt[1]})<.002 || abs(phase-${gt[2]})<.002, tarmac=world.z<${(qa+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(Ee.x-Ee.half-.25).toFixed(2)})*step(q.y,${ct.y.toFixed(2)}), way=(1.-smoothstep(${Ee.half.toFixed(2)}+.25,${Ee.half.toFixed(2)}+.25+aw,abs(ax-(${Ee.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(ce.east.half+.3).toFixed(2)},${(ce.east.half+.3).toFixed(2)}+aw,abs(ax-(${ce.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${Ee.x.toFixed(2)},ax);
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
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${Ee.x.toFixed(2)}))))*step(${Ee.from.toFixed(2)},q.y)*step(q.y,${Ee.to.toFixed(2)});
    ${bo.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${Ee.x.toFixed(2)}));`).join(" ")}
    ${bo.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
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
    const float front=hall==6 ? ${La.at(6).toFixed(2)} : ${La.at(0).toFixed(2)};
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
    int k=int(phase*${vo.length}.);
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
    vec3 to=vec3(${Wn[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${oa(2)});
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
    if (material==8 && abs(world.x)<.5 && abs(world.y-${yo[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${vo.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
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
      float on=acting(hall==0 ? ${oa(0)} : ${oa(4)}), at=drawing();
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
      if (since>=0.) head=1.6*acting(${oa(5)})*wake(phase,since/${(qe[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((lo[0]+lo[1])/2-.02).toFixed(3)});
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
      const vec3 middle[${He.length}]=vec3[${He.length}](${He.map(([t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 right[${He.length}]=vec3[${He.length}](${He.map(([,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 upward[${He.length}]=vec3[${He.length}](${He.map(([,,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${He.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${ro[0].toFixed(4)},-dot(from,upward[which])/${ro[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${no[0].toFixed(3)},${no[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${$i.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${aa.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((so[0]+so[1])/2).toFixed(2)})))+.10*noise(q*9.);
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
    vec3 to=vec3(${Xn.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${un}
    ${pn}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${ia.length}]=vec2[${ia.length}](${ia.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${ia.length};i++) {
      vec3 to=vec3(masts[i],${Vn.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(ct.y-ct.deep).toFixed(2)}-world.y))*step(abs(world.x),${ct.half.toFixed(1)})*step(world.y,${ct.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${ce.east.x.toFixed(2)}))-(${ce.east.half.toFixed(2)})), b=(fract((world.y-(${ce.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(ce.east.to+1).toFixed(1)} : ${(ce.west.to+1).toFixed(1)})*step(${(ce.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${Ee.x.toFixed(2)}))-(${Ee.half.toFixed(2)})); b=(fract((world.y-(${(Ee.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(Ee.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${qa.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${qa.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(ct.y-ct.deep-.1).toFixed(2)} && world.y<${ct.y.toFixed(1)} && !side1;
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
  ${Ra(Dt.tube)}
#elif hall==5
  ${Ra(Gt.tube)}
#elif hall==8
  ${Ra(mo.tube)}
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
}`,Mo=`#version 300 es
precision lowp float;
void main() {}`,Eo=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${fo}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,E,O){const D=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!D)throw Error("WebGL 2 unavailable");const $=fi(D),x=["murals.webp?v=817b200b74","moonless.webp?v=c09d29d0f5","signs.webp?v=865bf177d2"],u=x.map(()=>new Image),N=()=>{for(const g of u)g.removeAttribute("src")};try{O.throwIfAborted(),O.addEventListener("abort",N,{once:!0}),x.forEach((f,d)=>{u[d].src=new URL(f,import.meta.url)});const g=await cr(D,t,v,E,O,u);return O.throwIfAborted(),g.close=$,g}catch(g){throw N(),$(),g}finally{O.removeEventListener("abort",N)}}async function cr(t,v,E,O,D,$){const x=(r,m)=>[sr,lr].map(k=>k.replace(`
`,`
#define hall (`+r+`)
#define part (`+m+`)
`));for(const r of[x(-1,-1),x(-1,3),Si,Gi,ar,ji,Yi,en,Jn,fn,hn])Pt(t,...r);const u=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:D}).then(r=>{if(!r.ok)throw Error("Missing room geometry");return r.arrayBuffer()}).catch(r=>{throw Object.assign(Error("The rooms did not download",{cause:r}),{again:!0})}),N=4+8*new DataView(u).getUint32(0,!0);if(N>=u.byteLength||(u.byteLength-N)%6)throw Error("Invalid mesh");const g=new Map,f={program:null};function d(r,m,k){let y=g.get(r+"/"+m);if(!y){const[M,q]=x(r,m),F=ao(t,M,q);y={program:F};for(const I of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist"])y[I]=t.getUniformLocation(F,I);t.useProgram(F);for(const[I,X]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(F,I),X);if(t.uniform4f(t.getUniformLocation(F,"sunFrame"),...k),m===0){const I=X=>{const z={program:ao(t,M,X)};for(const L of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])z[L]=t.getUniformLocation(z.program,L);return z};y.outline=I(Mo),(r===0||r===4)&&(y.drawing=I(Eo(r))),t.useProgram(F)}g.set(r+"/"+m,y)}return f.program=y.program,t.useProgram(y.program),y}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const h=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,h);const P=new Int16Array(u,4,(N-4)/2),Q=zi(),b=welded(Q),A=new Int16Array(P.length+b.vertices.length);A.set(P),A.set(b.vertices,P.length),t.bufferData(t.ARRAY_BUFFER,A,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const s=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s);const S=new Uint16Array(u,N),te=new Uint16Array(S.length+b.index.length),ae=r=>[0,1,2].every(m=>P[4*S[r+m]+2]>8600)&&ge(r)>.5,ge=r=>{const[m,k,y]=[0,1,2].map(I=>[...P.subarray(4*S[r+I],4*S[r+I]+3)]),[M,q]=[k,y].map(I=>I.map((X,z)=>X-m[z])),F=[M[1]*q[2]-M[2]*q[1],M[2]*q[0]-M[0]*q[2],M[0]*q[1]-M[1]*q[0]];return Math.abs(F[2])/(Math.hypot(...F)||1)},[oe,de,Re]=[[],[],[]],J=r=>[0,1,2].some(m=>P[4*S[r+m]+2]>8560);for(let r=0;r<S.length;r+=3)(ae(r)?de:J(r)?Re:oe).push(...S.subarray(r,r+3));const p=oe.length;oe.push(...Re),S.set(oe),S.set(de,oe.length),te.set(S),te.set(b.index.map(r=>r+P.length/4),S.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,te,t.STATIC_DRAW);const W=[];for(let r=0,m;r<oe.length;r=m){let k=1/0,y=-1/0,M=1/0,q=-1/0;m=Math.min(r+384,r<p?p:oe.length);for(let F=r;F<m;F++){const I=4*te[F],X=A[I]*.001,z=A[I+1]*.001;k=Math.min(k,X),y=Math.max(y,X),M=Math.min(M,z),q=Math.max(q,z)}W.push({start:r,end:m,x:(k+y)/2,y:(M+q)/2,r:Math.hypot(y-k,q-M)/2})}function T(r,m,k,y,M){const q=Math.sin(k),F=Math.cos(k),I=Math.hypot(1,y),X=M?oe.length:p;let z=0;t.enable(t.CULL_FACE);for(const L of W){if(L.start>=X)break;const C=L.x-r,V=L.y-m;C*q+V*F+L.r*I>=Math.abs(C*F-V*q)*y||(L.start>z&&t.drawElements(t.TRIANGLES,L.start-z,t.UNSIGNED_SHORT,2*z),z=L.end)}z<X&&t.drawElements(t.TRIANGLES,X-z,t.UNSIGNED_SHORT,2*z),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,b.index.length,t.UNSIGNED_SHORT,2*S.length)}function j(r){const m=t.createTexture();return t.bindTexture(t.TEXTURE_2D,m),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,r),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),m}const Y=E.map(j);await new Promise((r,m)=>{const k=()=>m(D.reason);if(D.aborted)return k();D.addEventListener("abort",k,{once:!0}),Promise.all($.map(y=>y.decode())).then(r,m).finally(()=>D.removeEventListener("abort",k))});const R=document.createElement("canvas"),{width:se,height:K}=$[0],fe=R.getContext("2d");R.width=se,R.height=2*K;for(const[r,m]of[[$[0],0],[$[0],K],[$[1],K]])fe.drawImage(r,0,m);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,R),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,$[2]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const ue=fr();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,ue),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,co,co,0,t.RGBA,t.UNSIGNED_BYTE,Oi()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+xi),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,Aa.size,Aa.size,Aa.frames,0,t.RED,t.UNSIGNED_BYTE,Qi()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const Pe=pi(t,f),H=wi(t,f),ye=vi(t,f),Fe=Fi(t,f),ze=tr(t,f),it=Xi(t,f),Be=Wi(t,f),kt=Ji(t,f),Ce=Qn(t,f),Z=ln(t),ft=bi(t,f,{8:gi,...Mi},()=>v.dispatchEvent(new Event("reprinted"))),nt=cn(t,f,{3:Dt.tube,5:Gt.tube,8:mo.tube}),Mt=dn(t,f),ne=[0,1,0,0];let _e=null,Te,Se=null,Ve=-1;const Et=t.createBuffer(),jt=t.createBuffer(),zt=t.createBuffer();let Ue=-1,De=0,Ge=0,Ie,$e;const Ze=document.querySelector(".rotunda .quality"),ke=frameBudget(),he=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function pe(r,m,k,y){const M=v.clientWidth,q=v.clientHeight,F=Math.min(2,devicePixelRatio),I=ke.sample(r,M,q,F,m,k,y),X=m?F:3840/Math.max(M,q),z=Math.min(X,I/Math.max(M,q),Math.sqrt(8294400/(M*q)),he/Math.max(M,q)),[L,C]=bufferSize(M,q,z);return(L!==v.width||C!==v.height)&&(v.width=L,v.height=C,ke.resetSamples()),[L,C]}function rt(r,m,k){return r<0?[Math.min(m*1.65,k*1.22),ta.gallery]:[Math.min(m*(r===6?1.64:1.24),k*1.16),r===6?ta.tank:r===7?ta.garden:ta.gallery]}function pt(r,m,k,y,M,q,F,I,X){const[z,L]=rt(y,F,I),C=Math.max(-.9,Math.min(1.05,ko+(y===7?.27*_i(r,m):0)+q)),V=Se!==null&&M-Se<qe[y]?.lasts?M-Se:-1,le=y===0||y===4;y!==Ue&&le&&($e=ho(y,O));const G=y===8&&Un(M,V);return{x:r,y:m,angle:k,room:y,time:M,w:F,h:I,frame:L,lift:C,since:V,mail:G,hands:za(y)&&Ta(),camera:[r,m,Math.sin(k),Math.cos(k),X],zoom:[z/F,z/I],lead:V>=0&&le&&nn(y,$e,V),filled:G&&$n(M,V),planes:y===1&&Hn(M),fish:y===7&&ze.at(M,Te,L)}}function Oe(r,m,k=m.room){const{time:y,frame:M,lift:q,since:F,camera:I,zoom:X,lead:z,mail:L,filled:C,planes:V,fish:le}=m,G=d(k,r,M);if(t.uniform2f(G.scale,...X),t.uniform1f(G.lift,q),t.uniform4f(G.eye,...I.slice(0,4)),t.uniform1f(G.stature,I[4]),t.uniform4f(G.dial,0,0,0,0),t.uniform1f(G.clockTime,y),m.hands&&t.uniform2f(G.wallClock,...m.hands),t.uniform1f(G.since,F),G.hoist&&t.uniform3f(G.hoist,...ne.slice(0,3)),z&&t.uniform3fv(G.heads,z),L&&(t.uniform4fv(G.mail,L),t.uniform4fv(G.posted,C)),V&&t.uniform4fv(G.fleet,V),le){const ee=Te&&y-Te.at<ir;t.uniform4fv(G.koi,le),t.uniform4f(G.fed,...ee?[Te.x,Te.y,y-Te.at,1]:[0,0,0,0])}return G}function Tt(r){const m=[];let k=Ei(r,O,m);Ge=k.length/4-k.solid,m.length&&(k=na(k,Fe.plant(m)),t.bindBuffer(t.ARRAY_BUFFER,Et));const y=inParts(k.subarray(0,k.length-4*Ge),r),M=Ge?na(y.mesh,k.subarray(-4*Ge)):y.mesh,{vertices:q,normals:F,index:I}=welded(M,Ki(M));t.bindBuffer(t.ARRAY_BUFFER,zt),t.bufferData(t.ARRAY_BUFFER,F,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,Et),t.bufferData(t.ARRAY_BUFFER,q,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,I,t.STATIC_DRAW),De=k.length/4-Ge,Ie=y.ends.map((X,z)=>{const L=z?y.ends[z-1]:0;return{start:L,count:X-L,chunks:Ia(r)?roomChunks(y.mesh.subarray(4*L,4*X)):null}}),g.has(r+"/0")||(Pt(t,x(r,0)[0],Mo),(r===0||r===4)&&Pt(t,x(r,0)[0],Eo(r)),Ie.forEach((X,z)=>{(X.count||!z)&&Pt(t,...x(r,z))})),Ue=r}function Qe(r){r>=0?(t.bindBuffer(t.ARRAY_BUFFER,Et),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,jt),r!==Ue&&Tt(r),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,zt),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,h),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const At=r=>{r>=0?t.drawElements(t.TRIANGLES,De,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,S.length+Q.solid,t.UNSIGNED_SHORT,0)};function wt(r){const{x:m,y:k,angle:y,room:M,time:q,frame:F,lift:I,since:X,camera:z,zoom:L,lead:C,mail:V,planes:le}=r,G=d(M,0,F),ee=C?G.drawing:G.outline;function et({start:tt,count:Me,chunks:xe}){xe?visibleRanges(xe,m,k,y,L[0],(Le,St)=>t.drawElements(t.TRIANGLES,St,t.UNSIGNED_INT,4*(tt+Le))):t.drawElements(t.TRIANGLES,Me,t.UNSIGNED_INT,4*tt)}t.useProgram(ee.program),t.uniform4f(ee.eye,...z.slice(0,4)),t.uniform1f(ee.stature,z[4]),t.uniform2f(ee.scale,...L),t.uniform1f(ee.clockTime,q),r.hands&&t.uniform2f(ee.wallClock,...r.hands),t.uniform1f(ee.lift,I),t.uniform1f(ee.since,X),C&&t.uniform3fv(ee.heads,C),V&&t.uniform4fv(ee.mail,V),le&&t.uniform4fv(ee.fleet,le),t.colorMask(!1,!1,!1,!1),Ie.forEach(et),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),Ie.forEach((tt,Me)=>{tt.count&&(Oe(Me,r),et(tt))}),t.depthFunc(t.LESS),t.depthMask(!0)}function Je(r,m){t.enable(t.BLEND),r(),t.depthMask(!1),m(),t.depthMask(!0),t.disable(t.BLEND)}const Ae=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function be(r,m,k){const{x:y,y:M,angle:q,time:F,w:I,h:X,lift:z,camera:L,zoom:C}=r,V=k&&ke.light,le=Li(Fe.at(F));H(I,X,[y,M,q,z,L[4]].join(","),()=>wt(r),L,C,z,F,le,m),Fe(F,L,C,z,Ve,le,V),Be(F,L,C,z),Je(Ae,()=>{kt(F,L,C,z,X,V),Fe.film(F,L,C,z,Ve),it(F,L,C,z)})}function dt(r){wt(r),ze.draw(r.time,r.camera,r.zoom,r.frame,Ve,Te,r.lift),Oe(2,r),Je(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,Ge,t.UNSIGNED_INT,4*De),ze.film(Ve)})}function we(r){wt(r),nt.draw(r.room,r.time,r.camera,r.zoom,r.lift),ft.draw(r),r.planes&&Je(()=>t.blendFunc(t.ONE,t.ONE),()=>Ce(r.time,r.camera,r.zoom,r.lift,r.h,r.planes))}function Wt(r){Oe(3,r);const m=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,de.length,t.UNSIGNED_SHORT,2*oe.length),t.disable(t.CULL_FACE)};t.depthMask(!1),m(),t.depthMask(!0),Ft(r.x,r.y,r.angle,r.zoom[0],Oe(-1,r).dial,!0),t.colorMask(!1,!1,!1,!1),m(),t.colorMask(!0,!0,!0,!0),Je(Ae,()=>Mt(r.camera,r.zoom,r.lift,ne))}function vt(r){_e.bind(),Oe(3,r,10),t.depthMask(!1),_e.vault(),t.depthMask(!0),Qe(-1);const{dial:m}=Oe(-1,r);Ft(r.x,r.y,r.angle,r.zoom[0],m,!1),_e.bind(),_e.draw(),Je(Ae,()=>_e.signs(m)),t.uniform4f(m,0,0,0,0),Qe(-1),Je(Ae,()=>Mt(r.camera,r.zoom,r.lift,ne))}function st(r,m){Z.draw(r,m),m&&ye.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const Rt={};function Yt(r,m,k){const y=Rt[r.room],M=y.sheen??0;y.draw(r,m,k),m&&ye.end({scale:r.zoom,lift:r.lift,eye:r.camera,time:r.time,pools:!1,polish:M,floor:0,deep:k&&M>0,sea:!1})}function Ht(r,m,k,y){r===6?be(m,k,y):r===7?dt(m):r>=0?we(m):m.above?vt(m):Wt(m)}function ra(r,m,{w:k,h:y,auto:M,deep:q,time:F}){const I=ye.begin(k,y,!M||ke.effects);t.bindFramebuffer(t.FRAMEBUFFER,I),t.viewport(0,0,k,y),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),Ht(r,m,I,M),I&&ye.end({scale:m.zoom,lift:m.lift,eye:m.camera,time:F,pools:r===7,polish:dr[r+1]*(r<0?Math.max(0,Math.min(1,m.camera[4]-.6)):1),floor:r===5?.02:0,deep:q,sea:r===6&&q})}const ve=(r,m,k,y,M,q,F,I,X=0,z=Ke)=>{if(!v.clientWidth||!v.clientHeight)return;const L=y===10,C=L?-1:y,V=Ze.value==="auto",[le,G]=pe(C,V,q||I,F),ee=Object.assign(pt(r,m,k,C,M,X,le,G,z),{above:L}),{frame:et,lift:tt,zoom:Me}=ee,xe=C<0?-1:0,Le=!V||ke.deep;if(ve.view={x:r,y:m,angle:k,sx:Me[0],sy:Me[1],time:M,lift:tt,eye:z},C===9)return st(ee,ye.begin(le,G,!V||ke.effects));if(Rt[C])return Yt(ee,ye.begin(le,G,!V||ke.effects),Le);Qe(C),Oe(xe,ee),Pe(C,()=>At(C),et,C===7&&!Le?0:M,ee.since),ra(C,ee,{w:le,h:G,auto:V,deep:Le,time:M}),d(C,xe,et)};function Ft(r,m,k,y,M,q){T(r,m,k,y,q),Je(Ae,()=>Y.forEach((F,I)=>{t.uniform4f(M,ut[I].x,ut[I].y,ut[I].z,ut[I].size),t.bindTexture(t.TEXTURE_2D,F),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return ve.raise=({upperModel:r,lidCorners:m,plaques:k})=>{if(_e)return;const y=welded(Ti(r)),[M,q]=[t.createBuffer(),t.createBuffer()],F=y.index.length-m;Pt(t,...x(10,3));const I=k.map(z=>{const L=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return z.draw(L.getContext("2d"),1024),{...z,texture:j(L)}}),X=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,q),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};X(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(y.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,y.index,t.STATIC_DRAW),_e={bind:X,draw:()=>t.drawElements(t.TRIANGLES,F,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,m,t.UNSIGNED_INT,4*F),signs(z){for(const{x:L,y:C,z:V,size:le,texture:G}of I)t.uniform4f(z,L,C,V,le),t.bindTexture(t.TEXTURE_2D,G),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},Qe(Ue>=0?Ue:-1)},ve.printed=ft,ve.furnish=(r,m)=>Rt[r]??=m(t),ve.hoist=ne,ve.rest=()=>{ye.release(),H.release(),Z.release(),v.width=v.height=1},ve.choose=r=>{Ve=r},ve.light=()=>ke.light,ve.poses=()=>Ue===7?ze.poses:Fe.poses(),ve.begin=r=>{Se=r},ve.waves=Z,ve.tubes=nt,ve.feed=(r,m,k)=>{Te=or(r,m,k,Te)},ve}function fr(){const v=new Uint8Array(262144);let E=1741;const O=()=>(E=E*16807%2147483647)/2147483647,D=[4,8,16,32,64].map(x=>({cells:x,at:Float32Array.from({length:x*x},O)}));function $(x,u,N){const{cells:g,at:f}=D[x],d=(u*g%g+g)%g,h=(N*g%g+g)%g,P=d|0,Q=h|0;let b=d-P,A=h-Q;b*=b*(3-2*b),A*=A*(3-2*A);const s=Q*g,S=(Q+1)%g*g,te=(P+1)%g,ae=f[s+P]+(f[s+te]-f[s+P])*b,ge=f[S+P]+(f[S+te]-f[S+P])*b;return ae+(ge-ae)*A}for(let x=0;x<256;x++)for(let u=0;u<256;u++){const N=4*(x*256+u),g=u/256,f=x/256,d=g*2*Math.PI,h=f*2*Math.PI,P=Math.sin(4*d+3*h+1.4*Math.sin(3*h-d)+.57*Math.sin(9*d+7*h));v[N]=128+80*P+25*Math.cos(11*h+4*d),v[N+1]=128+76*Math.cos(12*d-9*h+3*P)+44*Math.sin(9*h),v[N+2]=255*(.55*O()+.45*$(4,g,f));const Q=g+.17*($(1,g,f)-.5)+.06*($(3,g,f)-.5),b=f+.17*($(1,g+.37,f+.61)-.5)+.06*($(3,f,g)-.5),A=1-Math.abs(2*(.62*$(0,Q,b)+.38*$(2,Q,b))-1),s=1-Math.abs(2*$(2,b,Q)-1),S=Math.max(0,$(1,g+.13,f+.71)*1.7-.45);v[N+3]=255*Math.min(1,A**22*S+.4*s**30*S)}return v}export const throughGlass=(t,v,E,O)=>Bi(t.x,t.y,v,E,O,t.eye);function na(t,v){const E=new Float32Array(t.length+v.length);return E.set(t),E.set(v,t.length),E}export function partOf(t,v){const E=Math.floor(t);return E===6||E===9||E===11&&(v===3||v===7)?2:v===8&&E===36||v===7&&(E>=22&&E<=24||E===29||E===30)?1:0}export function inParts(t,v){const E=[0,1,2].map(D=>{const $=new Float32Array(t.length);let x=0;for(let u=0;u<t.length;u+=12)partOf(t[u+3],v)===D&&($.set(t.subarray(u,u+12),x),x+=12);return $.subarray(0,x)});let O=0;return{mesh:na(na(E[0],E[1]),E[2]),ends:E.map(D=>O+=D.length/4)}}export function welded(t,v){const E=t.length/4,O=new Uint32Array(t.buffer,t.byteOffset,t.length),D=v?new Uint32Array(v.buffer):new Uint32Array(E);let $=1024;for(;$<E*1.5;)$*=2;const x=new Int32Array($).fill(-1),u=new Uint32Array(E),N=new Float32Array(t.length),g=new Uint32Array(N.buffer),f=new Uint32Array(E);let d=0;for(let h=0;h<t.length;h+=4){const P=O[h],Q=O[h+1],b=O[h+2],A=O[h+3],s=D[h/4];let S=Math.imul(P,73856093)^Math.imul(Q,19349663)^Math.imul(b,83492791)^Math.imul(A,2654435761)^Math.imul(s,1597334677);S=Math.imul(S^S>>>15,2246822519);let te=(S^S>>>13)&$-1;for(;;){const ae=x[te];if(ae<0){x[te]=d,N.set(t.subarray(h,h+4),4*d),f[d]=s,u[h/4]=d++;break}if(g[4*ae]===P&&g[4*ae+1]===Q&&g[4*ae+2]===b&&g[4*ae+3]===A&&f[ae]===s){u[h/4]=ae;break}te=te+1&$-1}}return{vertices:N.subarray(0,4*d),normals:new Int8Array(f.buffer,0,4*d),index:u}}export function roomChunks(t){const v=[];for(let E=0;E<t.length;E+=1536){const O=Math.min(t.length,E+1536);let D=1/0,$=-1/0,x=1/0,u=-1/0;for(let N=E;N<O;N+=4)D=Math.min(D,t[N]),$=Math.max($,t[N]),x=Math.min(x,t[N+1]),u=Math.max(u,t[N+1]);v.push({start:E/4,end:O/4,x:(D+$)/2e3,y:(x+u)/2e3,radius:Math.hypot($-D,u-x)/2e3+.35})}return v}export function visibleRanges(t,v,E,O,D,$){const x=Math.sin(O),u=Math.cos(O),N=Math.hypot(1,D);let g=0,f=0;for(const d of t){const h=d.x-v,P=d.y-E;h*x+P*u+d.radius*N<Math.abs(h*u-P*x)*D&&(g<d.start&&$(g,d.start-g),g=d.end),f=d.end}g<f&&$(g,f-g)}export function frameBudget(){let t=[],v,E,O,D=0,$=0,x=0,u=3840,N=0,g=0,f=null,d=null,h=null,P=!1,Q=0;const b=[];function A(T,j,Y,R,se){t=[T,j,Y,R,se],E=Math.min(Math.max(j,Y)*R,3840,Math.max(j,Y)*Math.sqrt(5e6/(j*Y))),v=Math.min(Math.max(1920,x),E),O=Math.min(v,Math.max(j,Y),1e3),N=g=$=D=Q=0,W.light=!1,f&&(f={...f,limit:v,light:!1}),d=h=null,P=!1,W.resetSamples()}const s=()=>({limit:v,deep:W.deep,effects:W.effects,light:W.light}),S=T=>{v=T.limit,W.deep=T.deep,W.effects=T.effects,W.light=T.light};function te(T,j){const Y=j<=.05;if(Y&&W.deep)W.deep=!1;else if(Y&&W.effects)W.effects=!1;else{W.effects=W.deep=!1,T===6&&(v<=480||!Y)&&(W.light=!0);const R=Math.max(.5,Math.min(.74,Math.sqrt(.018/j)));v=Math.max(Math.min(v,Y?O:352),Math.round(v*R)),x=0}}function ae(T){return!h||T>=h.median*1.15?!1:(Q=T,f=d=h=null,!0)}function ge(T){return!f||g||h||W.effects||T>.05||v>O?!1:(++N>=8&&!P&&Re(T),!0)}function oe(T){return(!d||T<d.median*.88)&&(d={...s(),median:T}),T>=.1||v>d.limit*.742?!1:(S(d),Q=T,f=d=null,!0)}function de(T,j){if(!(ae(j)||ge(j)))if(N=0,g)v=u=g,g=0;else if(h)u=Math.max(h.limit,f.limit*.8),S(h),f=d=h=null,P=!0;else{if(j<Q*1.3)return;j<=.05&&v>1920?(v=u=1920,x=0):oe(j)||(f??=s(),te(T,j))}}function Re(T){N=0,h={...s(),median:T},S(f)}function J(T){if(d=null,Q=0,++N<8)return;if(N=0,g){x=v,g=0;return}if(h){f=h=null;return}if(f&&!P)return Re(T);if(!W.deep&&v>=1920)return;const j=Math.min(v*1.25,E,u);j>v*1.02&&(g=v,v=Math.round(j))}const p=()=>b.length===12||b.length===4&&Math.min(...b)>.05||b.length===2&&Math.min(...b)>=.15,W={light:!1,effects:!0,deep:!0,resetSamples(){b.length=0},sample(T,j,Y,R,se,K,fe){if([T,j,Y,R,se].some((ue,Pe)=>ue!==t[Pe])&&A(T,j,Y,R,se),!se||!K)return this.resetSamples(),3840;if(fe>0&&(b.push(fe),$+=fe,D=fe>=.15?D+1:0),D>=3&&(this.effects||this.deep)&&(f??=s(),this.effects=this.deep=!1),p()){b.sort((Pe,H)=>Pe-H);const ue=b[b.length>>1];ue<=.021?J(ue):(ue<=.05||ue>=.15||$>=.6)&&de(T,ue),this.resetSamples()}return v}};return W}export function bufferSize(t,v,E){let O=Math.max(1,Math.round(t*E)),D=Math.max(1,Math.round(v*E));return O*D>8294400&&(O=Math.max(1,Math.floor(t*E)),D=Math.max(1,Math.floor(v*E))),[O,D]}const dr=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],zo={11:async(...t)=>(await import("./starroom.js?v=55fea3d1e4")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=54f95c4c43")).mirrorroom(...t),13:async(...t)=>(await import("./lowerroom.js?v=9581bac29c")).lowerroom(...t)};export async function createWalk(t,v,E,O,D,$){const x=document.createElement("canvas");x.setAttribute("role","img"),x.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),x.className="walk-view";const u=await renderer(x,v,D,$),N=new AbortController,g={signal:N.signal};let f,d,h,P,Q,b,A=!1,s=-1,S=0,te=0,ae=0,ge=0,oe=0,de=0,Re=0,J=null,p=null,W=Ke,T=null,j,Y=0,R=null,se=null;const K={};let fe=null;function ue(){const e=fe?.told;fe=null,e&&Pe()}function Pe(){he=void 0,A&&s<0&&t.dataset.space==="-1"&&E(Wa(),!0)}const H=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),ye=t.querySelector(".pause-reef"),Fe=t.querySelector(".feed"),ze=t.querySelector(".begin"),it=t.querySelector(".sail"),Be=t.querySelector(".gaze"),kt=t.querySelector(".guest-book"),Ce=t.querySelector(".rest");let Z=H.matches;const ft=()=>s>=0&&!Z;function nt(){if(!A)return;ye.textContent=Z?"Play":"Pause",ye.setAttribute("aria-label",ye.textContent+" "+(s===6?"aquarium":s===7?"garden":"room"));const e=K[s]?.buttons;Fe.hidden=e?!e.feed:s!==8&&(s!==7&&s!==9||Z),ze.hidden=e?!e.play:s!==9&&(!qe[s]||Z),it.hidden=e?!e.sail:s!==3&&s!==5&&s!==8,A&&ft()&&Ne()}function Mt(e){Z=e,nt(),A&&e&&K[s]?.halt?.()}ye.onclick=()=>Mt(!Z),H.addEventListener("change",()=>{Mt(H.matches),A&&H.matches&&li()},g);const ne=new Map;function _e(e,a){!A||ne.get(e)?.down||(["up","down","a","d"].includes(a)&&ue(),ne.set(e,{action:a,down:!0,remaining:.1}),Ne())}function Te(e){const a=ne.get(e);a&&(a.down=!1,a.remaining<=0&&ne.delete(e))}let Se=null,Ve=0;const Et=e=>e===0?[...qe[0].said,[rn(ho(0,D))*qe[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:qe[e].said;function jt(){!qe[s]||Z||(Se={at:S,said:Et(s)},Ve=0,u.begin(S),zt(),t.dispatchEvent(new CustomEvent("exhibit",{detail:s})),Ne())}function zt(){if(!Se)return;const e=Se.said[Ve];e&&S-Se.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],Ve++),S-Se.at>=qe[s].lasts&&(Se=null)}function Ue(e){const a=K[s]?.buttons[e];return a?.[1](),!!a}ze.onclick=()=>Ue("play")||(s===9?Ft():jt()),it.onclick=()=>Ue("sail")||(s===8?M():s===5?m():r());const De=yi(t,u.poses),Ge=ci(t);let Ie=-1;const $e=t.querySelector(".species"),Ze=[".collection","strong",".caption"].map(e=>t.querySelector(e));let ke,he;function pe(...e){Ze.forEach((a,o)=>{a.textContent=e[o]}),he={x:f,y:d}}let rt=-1,pt;const Oe=e=>{let a=0;for(;e>=Ct[a];)e-=Ct[a++];return a};function Tt(e,a,o){const i=u.view,n=e*8,l=a[n]-i.x,c=a[n+1]-i.y,w=l*Math.sin(i.angle)+c*Math.cos(i.angle);if(w<.6)return null;const U=(l*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/w,B=(a[n+2]-i.eye)*i.sy/w+i.lift;return Math.abs(U)>1||Math.abs(B)>1||!throughGlass(i,a[n],a[n+1],a[n+2])?null:{z:w,x:o.left+(U+1)/2*o.width,y:o.top+(1-B)/2*o.height,r:Math.max(16,Ii[Oe(e)]*a[n+3]*i.sx/w*o.width/2)}}function Qe(e){if(Ie=e,be=void 0,u.choose(e),e<0)return;const[a,o,,i]=Bt[rt=Oe(e)];pe("Species guide",a,o+" · "+i),Z&&ie()}function At(e,a,o=a.width/2,i=a.height/2){const[,,n,l]=mt[e];let c;for(const[w,U,B]of n){const re=throughGlass(u.view,w,U,B)&&we([w,U,B],l,a),me=re&&Math.hypot(re.x-o,re.y-i);re&&(!c||me<c.gap)&&(c={...re,gap:me,spot:[w,U,B]})}return c}function wt(e,{spot:a}){Qe(-1),rt=Bt.length+e,be={bones:e,at:()=>a},pe("Species guide",mt[e][0],mt[e][1]+" · "+mt[e][4]),Z&&ie()}function Je(e){const a=u.poses(),o=x.getBoundingClientRect();let i=-1,n=1/0;for(let l=0;l<a.length/8;l++){const c=Tt(l,a,o);c&&c.z<n&&Math.hypot(c.x-e.clientX,c.y-e.clientY)<c.r&&(n=c.z,i=l)}for(let l=0;l<mt.length;l++){const c=At(l,o,e.clientX-o.left,e.clientY-o.top);if(c&&c.gap<c.r&&c.z<n)return wt(l,c),!0}return i>=0&&Qe(i),i>=0}const Ae=document.createElement("i");Ae.className="pin",Ae.hidden=!0,t.append(Ae);let be,dt=new Set;function we(e,a,o){const i=u.view,n=e[0]-i.x,l=e[1]-i.y,c=n*Math.sin(i.angle)+l*Math.cos(i.angle);if(c<.7||c>13)return null;const w=(n*Math.cos(i.angle)-l*Math.sin(i.angle))*i.sx/c,U=(e[2]-i.eye)*i.sy/c+i.lift;return Math.abs(w)>.96||Math.abs(U)>.92?null:{z:c,x:(w+1)/2*o.width,y:(1-U)/2*o.height,r:Math.max(18,a*i.sx/c*o.width/2)}}function Wt(e){const a=[];Ui.forEach(([i,n,l,c,...w],U)=>{const B=we([i,n,l],c,e);B&&a.push({...B,key:"r"+U,text:w,at:()=>[i,n,l]})});let o=0;return Xt.forEach(([i,n,l,c,w,U=0],B)=>{for(const re=o+l;o<re;o++){const me=o*8,Ye=()=>{const Ea=u.poses();return[Ea[me],Ea[me+1],Ea[me+2]+U]},to=we(Ye(),w,e);to&&a.push({...to,key:"v"+B,moving:o,text:[i,n,c],at:Ye})}}),a.sort((i,n)=>i.z-n.z)}function vt(e){be=e,u.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];pe("Garden guide",a,o?o+" · "+i:i),e&&dt.add(e.key),Z&&ie()}function st(e,a,o,i){const n=u.view,l=1-2*a/o.height-n.lift;if(l>=0)return null;const c=(i-n.eye)*n.sy/l,w=(2*e/o.width-1)*c/n.sx;return{z:c,x:n.x+w*Math.cos(n.angle)+c*Math.sin(n.angle),y:n.y-w*Math.sin(n.angle)+c*Math.cos(n.angle)}}function Rt(e,a,o){const i=st(e,a,o,qi.level);if(!i)return null;const{x:n,y:l,z:c}=i;return c<14&&io(n,l)<.95&&Math.abs(n)>(Math.abs(l-14.4)<1.8?2.25:1.05)?{x:n,y:l}:null}let Yt=-9;function Ht({x:e,y:a}){Z||S-Yt<1.2||(Yt=S,u.feed(e,a,S),vt({key:"v0",text:[Xt[0][0],Xt[0][1],Xt[0][3]],at:()=>null}))}Fe.onclick=()=>{if(Ue("feed"))return;if(s===8)return k();if(s===9)return X();const e={x:f+3.3*Math.sin(h),y:d+3.3*Math.cos(h)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=io(e.x,e.y)<.8&&Math.abs(e.x)>2.4;Ht(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(d<8.4||d>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function ra(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,n=Wt(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),l=n.find(w=>w.moving!==void 0||w.gap<w.r*.5),c=Rt(o,i,a);if(l)vt(l);else if(c&&!Z)Ht(c);else if(n.length)vt(n[0]);else return!1;return!0}function ve(e){const{name:a,said:o}=u.waves.turn(S,e,Z);return pe("Wave room",a,o),Z?ie():wa(),o}const Ft=()=>F([yt.x,yt.y,yt.top+.34],yn,e=>u.waves.wake(e),{name:"Wave room",button:".begin",hours:{names:bn.map(({name:e})=>e),now:()=>u.waves.hour,turn:ve}}),r=()=>F(Dt.screen,Dt.keys,e=>u.tubes.wake(3,e),{name:"Tide hall",button:".sail",lab:"waves"}),m=()=>F(Gt.screen,Gt.keys,e=>u.tubes.wake(5,e),{name:"The lattice",button:".sail",lab:"ants"});function k(){p?.between||y(()=>q(uo,.17,e=>u.tubes.wake(8,e),{name:"Sorting hall",button:".feed",shell:"mail",papers:M}))}function y(e){if(T)return e();const a=xo(f,d);a?Kt(a,e):la(Dn,e)}function M(){if(p?.between)return;y(()=>t.dispatchEvent(new CustomEvent("papers",{detail:{show(a,o){u.printed.redraw(8,"review",ki(Gn[a],o)),A&&s===8&&!P&&ie()},away(){A&&s===8&&nt()}}})))}function q(e,a,o,i){const n=s,l=we(e,a,x.getBoundingClientRect()),c=x.getBoundingClientRect();at(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:l&&{x:c.left+l.x,y:c.top+l.y,r:2*l.r},wake(w){if(o(w),!(!A||s!==n)){if(at(),w||(J=T?.3:0),!Z&&!H.matches)return Ne();J!==null&&We(J),J=null,ie()}}}}))}function F(e,a,o,i){const n=()=>q(e,.17,o,i),l=T||p?.between?j:{x:f,y:d};let c=!0;for(let B=0;B<=20;B++)c&&=je(l.x+(a.x-l.x)*B/20,l.y+(a.y-l.y)*B/20);if(!c)return n();const w=Math.atan2(Math.sin(a.face-h),Math.cos(a.face-h)),U=()=>{We(.3),n()};xe({x:a.x,y:a.y,face:h+w,arrived:U}),H.matches&&U()}function I(e,a,o){const i=st(e,a,o,Ot.level);return!i||i.x<Ot.x[0]||i.x>Ot.x[1]||i.y<Ot.y[0]||i.y>Ot.y[1]||!Rn(f,d,i.x,i.y)?!1:(u.waves.touch(i.x,i.y,.05,.22),G("bell"+wo(i.x,i.y)),Z&&ie(),!0)}function X(){const[e,a]=En(f,d,h);u.waves.touch(e,a,.05,.22);const o=wo(e,a);G("bell"+o),pe("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function z(e,a,o){const i=u.view,n=(2*e/o.width-1)/i.sx,l=Math.cos(i.angle),c=Math.sin(i.angle);return[c+n*l,l-n*c,(1-2*a/o.height-i.lift)/i.sy]}const L=(e,a,o,i)=>[[e.z,.4],[.6,.3]].some(([n,l])=>C([e.x,e.y,n],l,a,o,i));function C(e,a,o,i,n){const l=we(e,a,n);return!!l&&Math.hypot(l.x-o,l.y-i)<l.r}function V(e,a,o){const i=u.view,[n,l,c]=z(e,a,o),w=we([yt.x,yt.y,yt.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&Sa(i.x,i.y,i.x+n*w.z,i.y+l*w.z)||zn(i.x,i.y,n,l,c,i.eye)}function le(e,a,o){return V(e,a,o)?(Ft(),!0):I(e,a,o)}const G=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let ee,et;function tt(){if(s!==9){ee=et=void 0;return}const e=u.waves.time,a=Fn(e),o=Sn(e);if(a-ee===1&&G("lap"),o-et===1){const i=In(o);u.waves.touch(...Ln[i],.03,.13),G("drip"+i)}[ee,et]=[a,o]}const Me=document.createElement("i");Me.className="footing",Me.hidden=!0;function xe(e){if(!p?.aboard){if(ue(),T||p?.between)return It(()=>xe(e));te=ae=ge=oe=0;for(const[a,o]of ne)o.down||ne.delete(a);if(H.matches)return je(e.x,e.y)&&(f=e.x,d=e.y,h=e.face??h,e.face!==void 0&&(J=null,We(0))),ie();e.face!==void 0&&(J=0),p={...e,from:Math.hypot(e.x-f,e.y-d),stuck:0},Ne()}}function Le(e,a){p={...e,between:!0,from:Math.hypot(e.x-f,e.y-d),low:W,stuck:0,arrived:a},H.matches?St():Ne(),sa()}function St(){if(!p?.between)return;const{x:e,y:a,eye:o,face:i,arrived:n}=p;[f,d,W,h]=[e,a,o,i??h],p=null,sa(),n?.(),ie()}function Kt(e,a){te=ae=ge=oe=0,p?.between||(j={x:f,y:d}),T=e,J=e.aim;const o=Math.atan2(Math.sin(e.face-h),Math.cos(e.face-h));if(Le({...e,face:h+o},a),s===8)return pe("The review desk","Your turn to decide","When the reader is not sure of a paper, a person is. Read the papers and stamp each one.");pe(K[s]?.title??{9:"Wave room",10:"Upstairs"}[s]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function It(e){if(!T){p&&(p.arrived=e);return}T=null,Le({...j,eye:Ke},e),Ze.forEach((a,o)=>{a.textContent=ke[o]}),he=void 0}const xt={10:{by:(e,a,o)=>se.benchBy(e,a,o),on:(e,a)=>se.onBench(e,a),way:(...e)=>se.upperWay(...e),tops:[.46]},6:{by:Ci,on:Di,tops:[.84,.42]},9:{by:kn,ahead:Tn,on:(e,a)=>An(e,a)&&Sa(f,d,e,a),way:Mn,tops:[.45,0]},8:{by:xo,on:Bn,way:Pn,tops:[.51]}};function Vt(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const _a=()=>xt[s]?.by(f,d)??xt[s]?.ahead?.(f,d);function sa(){t.classList.toggle("seated",!!(T||p?.between));const e=!T&&(p?.between||!_a())?"":T?"Stand up":"Sit down";(Ce.hidden?!e:Ce.textContent===e)||(e||Vt(Ce),Ce.hidden=!e,e&&(Ce.textContent=e))}Ce.onclick=()=>{if(T)return It();const e=!p?.between&&_a();e?.eye?Kt(e):e&&la(e)};function Lt(e,a,o){if(T||!xt[s])return!1;const{by:i,on:n,tops:l}=xt[s],c=l.map(U=>st(e,a,o,Y+U)).find(U=>U&&U.z<16&&n(U.x,U.y));if(!c)return!1;const w=i(f,d);return w&&Math.hypot(w.x-c.x,w.y-c.y)<1.2?(Kt(w),!0):la(c)}function la(e,a){const{by:o,way:i}=xt[s],n=[];for(let B=0;B<6.28;B+=.2)for(const re of[.7,.95,1.2]){const me={x:e.x+re*Math.sin(B),y:e.y+re*Math.cos(B)};je(me.x,me.y)&&n.push({...me,off:Math.hypot(me.x-f,me.y-d)})}if(!n.length)return!1;const l=n.reduce((B,re)=>re.off<B.off?re:B),c=()=>{const B=o(f,d,2);B&&Math.hypot(B.x-e.x,B.y-e.y)<2&&Kt(B,a)},w=p?.between?j:{x:f,y:d},U=!H.matches&&i?.(w.x,w.y,l.x,l.y)||[[l.x,l.y]];return ht(U,c),H.matches&&c(),!0}function ht(e,a,o={}){if(H.matches)return xe({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=n=>{if(H.matches)return ht(e,void 0,o),a?.();const[l,c]=e.shift();xe({...e.length?{}:o,led:o.led,x:l,y:c,speed:n,passing:e.length>0,arrived:e.length?i:a})};i(0)}function Ua(e,a,o){if(s<0||s===10||s===13)return!1;const i=u.view,[n,l,c]=z(e,a,o);if(!Yn(s,i.x,i.y,n,l,c,i.eye))return!1;const w=La.at(s);return s!==9||Sa(i.x,i.y,i.x+n*(w-i.y)/l,w)&&!V(e,a,o)}function To(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=u.view;if(H.matches)return e();xe({x:0,y:-5.8,face:a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),arrived:e})}function Ao(e,a,o){const i=(c,w)=>{const U=we(c,w,o);return U&&Math.hypot(U.x-e,U.y-a)<U.r?U.z:1/0},n=ut.map(c=>({...c,far:i([c.x,c.y,c.z],c.size*.51)}));n.push({far:Math.min(...[.6,1.5,2.4].map(c=>i([_.x,_.y,c],.72))),lift:!0}),kt.hidden||n.push({...ot,far:i([ot.x,ot.y,ot.z],ot.reach),arrived:()=>kt.click()});const l=n.reduce((c,w)=>w.far<c.far?w:c);return l.far<1/0?l:null}function Ro({turn:e,stand:a,arrived:o,lift:i}){if(i)return Zt();const n=u.view.angle,l=n+Math.atan2(Math.sin(e-n),Math.cos(e-n));xe({x:a*Math.sin(e),y:a*Math.cos(e),face:l,arrived:o}),H.matches&&o?.()}const $a=1.5,ca=t.querySelector(".enter-room"),Na={},Pa=(e,a)=>Na[e]??=a().finally(()=>{delete Na[e]});function fa(e){let a;const o=new Promise((i,n)=>{a=setTimeout(()=>n(Error("The rooms by the lift did not come in time")),3e4)});return Promise.race([Fo(e),o]).finally(()=>clearTimeout(a))}async function Fo(e){e>=10&&e<13&&!se&&await Pa("gallery",async()=>{const a=await import("./upper.js?v=c5efafbba7");N.signal.aborted||(u.raise(a),se=a)}),zo[e]&&!K[e]&&await Pa(e,async()=>{const a=await zo[e](u,{time:()=>S,still:()=>Z,here:()=>A&&s===e,sing:G,paint:()=>{Z?ie():Ne()},lookUp(o){Z?We(o):J=o},horizon:ko,space:Io,go:So,ride:()=>Zt(),rename(o,i){({play:ze,feed:Fe,sail:it,identify:$e})[o].textContent=i},say(o,i,n){pe(K[e].title,o,i),n&&(Ze[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+n})),De.shown()||Vt(t.querySelector(".compass")))}});N.signal.aborted||(K[e]=a,xt[e]=a.seats)})}function So({x:e,y:a,face:o},i){T||p?.between||R||(he&&(he={x:e,y:a}),ht(i(f,d,e,a),void 0,{face:Xe(o),led:!0}))}function Io(){$t(),De.reset();const{left:e,top:a,width:o,height:i}=x.getBoundingClientRect(),n=Math.min(720,o-(o>i?184:32)),l=(o-n)/2;let c=12,w=i-12;for(const me of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const Ye=me.getBoundingClientRect();!Ye.width||Ye.right-e<l||Ye.left-e>l+n||(Ye.top+Ye.bottom<2*a+i?c=Math.max(c,Ye.bottom-a):w=Math.min(w,Ye.top-a))}const U=Math.max(8,Math.min(30,(w-c)*.1-8)),B=c+U,re=Math.max(120,w-U-B);return{y:B,w:n,h:re,width:o,height:i}}const Xe=e=>h+Math.atan2(Math.sin(e-h),Math.cos(e-h));function qt(e){Vt(ca),s=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),Ma()}const Ba=e=>queueMicrotask(()=>G(e)),da=[.045,-.13];function ha(e){[f,d]=e?vn(f,d):lt(f,d+_.r),e&&(d-=_.r),h+=e?-_.turn:_.turn}function Zt(e){if(s===13||e)return Lo(s===13);if(R||p?.aboard)return;const a=s<0,o=fe={told:!se},i=a?_.stand:8.45,[n,l]=lt(0,i),c=a?_.turn:_.turn+Math.PI;o.told?pe("The lift","On its way","It will be here in a moment."):a&&he&&Pe(),fa(10).then(()=>{if(!A||R||fe!==o)return;if(ue(),H.matches)return T?It(()=>Ut(a)):Ut(a);const w=()=>{j={x:n,y:l},Le({x:_.x,y:_.y,eye:Ke,face:Xe(c),aboard:!0},()=>Da(a))};a?xe({x:n,y:l,face:Xe(c),arrived:w}):ht(se.upperWay(f,d,n,l),w,{face:Xe(c)})}).catch(()=>{!A||fe!==o||(fe=null,pe("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function Lo(e){if(R||p?.aboard)return;const a=fe={told:!e&&!K[13]},o=2.05,[i,n]=e?[0,o]:lt(0,_.stand),l=e?Math.PI:_.turn;a.told?pe("The lift","On its way","It will be here in a moment."):he&&Pe(),fa(e?-1:13).then(()=>{if(!A||R||fe!==a)return;if(ue(),H.matches)return T?It(()=>_t(e)):_t(e);const[c,w]=e?da:[_.x,_.y],U=()=>{j={x:i,y:n},Le({x:c,y:w,eye:Ke,face:Xe(l),aboard:!0},()=>Ca(e))};e?ht(K[13].way(f,d,i,n),U,{face:Xe(l)}):xe({x:i,y:n,face:Xe(l),arrived:U})}).catch(()=>{!A||fe!==a||(fe=null,pe("The lift","It is not running","The lower level did not load. Check the connection, then try again."))})}function Ca(e){R={up:e,below:!0,t:0,rate:1,rung:!1},!e&&s!==13&&(ha(!0),qt(13)),e||([f,d]=da,Y=_.deep),Ga(e,e?"To the hall. Tap to go faster.":"To the lower level. Tap to go faster.")}function _t(e,a){R=null,u.hoist.splice(0,4,...po(e,99).hoist),Y=0,e?s===13&&(ha(!1),qt(-1)):(t.dispatchEvent(new CustomEvent("landed",{detail:13})),s!==13?(ha(!0),qt(13)):Ze.forEach((o,i)=>{o.textContent=ke[i]})),he=void 0,!a&&([f,d]=e?lt(0,_.stand-.3):[0,K[13].stop],h=e?_.turn+Math.PI:0,ie())}function Da(e){R={up:e,t:0,rate:1,rung:!1},e&&qt(10),Ga(e,e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster.")}function Ga(e,a){Vt(ca),ca.hidden=!0,Ba("lift"),pe("The lift",e?"Going up":"Going down",a),Ne()}function qo(e){R.t+=e*R.rate;const{hoist:a,ground:o,inward:i,done:n}=(R.below?po:Fa)(R.up,R.t);if(u.hoist.splice(0,a.length,...a),Y=o,!R.turned&&!R.below){const l=Xe(_.turn+(i?Math.PI:0));h+=(l-h)*(1-Math.exp(-e*R.rate/.75))}!R.rung&&R.t>1.1+8.5&&(R.rung=!0,Ba("arrive")),n&&_o()}function _o(){const{up:e}=R;if(R.below){_t(e,!0),[f,d]=e?[_.x,_.y]:[...da];const[i,n]=e?lt(0,_.stand-.3):[0,K[13].stop];return Le({x:i,y:n,eye:Ke,face:h,slow:.6},()=>{})}const[a,o]=lt(0,e?8.2:_.stand-.3);Ut(e,!0),[f,d]=[_.x,_.y],Le({x:a,y:o,eye:Ke,face:e?Xe(_.turn+$a):h,slow:.6},()=>{})}const Oa=()=>R.below?_t(R.up):Ut(R.up);function Ut(e,a){R=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),u.hoist.splice(0,3,...Fa(e,99).hoist),Y=e?_.up:0,e!==(s===10)?qt(e?10:-1):Ze.forEach((o,i)=>{o.textContent=ke[i]}),he=void 0,!a&&([f,d]=lt(0,e?8.2:_.stand-.3),h=e?_.turn+$a:_.turn+Math.PI,ie())}const Uo=(e,a,o)=>se.portals.find(({turn:i,r:n})=>[.7,1.5,2.2].map(c=>we([n*Math.sin(i),n*Math.cos(i),Y+c],.85,o)).some(c=>c&&Math.hypot(c.x-e,c.y-a)<c.r));function $o({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(H.matches)return i();ht(se.upperWay(f,d,a*Math.sin(e),a*Math.cos(e)),i,{face:Xe(e)})}const No=(e,a,o)=>[.6,1.5,2.3].some(i=>{const n=we([_.x,_.y,Y+i],.72,o);return n&&Math.hypot(n.x-e,n.y-a)<n.r});function Po(e,a,o){const i=Uo(e,a,o);if(i)$o(i);else if(No(e,a,o))Zt();else if(!Lt(e,a,o))return Bo(e,a,o);return!0}function Bo(e,a,o){const i=st(e,a,o,Y);if(!i||i.z>24)return!0;const n=Math.hypot(i.x,i.y),l=Math.max(7.6,Math.min(9.6,n));return n<6||n>11.5||!je(i.x*l/n,i.y*l/n)||ht(se.upperWay(f,d,i.x*l/n,i.y*l/n),void 0,{marked:!0}),!0}const Co=(e,a,o)=>K[s].tap(e,a,[u.view.x,u.view.y,u.view.eye],z(e,a,o),i=>Do(i,o));function Do(e,a){const o=u.view,i=e[0]-o.x,n=e[1]-o.y,l=i*Math.sin(o.angle)+n*Math.cos(o.angle);if(l<.2)return null;const c=(i*Math.cos(o.angle)-n*Math.sin(o.angle))*o.sx/l,w=(e[2]-o.eye)*o.sy/l+o.lift;return Math.abs(c)>1||Math.abs(w)>1?null:{x:(c+1)/2*a.width,y:(1-w)/2*a.height}}function Go(e,a,o){const i=st(e,a,o,0);if(!(!i||i.z>16))for(let n=1;n>.1;n-=.03){const l={x:f+(i.x-f)*n,y:d+(i.y-d)*n,marked:!0};if(je(l.x,l.y))return xe(l)}}const Oo={3:(e,a,o,i)=>{const n=L(Dt,a,o,i);return n&&r(),n},5:(e,a,o,i)=>{const n=L(Gt,a,o,i);return n&&m(),n},6:(e,a,o,i)=>Je(e)||Lt(a,o,i),7:e=>ra(e),8:(e,a,o,i)=>{if(C(uo,.2,a,o,i))return k(),!0;const n=st(a,o,i,.8),l=n&&n.z<16&&Cn(n.x,n.y);return l&&M(),l||Lt(a,o,i)},9:(e,a,o,i)=>le(a,o,i)||Lt(a,o,i),10:(e,a,o,i)=>Po(a,o,i)};function Xo(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if(R){R.rate=4;return}if(Ua(o,i,a))return To();if(K[s]?Co(o,i,a)||Lt(o,i,a):Oo[s]?.(e,o,i,a))return;if(qe[s]&&!Z){const{at:l,reach:c}=qe[s],w=we(l,c,a);if(w&&Math.hypot(w.x-o,w.y-i)<w.r)return jt()}const n=s<0&&Ao(o,i,a);n?Ro(n):Go(o,i,a)}function jo(){const e=Wt(x.getBoundingClientRect());e.length&&e.every(a=>dt.has(a.key))&&(dt=new Set(be?[be.key]:[])),vt(e.find(a=>!dt.has(a.key))??e[0])}$e.onclick=()=>{if(Ue("identify"))return;if(s===7)return jo();const e=u.poses(),a=x.getBoundingClientRect();for(let o=1;o<=Bt.length+mt.length;o++){const i=(rt+o)%(Bt.length+mt.length),n=i-Bt.length,l=n>=0&&At(n,a);if(l)return wt(n,l);if(n>=0)continue;const c=Ct.slice(0,i).reduce((B,re)=>B+re,0);let w=-1,U=1/0;for(let B=c;B<c+Ct[i];B++){const re=Tt(B,e,a),me=re&&Math.hypot(re.x-a.left-a.width/2,re.y-a.top-a.height/2);re&&me<U&&(U=me,w=B)}if(w>=0)return Qe(w)}Qe(-1),rt=-1,pe("Species guide","No animals in view","Turn toward the glass, then press Identify again."),Z&&ie()};function Wo(){if(!he||p?.led||Math.hypot(f-he.x,d-he.y)<3)return;const e=u.poses(),a=x.getBoundingClientRect(),o=()=>{for(let i=0;i<Xt[0][2]*8;i+=8)if(we([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(s===6?be?At(be.bones,a):Ie>=0&&Tt(Ie,e,a):be&&(be.key==="v0"?o():we(be.at(),.3,a)))){if(s<0)return Pe();Ze.forEach((i,n)=>{i.textContent=ke[n]}),he=be=void 0,Ie=-1,u.choose(-1)}}function $t(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",A&&e.target.tagName!=="SELECT"&&Object.hasOwn(ya,e.code)),clearTimeout(pt),A&&Ia(s)&&(pt=setTimeout(function a(){b||[...ne.values()].some(o=>o.down)?pt=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,$t,{passive:!0,...g});let Xa=0,ja,ma,ua,pa;function wa(){clearTimeout(ja);const e=performance.now(),a=120-(e-Xa);if(a>0){ja=setTimeout(()=>{A&&wa()},a);return}Xa=e;let o=0;if(s===6){const n=u.poses();for(const l of[0,2])for(let c=oo[l]*8;c<(oo[l]+Ct[l])*8;c+=8)o=Math.max(o,1-(Math.hypot(n[c]-f,n[c+1]-d,n[c+2]-W)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[f,d,h,s,o,s===7?tn(f,d):"stone",u.waves.hour]}));const i=(n,l,c)=>(n-l>0&&n-l<3&&t.dispatchEvent(new CustomEvent("cue",{detail:c})),n);s===7?(ma=i(Math.floor(S/an),ma,"spout"),ua=i(go(S),ua,"frog"+er(go(S)))):ma=ua=void 0,s===1?pa=Kn(S).map(([n,l],c)=>i(l,pa?.[c],n)):pa=void 0}function Yo(){const e=be?.at(),a=e&&we(e,.3,x.getBoundingClientRect());Ae.hidden=!a,a&&(Ae.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=p?.marked&&we([p.x,p.y,Y],.3,x.getBoundingClientRect());Me.hidden=!o,o&&(Me.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function Wa(){let e=-1;const a=Math.hypot(ot.x-f,ot.y-d);return!kt.hidden&&a<1.5&&((ot.x-f)*Math.sin(h)+(ot.y-d)*Math.cos(h))/a>.85&&(e="book"),ut.forEach(({x:o,y:i,r:n,stand:l},c)=>{const w=Math.hypot(o-f,i-d);w<n-l+.7&&((o-f)*Math.sin(h)+(i-d)*Math.cos(h))/w>.92&&(e=c)}),va(_.x,_.y,2.5,.9)&&(e="lift"),e}const Ya=()=>s===10||s===13;function Ho(){const e=s===10;[f,d,h]=e?[_.x,_.y,_.turn]:[0,0,0],e?H.matches?Ut(!0):Da(!0):H.matches?_t(!1):Ca(!1)}let Ha;const Ko=setInterval(()=>{A&&!P&&!document.hidden&&za(s)&&Ha!==Ta()&&ie()},1e3);N.signal.addEventListener("abort",()=>clearInterval(Ko),{once:!0});function Vo(e){const a=ne.size||b||Ka();K[13]?.pose(u.hoist[0]+_.deep,u.hoist[3]),s===13&&Y>xn?u(...lt(f,d+_.r),h+_.turn,-1,S,a,e,ft(),de,Y-_.deep+W):u(f,d,h,s,S,a,e,ft(),de,Y+W)}function Zo(){R||p?.between&&s===10||t.dataset.space!==String(s)||(s===10?E(Qo()):s===13?E(K[13].before(f,d,h)):s<0&&E(Wa()))}function ie(e=0,a=ka){if(A){cancelAnimationFrame(ea),Ha=za(s)&&Ta();try{Vo(e)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}De.draw(s,f,d,h,Ia(s)?Math.floor(S*8):0),Wo(),Yo(),Ge(he?rt:-1,Ie<0?0:u.poses()[Ie*8+5]),tt(),wa(),sa(),Zo()}}function va(e,a,o,i){const n=Math.hypot(e-f,a-d);return n<o&&((e-f)*Math.sin(h)+(a-d)*Math.cos(h))/n>i}function Qo(){if(va(_.x,_.y,4.6,.9))return"lift";const e=se.portals.find(({turn:a,r:o})=>va(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function je(e,a){return s===7?Ai(e,a):s===6?Pi(e,a):s===8?Nn(e,a):s===9?gn(e,a):s===10?se.upperPath(e,a):K[s]?K[s].path(e,a):s<0?On(e,a):Ri(s,e,a)}let Qt=0;function Jo(e){const a=t.querySelector(".quality");Qt=a.value==="uhd"&&e>1e3?Qt+1:0,!(Qt<2)&&(Qt=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function ei(e){const a=new Map;for(const[o,i]of ne){const n=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(n,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&ne.delete(o)}return a}function ti(e,a){if(H.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=n=>Math.abs(n)<.004?0:n;return te=i(te+(a.forward/e-te)*o),ae=i(ae+(a.right/e-ae)*o),ge=i(ge+(a.turn/e-ge)*o),Re=i(Re+(a.nod/e-Re)*o),!b&&oe&&(h+=oe*e,oe*=Math.exp(-e/.2),Math.abs(oe)<.015&&(oe=0)),{forward:te*e,right:ae*e,turn:ge*e,nod:Re*e}}function ai(e,{turn:a,nod:o}){h+=a*1.85,We(de+o*1.3),J!==null&&(We(H.matches?J:de+(J-de)*(1-Math.exp(-e/.24))),Math.abs(J-de)<.004&&(We(J),J=null))}function oi(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),n=2.7/i*Math.min(1,e/(Math.hypot(a,o)||1)),l=n*(a*Math.sin(h)+o*Math.cos(h)),c=n*(a*Math.cos(h)-o*Math.sin(h));for(let w=0;w<i;w++)je(f+l,d)&&(f+=l),je(f,d+c)&&(d+=c)}function ii(e){p?.between&&e.turn&&(p.face=void 0);const a=!p||p.between&&Math.hypot(p.x-f,p.y-d)<.02;T&&a&&(e.forward||e.right)&&It()}function ni(e){const a=(i,n)=>(e.get(i)||0)-(e.get(n)||0);e.size&&!p?.between&&(p=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(J=null),ii(o),(p?.between||T||R)&&(o.forward=o.right=0),R&&(e.size||b)&&(R.turned=!!(o.turn||b)),o}function xa(e){if(P=0,!A||ba||!t.open||document.hidden)return;if(!ne.size&&!b&&e-Q<12){P=requestAnimationFrame(xa);return}const a=Math.max(0,Math.min(.15,(e-Q)/1e3));Jo(e-Q),Q=e;const o=ei(a),i=ti(a,ni(o));ai(a,i),p&&si(a),R&&qo(a),oi(a,i);const n=ft();n&&(S+=a),zt(),ie(a),A&&(o.size||n||Ka())&&(P=requestAnimationFrame(xa))}const Ka=()=>!!(p||R||te||ae||ge||oe||Re||J!==null);function We(e){de=Math.max(-.95,Math.min(.95,e));const a=Math.abs(de)>.25;a!==(Be.dataset.away==="true")&&(Be.dataset.away=a,Be.textContent=a?"Look ahead":"Look up")}Be.onclick=()=>{J=Be.dataset.away==="true"?0:-.8,Ne()};function ri(e,a){if(a<=1e-6)return 0;const o=[f,d],i=Math.max(1,Math.ceil(e/.1)),n=(p.x-f)/a*e/i,l=(p.y-d)/a*e/i;for(let c=0;c<i;c++){const w=f+n,U=d+l;(p.between||je(w,d))&&(f=w),(p.between||je(f,U))&&(d=U)}return Math.hypot(f-o[0],d-o[1])}function si(e){const a=Math.hypot(p.x-f,p.y-d);p.face!==void 0&&(h+=(p.face-h)*(1-Math.exp(-e/(p.slow??.28)))),p.between&&(W=p.eye+(p.low-p.eye)*(p.from?Math.min(1,a/p.from):0)),p.speed=Math.min((p.speed??0)+e*(p.between?3:7),p.between?1.3:2.7,p.passing?2.7:.25+a*2.6);const o=Math.min(a,p.speed*e);p.stuck=ri(o,a)<o*.3?p.stuck+e:0,!(p.face!==void 0&&Math.abs(p.face-h)>=.004)&&(a<(p.passing?.3:.02)||!p.between&&p.stuck>.25)&&Va()}function Va(){if(p.between)return St();const{arrived:e,speed:a}=p;p=null,e?.(a)}function li(){p&&!p.between&&(je(p.x,p.y)&&([f,d]=[p.x,p.y]),h=p.face??h),p&&Va(),R&&Oa(),ie()}function Ne(){P||(Q=performance.now(),P=requestAnimationFrame(xa))}function at(){R&&Oa(),p?.aboard&&Object.assign(p,j),p?.between&&(p.arrived=void 0,St()),ne.clear(),Nt(),b=p=J=null,te=ae=ge=oe=Re=0,cancelAnimationFrame(P),P=0,$t()}const ya={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function Za(e){if(Object.hasOwn(ya,e.code)){if(e.type==="keyup")return Te(e.code);e.target.tagName==="SELECT"||!A||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),_e(e.code,ya[e.code]))}}t.addEventListener("keydown",Za,g),t.addEventListener("keyup",Za,g),window.addEventListener("blur",at,g);let ba=!1;function ga(){nt(),A&&!P&&ie()}document.addEventListener("visibilitychange",()=>{at(),document.hidden||ga()},g),window.addEventListener("focus",ga,g);const Jt=[...t.querySelectorAll("[data-walk]")];function Nt(){const e=new Set([...ne.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of Jt)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of Jt)e.onpointerdown=a=>{a.button!==0||!A||(e.setPointerCapture(a.pointerId),_e(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(ne.get(a.pointerId).touch=!0,Nt()))},e.onpointermove=a=>{const o=ne.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),n=Jt.includes(i)?i.dataset.walk:null;n!==o.action&&((n==="up"||n==="down")&&ue(),o.action=n,o.remaining=0,Nt())},e.onpointerup=a=>{Te(a.pointerId),Nt()},e.onpointercancel=e.onlostpointercapture=a=>{ne.get(a.pointerId)?.down&&ne.delete(a.pointerId),Nt()},e.onclick=a=>{a.detail||!A||(_e(e,e.dataset.walk),Te(e))};const Qa=e=>e.pointerType==="touch"?10:6;x.onpointerdown=e=>{b||e.button!==0||(x.setPointerCapture(e.pointerId),oe=0,J=null,b={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},x.onpointerup=e=>{const a=Math.abs(e.clientX-b?.from[0]);if(b?.id===e.pointerId){if(!b.turned&&!b.tilted&&a<Qa(e))return Xo(e);de&&Math.abs(de)<.1&&(J=0),!H.matches&&b.turned&&e.timeStamp-b.stamp<60&&(oe=Math.max(-2.6,Math.min(2.6,b.rate)))}},x.onpointermove=e=>{if(!b&&e.pointerType==="mouse"){const i=x.getBoundingClientRect();x.style.cursor=Ua(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(b?.id!==e.pointerId)return;Math.abs(e.clientX-b.from[0])>=Qa(e)&&(b.turned=!0),!b.tilted&&Math.abs(e.clientY-b.from[1])>=24&&(b.tilted=!0,b.y=e.clientY),b.tilted&&(We(de-(e.clientY-b.y)*2/x.clientHeight),b.y=e.clientY);const a=(b.x-e.clientX)*3/x.clientWidth,o=Math.max(1,e.timeStamp-b.stamp)/1e3;h+=a,b.turned&&p&&(p.face=void 0),b.rate+=(a/o-b.rate)*Math.min(1,o/.05),b.stamp=e.timeStamp,b.x=e.clientX,Ne()},x.onlostpointercapture=e=>{b?.id===e.pointerId&&(b=null,Ne())},x.addEventListener("webglcontextlost",()=>ka("lost"),g),t.querySelector(".quality").addEventListener("change",()=>ie(),g),x.addEventListener("reprinted",()=>{A&&!P&&ie()},g);let ea;const Ja=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,ea=requestAnimationFrame(()=>ka(o))};ie(0,a),A&&e&&K[s]?.reshaped()&&ie(0,a)});Ja.observe(x);function eo(){A=!1,cancelAnimationFrame(ea),at(),N.abort(),Ja.disconnect(),De.remove(),Ge.remove(),Ae.remove(),Me.remove(),x.remove();for(const e of[ye,Fe,ze,it,Be,Ce,$e,...Jt])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;u.close()}function ka(e){O(e),eo()}x.hidden=!0,t.prepend(x,Me);function Ma(){ye.hidden=s<0;const e=K[s]?.buttons;$e.hidden=e?!e.identify:s!==6&&s!==7,$e.textContent=e?.identify?.[0]??"Identify",e?$e.removeAttribute("aria-label"):$e.setAttribute("aria-label",s===7?"Identify the next thing in view":"Identify the next species"),be=he=void 0,ke=Ze.map(a=>a.textContent),dt.clear(),rt=Ie=-1,u.choose(-1),u.begin(null),Se=null,qe[s]&&(ze.textContent=qe[s].label),s===9&&(ze.textContent="Use the computer"),e?.play&&(ze.textContent=e.play[0]),Fe.textContent=e?.feed?.[0]??(s===8?"Use the computer":s===9?"Touch the water":"Feed the koi"),it.textContent=e?.sail?.[0]??(s===8?"Review desk":"Use the computer"),x.setAttribute("aria-label",s<0?"Rotunda":t.querySelector("strong").textContent),nt()}return{dispose:eo,prepare:fa,takeLift:Zt,diagram:()=>K[s]?.diagram?.(),backUpstairs(){const{turn:e,stand:a}=se.portals.find(o=>o.room===s);at(),T=null,W=Ke,[f,d,h]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],u.hoist.splice(0,3,...Fa(!0,99).hoist),Y=_.up,We(0),De.reset(),s=10,Ma(),ie(),A&&!H.matches&&x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),$t()},hold(e){ba!==e&&(ba=e,e?(ue(),at()):ga())},enter(e,a,o){R=fe=null,at(),T=null,W=Ke,De.reset(),s=o,Y=0,u.hoist.splice(0,4,0,1,0,0),Ma();const{turn:i,stand:n}=ut[e];h=i,f=a?n*Math.sin(h):0,d=a?n*Math.cos(h):0;const l=K[s]?.stop??(s===6?Ni:-4.4);s>=0&&(f=h=0,d=H.matches?l:-5.8),We(0),Be.hidden=!1,A=!0,nt(),x.hidden=!1,K[s]?.enter(Z),Ya()&&Ho(),ie(),A&&!H.matches&&(x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),s>=0&&!Ya()&&xe({x:0,y:l})),$t()},exit(){Ge(-1,0),ye.hidden=$e.hidden=Fe.hidden=ze.hidden=it.hidden=Be.hidden=Ae.hidden=Me.hidden=!0,clearTimeout(pt),t.classList.remove("observing","by-foot"),A=!1,R=fe=null,cancelAnimationFrame(ea),at(),T=null,W=Ke,Ce.hidden=!0,t.classList.remove("seated"),x.hidden=!0,u.rest()}}}
