import{portraitCard as Co}from"./field-guide.js?v=2f44c2ed67";import{returnable as Do,begin as Rt,compile as Da,sunlight as Go,waterLight as Oo,swell as jo,movement as Xo,frames as jt,shadowPass as Wo,reefPass as Yo,finishPass as Ho,netUnit as Ko}from"./render-passes.js?v=18b5862ddc";import{compass as Vo}from"./compass.js?v=3ebaa67142";import{hasClock as da,clockHands as ma}from"./clock.js?v=7834006b44";import{interior as Zo,hallAdditions as Qo,meshed as Jo,gardenPath as ei,roomPath as ti}from"./rooms.js?v=210c9fe69b";import{shoal as ai,reefSources as oi,species as Ft,counts as St,reach as ii,casters as ni,firsts as Ga}from"./reef.js?v=b96f944b80";import{pond as ri,pondField as Oa,overWater as si,residents as li}from"./garden.js?v=333b90ebd8";import{bathysphere as ja,dome as ci,lamps as Xt,signs as je,signSize as Xa,screenHigh as Wa,curtainHigh as Ya,arrival as fi,aquariumPath as hi,clearSight as di,seatBy as mi,onSeat as ui,standing as it}from"./aquarium.js?v=0eebe71f5e";import{hung as mt}from"./bones.js?v=da2c8a875d";import{jellySources as pi}from"./jellies.js?v=2bbab07a2b";import{skins as wi,skinSize as Ha}from"./skins.js?v=53ffe94bb7";import{glassPass as vi,glassSources as xi}from"./glass.js?v=97203e62d6";import{chandelierPass as yi,chandelierSources as bi,chandelierLight as gi}from"./chandelier.js?v=e5472374d9";import{creased as ki,surfaces as Mi}from"./surfaces.js?v=76a735b4b6";import{paletteSource as zi,librarySource as Ei}from"./materials.js?v=cba443cbcc";import{sea as Ti,caustics as Ai,net as ua}from"./water.js?v=4099e10017";import{motesPass as Ri,motesSources as Fi}from"./motes.js?v=4eb62c56d2";import{paving as Si,spoutBeat as Ii}from"./places.js?v=2b56a22585";import{acts as Ie,begun as Ka,glowing as Li,lasts as Wt,heads as qi,runsOf as Va,parting as _i}from"./exhibits.js?v=17ba77bcad";import{crowns as Ui}from"./flora.js?v=ea2b18a64e";import{wavePass as Ni}from"./waveroom.js?v=b19a64ead9";import{helm as It,helmPass as $i,helmSources as Pi,helmLight as Bi}from"./helm.js?v=31093b4801";import{lift as Q,liftPass as Ci,liftSources as Di,hoisted as Gi,cabLight as Oi,galleryLight as ji,byLift as pa,journey as wa}from"./lift.js?v=33fb0b2683";import{pool as Lt,desk as gt,keyboard as Xi,hours as Wi,wavePath as Yi,waveSeat as Hi,waveWay as Ki,waterAhead as Vi,ontoDesk as Zi,seatAhead as Qi,onWaveSeat as Ji,overlooks as en,sees as va,lapsBy as tn,dripsBy as an,dripAt as on,drips as nn,bellAt as Za}from"./poolroom.js?v=3c6c03a27e";import{carried as rn,pigeonholes as sn,letters as ln,posted as cn,post as Qa,mailroomPath as fn,gate as Ja,wall as kt}from"./mailroom.js?v=3ef7cf515a";import{bays as ut,isGallery as xa,hallPath as hn}from"./bays.js?v=85f66e9a00";import{lectern as Ze,lecternLamp as dn}from"./lectern.js?v=a0c78a6a78";import{vault as mn}from"./ceiling.js?v=a13c97d990";import{door as ya,pivots as un,throughDoor as pn}from"./landmarks.js?v=8dc741919d";import{fleet as wn,heard as vn,tags as Mt,masts as Yt,mastHigh as xn,runways as ce,taxiway as ge,gates as eo,terminal as nt,level as ba,movers as yn}from"./airport.js?v=41571452c5";import{lightsPass as bn,lightsSources as gn}from"./lights.js?v=1b69282ccc";import{croaks as to,caller as kn}from"./fauna.js?v=3ee9893613";import{gardenLife as Mn,gardenSources as zn,visitors as qt,feeding as En,feedingLasts as Tn,pondLight as An,poolLight as Rn}from"./pond.js?v=c109778e81";const ao=.07,Fn=`#version 300 es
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
${Xo}
#if hall==8
${rn}
#endif
#if hall<0
${Gi}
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
    if (phase==${Mt[0]}) soft = turned(0,smoothed.xyz);
    if (phase==${Mt[1]}) soft = turned(1,smoothed.xyz);
    if (phase==${Mt[2]}) soft = turned(2,smoothed.xyz);
#endif
  }
  vec2 delta = world.xy-eye.xy;
  float z = dot(delta, eye.zw);
  vec2 view = vec2(dot(delta,vec2(eye.w,-eye.z)), world.z-stature);
  gl_Position = vec4(view*scale + vec2(0.,lift*z), z*1.002-.1, z);
}`,Sn=`#version 300 es
#define PLAIN (part<=0)
#define GROUND (part==1)
#define SKY (part==2 || part<0)
#define LAMPS ${Xt.length}
precision highp float;
in vec3 world, soft;
in vec2 uv;
in float phase;
flat in int material;
uniform sampler2D medal, paintings, grains;
uniform highp sampler2DShadow shade;
#if hall==1
uniform vec4 fleet[${2*yn}];
#endif
${Go}
${Oo}
uniform vec4 eye;
uniform float stature;
#if hall<0
uniform vec3 hoist;
#endif
${jo}
${Ka}
${Li}
${An}
#if hall==7 && PLAIN
${Ui}
#endif
#if part==3
${mn}
#endif
#if hall==8
${sn}
// The sorting hall by lamplight: a warm glow under the cornice, the gate over the tree and the lamp on the desk.
vec3 lamplight(vec3 p, vec3 n) {
  vec3 sum=vec3(.40,.31,.28)+vec3(.16,.15,.20)*max(0.,n.z);
  // What the round wall throws back into the room.
  sum+=vec3(.62,.36,.18)*(1.-smoothstep(2.,9.,abs(length(p.xy-vec2(0.,${kt.y.toFixed(2)}))-6.)))*(1.-smoothstep(0.,5.,p.z))*.55;
  vec3 to=vec3(${Ja.map(t=>t.toFixed(2)).join(",")})-p;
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
${Ti}
${gi}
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Xt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
  const vec3 lamps[LAMPS]=vec3[LAMPS](${Xt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
${Mi}
#if hall<0 && PLAIN
${Ei}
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
${Rn}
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
  ${zi}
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
    float wash=1.05*smoothstep(${(kt.low-1.2).toFixed(2)},${(kt.low+kt.rows*kt.step).toFixed(2)},world.z);
    vec3 inward=normalize(vec3(-world.x,${kt.y.toFixed(2)}-world.y,0.));
    vec4 held=pigeonhole(world,-view,lamplight(world,inward)*.82+vec3(1.,.72,.42)*wash*wash*.62);
    color=vec4(pixelate(held.rgb),held.a);
    return;
  }
#endif
#if hall==1
  bool craft=abs(phase-${Mt[0]})<.002 || abs(phase-${Mt[1]})<.002 || abs(phase-${Mt[2]})<.002, tarmac=world.z<${(ba+.02).toFixed(2)} && side.z>.9;
  if (tarmac) {
    vec2 q=world.xy, e=fwidth(q)+.004;
    float ax=abs(q.x), aw=fwidth(ax)+.004;
    // Concrete round the gates, asphalt where aircraft roll, and dark grass between.
    float apron=step(ax,${(ge.x-ge.half-.25).toFixed(2)})*step(q.y,${nt.y.toFixed(2)}), way=(1.-smoothstep(${ge.half.toFixed(2)}+.25,${ge.half.toFixed(2)}+.25+aw,abs(ax-(${ge.x.toFixed(2)}))));
    float strip=(1.-smoothstep(${(ce.east.half+.3).toFixed(2)},${(ce.east.half+.3).toFixed(2)}+aw,abs(ax-(${ce.east.x.toFixed(2)}))));
    float yard=step(q.y,-10.2)*step(${ge.x.toFixed(2)},ax);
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
    yellow=(1.-smoothstep(.035,.035+aw,abs(ax-(${ge.x.toFixed(2)}))))*step(${ge.from.toFixed(2)},q.y)*step(q.y,${ge.to.toFixed(2)});
    ${eo.slice(0,4).map(t=>`if (q.x*${Math.sign(t.x)}.>4.6) yellow=max(yellow,(1.-smoothstep(.035,.035+e.y,abs(q.y-(${t.y.toFixed(2)}))))*step(ax,${ge.x.toFixed(2)}));`).join(" ")}
    ${eo.slice(4).map(t=>`yellow=max(yellow,(1.-smoothstep(.035,.035+e.x,abs(q.x-(${t.x.toFixed(2)}))))*step(6.4,q.y)*step(q.y,${(t.y+2.6).toFixed(2)}));`).join(" ")}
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
    const float front=hall==6 ? ${ya.at(6).toFixed(2)} : ${ya.at(0).toFixed(2)};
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
    int k=int(phase*${Qa.length}.);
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
    vec3 to=vec3(${un[0].map(t=>t.toFixed(2)).join(",")},5.35)-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.78,.48)*max(0.,dot(n,to*inversesqrt(far)))*2.4/(.5+far);
  }
#endif
#if hall==2
  // A spike lights the bark itself as it passes, and the stand goes dark between bursts.
  spike=world.z>.05 ? burst(world.z+.30*(world.y+5.)) : 0.;
  rest-=.8*acting(${Wt(2)});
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
    if (material==8 && abs(world.x)<.5 && abs(world.y-${Ja[1].toFixed(2)})<.5) {
      float reading=0.;
      for (int k=0;k<${Qa.length};k++) reading+=mail[2*k+1].z*exp(-14.*dot(mail[2*k].xyz-world,mail[2*k].xyz-world));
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
      float on=acting(hall==0 ? ${Wt(0)} : ${Wt(4)}), at=drawing();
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
      if (since>=0.) head=1.6*acting(${Wt(5)})*wake(phase,since/${(Ie[5].lasts-1).toFixed(1)},70.);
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
      vec2 q=vec2(world.y-(world.y<8. ? ${((-6.14-3.06)/2).toFixed(2)} : ${((19.06+21.94)/2).toFixed(2)}),world.z-${((Ya[0]+Ya[1])/2-.02).toFixed(3)});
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
      const vec3 middle[${je.length}]=vec3[${je.length}](${je.map(([t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 right[${je.length}]=vec3[${je.length}](${je.map(([,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      const vec3 upward[${je.length}]=vec3[${je.length}](${je.map(([,,t])=>"vec3("+t.map(v=>v.toFixed(3)).join()+")").join()});
      which=clamp(which,0,${je.length-1});
      vec3 from=world-middle[which];
      vec2 q=vec2(dot(from,right[which])/${Xa[0].toFixed(4)},-dot(from,upward[which])/${Xa[1].toFixed(4)})+.5;
      base=texture(lettering,(vec2(which&1,which>>1)+clamp(q,.004,.996))*vec2(.5,.25)).rgb;
      base*=base;
      shine=.04;
    }
    if (material==10) {
      // The bathysphere's hull: riveted plates under old cream paint, with rust weeping from the seams.
      vec3 q=world-vec3(${ja[0].toFixed(3)},${ja[1].toFixed(3)},1.12);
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
      float from=distance(world.xy,vec2(0.,${ci.y.toFixed(1)}));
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
    const vec3 lamps[LAMPS]=vec3[LAMPS](${Xt.map(t=>"vec3("+t.map(v=>v.toFixed(2)).join()+")").join()});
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
    float even=.70+.30*(1.-smoothstep(0.,1.2,abs(world.z-${((Wa[0]+Wa[1])/2).toFixed(2)})))+.10*noise(q*9.);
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
    vec3 to=vec3(${dn.map(t=>t.toFixed(3)).join(",")})-world;
    float far=dot(to,to);
    rgb+=base*vec3(1.,.66,.32)*(.2+.8*max(0.,dot(n,to*inversesqrt(far))))*.20/(.10+far)*smoothstep(-.01,.08,to.z);
    ${Oi}
    ${ji}
    if (material==5) { rgb=vec3(1.,.88,.62); glow=.85; }
  }
#endif
#if hall==1
  if (world.z<2.6 && (abs(world.x)>4.05 || world.y>7.1) && !(material==5 || material==26)) {
    // Floodlights warm the aprons and the flanks of what stands there, and leave what rises above them to the night.
    float below=(1.-smoothstep(1.1,2.6,world.z));
    const vec2 masts[${Yt.length}]=vec2[${Yt.length}](${Yt.map(t=>"vec2("+t.map(v=>v.toFixed(2)).join()+")").join()});
    for (int i=0;i<${Yt.length};i++) {
      vec3 to=vec3(masts[i],${xn.toFixed(2)})-world;
      float far=dot(to,to);
      rgb+=base*vec3(1.,.84,.60)*(.14+.86*max(0.,dot(n,to*inversesqrt(far))))*below*7.5/(1.6+far);
    }
    // The hall of the terminal shines out over the ground before it, and the pier's windows light its foot.
    rgb+=base*vec3(1.,.70,.36)*below*(1.1*exp(-.55*max(0.,${(nt.y-nt.deep).toFixed(2)}-world.y))*step(abs(world.x),${nt.half.toFixed(1)})*step(world.y,${nt.y.toFixed(1)})+.8*exp(-2.2*max(0.,abs(world.x)-4.15))*step(world.y,6.8));
    if (tarmac) {
      // Each lamp along a runway or a taxiway sits in its own pool of light.
      float ax=abs(world.x), a=abs(abs(ax-(${ce.east.x.toFixed(2)}))-(${ce.east.half.toFixed(2)})), b=(fract((world.y-(${ce.east.from.toFixed(2)}))/2.3+.5)-.5)*2.3;
      rgb+=vec3(1.,.86,.60)*.0045/(.016+a*a+b*b)*step(world.y,world.x>0. ? ${(ce.east.to+1).toFixed(1)} : ${(ce.west.to+1).toFixed(1)})*step(${(ce.east.from-1).toFixed(1)},world.y);
      a=abs(abs(ax-(${ge.x.toFixed(2)}))-(${ge.half.toFixed(2)})); b=(fract((world.y-(${(ge.from+.6).toFixed(2)}))/2.+.5)-.5)*2.;
      rgb+=vec3(.16,.32,1.)*.0026/(.012+a*a+b*b)*step(world.y,${(ge.to+1).toFixed(1)});
      // An aircraft's own lights run along the ground ahead of it.
      for (int k=0;k<2;k++) {
        vec4 where=fleet[2*k], how=fleet[2*k+1];
        vec2 to=world.xy-where.xy, nose=vec2(sin(how.x),cos(how.x));
        float ahead=dot(to,nose)-1.2, beside=dot(to,vec2(nose.y,-nose.x));
        if (ahead>0.) rgb+=(base*2.6+.035)*vec3(.95,.97,1.)*how.w*exp(-beside*beside/(.10+.10*ahead*ahead)-ahead*.24)*smoothstep(0.,1.2,ahead)*exp(-1.1*max(0.,where.z-(${ba.toFixed(2)})))*1.5;
      }
    }
  }
  if (material==26) {
    // Walls of light: tall panes between dark mullions, brighter toward the lamps overhead, and people waiting.
    bool side1=abs(flatFace.x)>.7;
    float u=side1 ? world.y : world.x, v=world.z-(${ba.toFixed(2)}), wide=fwidth(u)+.002, high=fwidth(v)+.002;
    bool hall1=world.y>${(nt.y-nt.deep-.1).toFixed(2)} && world.y<${nt.y.toFixed(1)} && !side1;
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
  ${Bi}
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
}`,oo=`#version 300 es
precision lowp float;
void main() {}`,io=t=>`#version 300 es
#define hall (${t})
precision highp float;
in vec3 world;
in float phase;
flat in int material;
${Ka}
void main() { if (undrawn(world,phase,material)) discard; }`;export async function renderer(t,v,E,D){const C=t.getContext("webgl2",{antialias:!1,alpha:!1});if(!C)throw Error("WebGL 2 unavailable");const U=Do(C),x=["murals.webp?v=817b200b74","moonless.webp?v=c09d29d0f5","signs.webp?v=865bf177d2"],u=x.map(()=>new Image),$=()=>{for(const g of u)g.removeAttribute("src")};try{D.throwIfAborted(),D.addEventListener("abort",$,{once:!0}),x.forEach((f,h)=>{u[h].src=new URL(f,import.meta.url)});const g=await In(C,t,v,E,D,u);return D.throwIfAborted(),g.close=U,g}catch(g){throw $(),U(),g}finally{D.removeEventListener("abort",$)}}async function In(t,v,E,D,C,U){const x=(n,d)=>[Fn,Sn].map(k=>k.replace(`
`,`
#define hall (`+n+`)
#define part (`+d+`)
`));for(const n of[x(-1,-1),x(-1,3),oi,pi,zn,xi,bi,Fi,gn,Pi,Di])Rt(t,...n);const u=await fetch(new URL("rotunda.bin?v=55d413daa3",import.meta.url),{signal:C}).then(n=>{if(!n.ok)throw Error("Missing room geometry");return n.arrayBuffer()}).catch(n=>{throw Object.assign(Error("The rooms did not download",{cause:n}),{again:!0})}),$=4+8*new DataView(u).getUint32(0,!0);if($>=u.byteLength||(u.byteLength-$)%6)throw Error("Invalid mesh");const g=new Map,f={program:null};function h(n,d,k){let y=g.get(n+"/"+d);if(!y){const[M,L]=x(n,d),R=Da(t,M,L);y={program:R};for(const F of["eye","stature","scale","dial","wallClock","clockTime","lift","koi","fed","since","heads","mail","posted","fleet","hoist"])y[F]=t.getUniformLocation(R,F);t.useProgram(R);for(const[F,G]of[["medal",0],["paintings",1],["shade",2],["grains",5],["grown",12],["lettering",15]])t.uniform1i(t.getUniformLocation(R,F),G);if(t.uniform4f(t.getUniformLocation(R,"sunFrame"),...k),d===0){const F=G=>{const z={program:Da(t,M,G)};for(const I of["eye","stature","scale","wallClock","clockTime","lift","since","heads","mail","fleet"])z[I]=t.getUniformLocation(z.program,I);return z};y.outline=F(oo),(n===0||n===4)&&(y.drawing=F(io(n))),t.useProgram(R)}g.set(n+"/"+d,y)}return f.program=y.program,t.useProgram(y.program),y}t.enable(t.DEPTH_TEST),t.clearColor(.045,.06,.13,1);const m=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,m);const _=new Int16Array(u,4,($-4)/2),J=Qo(),b=welded(J);for(let n=0;n<_.length;n+=4)_[n+2]===-105&&Math.hypot(_[n],_[n+1])<1e3&&(_[n+2]=-5);const q=new Int16Array(_.length+b.vertices.length);q.set(_),q.set(b.vertices,_.length),t.bufferData(t.ARRAY_BUFFER,q,t.STATIC_DRAW),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0),t.enableVertexAttribArray(0);const l=t.createBuffer();t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,l);const S=new Uint16Array(u,$),oe=new Uint16Array(S.length+b.index.length),ie=n=>[0,1,2].every(d=>_[4*S[n+d]+2]>8600)&&ye(n)>.5,ye=n=>{const[d,k,y]=[0,1,2].map(F=>[..._.subarray(4*S[n+F],4*S[n+F]+3)]),[M,L]=[k,y].map(F=>F.map((G,z)=>G-d[z])),R=[M[1]*L[2]-M[2]*L[1],M[2]*L[0]-M[0]*L[2],M[0]*L[1]-M[1]*L[0]];return Math.abs(R[2])/(Math.hypot(...R)||1)},[ne,fe,Re]=[[],[],[]],ae=n=>[0,1,2].some(d=>_[4*S[n+d]+2]>8560);for(let n=0;n<S.length;n+=3)(ie(n)?fe:ae(n)?Re:ne).push(...S.subarray(n,n+3));const p=ne.length;ne.push(...Re),S.set(ne),S.set(fe,ne.length),oe.set(S),oe.set(b.index.map(n=>n+_.length/4),S.length),t.bufferData(t.ELEMENT_ARRAY_BUFFER,oe,t.STATIC_DRAW);const X=[];for(let n=0,d;n<ne.length;n=d){let k=1/0,y=-1/0,M=1/0,L=-1/0;d=Math.min(n+384,n<p?p:ne.length);for(let R=n;R<d;R++){const F=4*oe[R],G=q[F]*.001,z=q[F+1]*.001;k=Math.min(k,G),y=Math.max(y,G),M=Math.min(M,z),L=Math.max(L,z)}X.push({start:n,end:d,x:(k+y)/2,y:(M+L)/2,r:Math.hypot(y-k,L-M)/2})}function A(n,d,k,y,M){const L=Math.sin(k),R=Math.cos(k),F=Math.hypot(1,y),G=M?ne.length:p;let z=0;t.enable(t.CULL_FACE);for(const I of X){if(I.start>=G)break;const B=I.x-n,H=I.y-d;B*L+H*R+I.r*F>=Math.abs(B*R-H*L)*y||(I.start>z&&t.drawElements(t.TRIANGLES,I.start-z,t.UNSIGNED_SHORT,2*z),z=I.end)}z<G&&t.drawElements(t.TRIANGLES,G-z,t.UNSIGNED_SHORT,2*z),t.disable(t.CULL_FACE),t.drawElements(t.TRIANGLES,b.index.length,t.UNSIGNED_SHORT,2*S.length)}function j(n){const d=t.createTexture();return t.bindTexture(t.TEXTURE_2D,d),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,n),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.generateMipmap(t.TEXTURE_2D),d}const K=E.map(j);await new Promise((n,d)=>{const k=()=>d(C.reason);if(C.aborted)return k();C.addEventListener("abort",k,{once:!0}),Promise.all(U.map(y=>y.decode())).then(n,d).finally(()=>C.removeEventListener("abort",k))});const N=document.createElement("canvas"),{width:se,height:re}=U[0],de=N.getContext("2d");N.width=se,N.height=2*re;for(const[n,d]of[[U[0],0],[U[0],re],[U[1],re]])de.drawImage(n,0,d);t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,N),t.activeTexture(t.TEXTURE15),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,U[2]),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0);const me=Ln();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,256,0,t.RGBA,t.UNSIGNED_BYTE,me),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE12),t.bindTexture(t.TEXTURE_2D,t.createTexture()),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,Ha,Ha,0,t.RGBA,t.UNSIGNED_BYTE,wi()),t.generateMipmap(t.TEXTURE_2D),t.activeTexture(t.TEXTURE0+Ko),t.bindTexture(t.TEXTURE_3D,t.createTexture()),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.texImage3D(t.TEXTURE_3D,0,t.R8,ua.size,ua.size,ua.frames,0,t.RED,t.UNSIGNED_BYTE,Ai()),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),t.activeTexture(t.TEXTURE0);const Xe=Wo(t,f),Y=Yo(t,f),ue=Ho(t,f),Fe=ai(t,f),ke=Mn(t,f),Qe=vi(t,f),Ne=yi(t,f),zt=Ri(t,f),$e=bn(t,f),V=Ni(t),pt=$i(t,f),rt=Ci(t,f),st=[0,1,0];let ee=null,Me,Je=null,ze=-1;const lt=t.createBuffer(),Kt=t.createBuffer(),Et=t.createBuffer();let We=-1,et=0,Ee=0,tt,Pe;const Be=document.querySelector(".rotunda .quality"),pe=frameBudget(),wt=Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE),t.getParameter(t.MAX_RENDERBUFFER_SIZE));function we(n,d,k,y){const M=v.clientWidth,L=v.clientHeight,R=Math.min(2,devicePixelRatio),F=pe.sample(n,M,L,R,d,k,y),G=d?R:3840/Math.max(M,L),z=Math.min(G,F/Math.max(M,L),Math.sqrt(8294400/(M*L)),wt/Math.max(M,L)),[I,B]=bufferSize(M,L,z);return(I!==v.width||B!==v.height)&&(v.width=I,v.height=B,pe.resetSamples()),[I,B]}function Te(n,d,k){return n<0?[Math.min(d*1.65,k*1.22),jt.gallery]:[Math.min(d*(n===6?1.64:1.24),k*1.16),n===6?jt.tank:n===7?jt.garden:jt.gallery]}function at(n,d,k,y,M,L,R,F,G){const[z,I]=Te(y,R,F),B=Math.max(-.9,Math.min(1.05,ao+(y===7?.27*si(n,d):0)+L)),H=Je!==null&&M-Je<Ie[y]?.lasts?M-Je:-1,Z=y===0||y===4;y!==We&&Z&&(Pe=Va(y,D));const P=y===8&&ln(M,H);return{x:n,y:d,angle:k,room:y,time:M,w:R,h:F,frame:I,lift:B,since:H,mail:P,hands:da(y)&&ma(),camera:[n,d,Math.sin(k),Math.cos(k),G],zoom:[z/R,z/F],lead:H>=0&&Z&&qi(y,Pe,H),filled:P&&cn(M,H),planes:y===1&&wn(M),fish:y===7&&ke.at(M,Me,I)}}function Se(n,d,k=d.room){const{time:y,frame:M,lift:L,since:R,camera:F,zoom:G,lead:z,mail:I,filled:B,planes:H,fish:Z}=d,P=h(k,n,M);if(t.uniform2f(P.scale,...G),t.uniform1f(P.lift,L),t.uniform4f(P.eye,...F.slice(0,4)),t.uniform1f(P.stature,F[4]),t.uniform4f(P.dial,0,0,0,0),t.uniform1f(P.clockTime,y),d.hands&&t.uniform2f(P.wallClock,...d.hands),t.uniform1f(P.since,R),P.hoist&&t.uniform3f(P.hoist,...st),z&&t.uniform3fv(P.heads,z),I&&(t.uniform4fv(P.mail,I),t.uniform4fv(P.posted,B)),H&&t.uniform4fv(P.fleet,H),Z){const te=Me&&y-Me.at<Tn;t.uniform4fv(P.koi,Z),t.uniform4f(P.fed,...te?[Me.x,Me.y,y-Me.at,1]:[0,0,0,0])}return P}function _t(n){const d=[];let k=Zo(n,D,d);Ee=k.length/4-k.solid,d.length&&(k=Ht(k,Fe.plant(d)),t.bindBuffer(t.ARRAY_BUFFER,lt));const y=inParts(k.subarray(0,k.length-4*Ee),n),M=Ee?Ht(y.mesh,k.subarray(-4*Ee)):y.mesh,{vertices:L,normals:R,index:F}=welded(M,ki(M));t.bindBuffer(t.ARRAY_BUFFER,Et),t.bufferData(t.ARRAY_BUFFER,R,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,lt),t.bufferData(t.ARRAY_BUFFER,L,t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,F,t.STATIC_DRAW),et=k.length/4-Ee,tt=y.ends.map((G,z)=>{const I=z?y.ends[z-1]:0;return{start:I,count:G-I,chunks:xa(n)?roomChunks(y.mesh.subarray(4*I,4*G)):null}}),g.has(n+"/0")||(Rt(t,x(n,0)[0],oo),(n===0||n===4)&&Rt(t,x(n,0)[0],io(n)),tt.forEach((G,z)=>{(G.count||!z)&&Rt(t,...x(n,z))})),We=n}function ot(n){n>=0?(t.bindBuffer(t.ARRAY_BUFFER,lt),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,Kt),n!==We&&_t(n),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,Et),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,0,0)):(t.disableVertexAttribArray(1),t.vertexAttrib4f(1,0,0,0,0),t.bindBuffer(t.ARRAY_BUFFER,m),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,l),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0))}const vt=n=>{n>=0?t.drawElements(t.TRIANGLES,et,t.UNSIGNED_INT,0):t.drawElements(t.TRIANGLES,S.length+J.solid,t.UNSIGNED_SHORT,0)};function ct(n){const{x:d,y:k,angle:y,room:M,time:L,frame:R,lift:F,since:G,camera:z,zoom:I,lead:B,mail:H,planes:Z}=n,P=h(M,0,R),te=B?P.drawing:P.outline;function Ke({start:Le,count:qe,chunks:_e}){_e?visibleRanges(_e,d,k,y,I[0],(De,Bt)=>t.drawElements(t.TRIANGLES,Bt,t.UNSIGNED_INT,4*(Le+De))):t.drawElements(t.TRIANGLES,qe,t.UNSIGNED_INT,4*Le)}t.useProgram(te.program),t.uniform4f(te.eye,...z.slice(0,4)),t.uniform1f(te.stature,z[4]),t.uniform2f(te.scale,...I),t.uniform1f(te.clockTime,L),n.hands&&t.uniform2f(te.wallClock,...n.hands),t.uniform1f(te.lift,F),t.uniform1f(te.since,G),B&&t.uniform3fv(te.heads,B),H&&t.uniform4fv(te.mail,H),Z&&t.uniform4fv(te.fleet,Z),t.colorMask(!1,!1,!1,!1),tt.forEach(Ke),t.colorMask(!0,!0,!0,!0),t.depthMask(!1),t.depthFunc(t.LEQUAL),tt.forEach((Le,qe)=>{Le.count&&(Se(qe,n),Ke(Le))}),t.depthFunc(t.LESS),t.depthMask(!0)}function Ce(n,d){t.enable(t.BLEND),n(),t.depthMask(!1),d(),t.depthMask(!0),t.disable(t.BLEND)}const ft=()=>t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE);function Ye(n,d,k){const{x:y,y:M,angle:L,time:R,w:F,h:G,lift:z,camera:I,zoom:B}=n,H=k&&pe.light,Z=ni(Fe.at(R));Y(F,G,[y,M,L,z,I[4]].join(","),()=>ct(n),I,B,z,R,Z,d),Fe(R,I,B,z,ze,Z,H),Ne(R,I,B,z),Ce(ft,()=>{zt(R,I,B,z,G,H),Fe.film(R,I,B,z,ze),Qe(R,I,B,z)})}function ve(n){ct(n),ke.draw(n.time,n.camera,n.zoom,n.frame,ze,Me,n.lift),Se(2,n),Ce(()=>t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),()=>{t.drawElements(t.TRIANGLES,Ee,t.UNSIGNED_INT,4*et),ke.film(ze)})}function ht(n){ct(n),n.room===3&&pt.draw(n.time,n.camera,n.zoom,n.lift),n.planes&&Ce(()=>t.blendFunc(t.ONE,t.ONE),()=>$e(n.time,n.camera,n.zoom,n.lift,n.h,n.planes))}function he(n){Se(3,n);const d=()=>{t.enable(t.CULL_FACE),t.drawElements(t.TRIANGLES,fe.length,t.UNSIGNED_SHORT,2*ne.length),t.disable(t.CULL_FACE)};t.depthMask(!1),d(),t.depthMask(!0),Pt(n.x,n.y,n.angle,n.zoom[0],Se(-1,n).dial,!0),t.colorMask(!1,!1,!1,!1),d(),t.colorMask(!0,!0,!0,!0),Ce(ft,()=>rt(n.camera,n.zoom,n.lift,st))}function Ut(n){ee.bind(),Se(3,n,10),t.depthMask(!1),ee.vault(),t.depthMask(!0),ot(-1);const{dial:d}=Se(-1,n);Pt(n.x,n.y,n.angle,n.zoom[0],d,!1),ee.bind(),ee.draw(),Ce(ft,()=>ee.signs(d)),t.uniform4f(d,0,0,0,0),ot(-1),Ce(ft,()=>rt(n.camera,n.zoom,n.lift,st))}function xt(n,d){V.draw(n,d),d&&ue.end({scale:n.zoom,lift:n.lift,eye:n.camera,time:n.time,pools:!1,polish:0,floor:0,deep:!1,sea:!1})}const He={};function Vt(n,d,k){const y=He[n.room],M=y.sheen??0;y.draw(n,d,k),d&&ue.end({scale:n.zoom,lift:n.lift,eye:n.camera,time:n.time,pools:!1,polish:M,floor:0,deep:k&&M>0,sea:!1})}function Nt(n,d,k,y){n===6?Ye(d,k,y):n===7?ve(d):n>=0?ht(d):d.above?Ut(d):he(d)}function $t(n,d,{w:k,h:y,auto:M,deep:L,time:R}){const F=ue.begin(k,y,!M||pe.effects);t.bindFramebuffer(t.FRAMEBUFFER,F),t.viewport(0,0,k,y),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),Nt(n,d,F,M),F&&ue.end({scale:d.zoom,lift:d.lift,eye:d.camera,time:R,pools:n===7,polish:qn[n+1],floor:n===5?.02:0,deep:L,sea:n===6&&L})}const xe=(n,d,k,y,M,L,R,F,G=0,z=it)=>{if(!v.clientWidth||!v.clientHeight)return;const I=y===10,B=I?-1:y,H=Be.value==="auto",[Z,P]=we(B,H,L||F,R),te=Object.assign(at(n,d,k,B,M,G,Z,P,z),{above:I}),{frame:Ke,lift:Le,zoom:qe}=te,_e=B<0?-1:0,De=!H||pe.deep;if(xe.view={x:n,y:d,angle:k,sx:qe[0],sy:qe[1],time:M,lift:Le,eye:z},B===9)return xt(te,ue.begin(Z,P,!H||pe.effects));if(He[B])return Vt(te,ue.begin(Z,P,!H||pe.effects),De);ot(B),Se(_e,te),Xe(B,()=>vt(B),Ke,B===7&&!De?0:M,te.since),$t(B,te,{w:Z,h:P,auto:H,deep:De,time:M}),h(B,_e,Ke)};function Pt(n,d,k,y,M,L){A(n,d,k,y,L),Ce(ft,()=>K.forEach((R,F)=>{t.uniform4f(M,ut[F].x,ut[F].y,ut[F].z,ut[F].size),t.bindTexture(t.TEXTURE_2D,R),t.drawArrays(t.TRIANGLE_STRIP,0,4)})),t.uniform4f(M,0,0,0,0)}return xe.raise=({upperModel:n,lidCorners:d,plaques:k})=>{if(ee)return;const y=welded(Jo(n)),[M,L]=[t.createBuffer(),t.createBuffer()],R=y.index.length-d;Rt(t,...x(10,3));const F=k.map(z=>{const I=Object.assign(document.createElement("canvas"),{width:1024,height:1024});return z.draw(I.getContext("2d"),1024),{...z,texture:j(I)}}),G=()=>{t.bindBuffer(t.ARRAY_BUFFER,M),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,L),t.vertexAttribPointer(0,4,t.SHORT,!1,0,0)};G(),t.bufferData(t.ARRAY_BUFFER,new Int16Array(y.vertices),t.STATIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,y.index,t.STATIC_DRAW),ee={bind:G,draw:()=>t.drawElements(t.TRIANGLES,R,t.UNSIGNED_INT,0),vault:()=>t.drawElements(t.TRIANGLES,d,t.UNSIGNED_INT,4*R),signs(z){for(const{x:I,y:B,z:H,size:Z,texture:P}of F)t.uniform4f(z,I,B,H,Z),t.bindTexture(t.TEXTURE_2D,P),t.drawArrays(t.TRIANGLE_STRIP,0,4)}},ot(We>=0?We:-1)},xe.furnish=(n,d)=>He[n]??=d(t),xe.hoist=st,xe.rest=()=>{ue.release(),Y.release(),V.release(),v.width=v.height=1},xe.choose=n=>{ze=n},xe.light=()=>pe.light,xe.poses=()=>We===7?ke.poses:Fe.poses(),xe.begin=n=>{Je=n},xe.waves=V,xe.helm=pt,xe.feed=(n,d,k)=>{Me=En(n,d,k,Me)},xe}function Ln(){const v=new Uint8Array(262144);let E=1741;const D=()=>(E=E*16807%2147483647)/2147483647,C=[4,8,16,32,64].map(x=>({cells:x,at:Float32Array.from({length:x*x},D)}));function U(x,u,$){const{cells:g,at:f}=C[x],h=(u*g%g+g)%g,m=($*g%g+g)%g,_=h|0,J=m|0;let b=h-_,q=m-J;b*=b*(3-2*b),q*=q*(3-2*q);const l=J*g,S=(J+1)%g*g,oe=(_+1)%g,ie=f[l+_]+(f[l+oe]-f[l+_])*b,ye=f[S+_]+(f[S+oe]-f[S+_])*b;return ie+(ye-ie)*q}for(let x=0;x<256;x++)for(let u=0;u<256;u++){const $=4*(x*256+u),g=u/256,f=x/256,h=g*2*Math.PI,m=f*2*Math.PI,_=Math.sin(4*h+3*m+1.4*Math.sin(3*m-h)+.57*Math.sin(9*h+7*m));v[$]=128+80*_+25*Math.cos(11*m+4*h),v[$+1]=128+76*Math.cos(12*h-9*m+3*_)+44*Math.sin(9*m),v[$+2]=255*(.55*D()+.45*U(4,g,f));const J=g+.17*(U(1,g,f)-.5)+.06*(U(3,g,f)-.5),b=f+.17*(U(1,g+.37,f+.61)-.5)+.06*(U(3,f,g)-.5),q=1-Math.abs(2*(.62*U(0,J,b)+.38*U(2,J,b))-1),l=1-Math.abs(2*U(2,b,J)-1),S=Math.max(0,U(1,g+.13,f+.71)*1.7-.45);v[$+3]=255*Math.min(1,q**22*S+.4*l**30*S)}return v}export const throughGlass=(t,v,E,D)=>di(t.x,t.y,v,E,D,t.eye);function Ht(t,v){const E=new Float32Array(t.length+v.length);return E.set(t),E.set(v,t.length),E}export function partOf(t,v){const E=Math.floor(t);return E===6||E===9||E===11&&(v===3||v===7)?2:v===8&&E===36||v===7&&(E>=22&&E<=24||E===29||E===30)?1:0}export function inParts(t,v){const E=[0,1,2].map(C=>{const U=new Float32Array(t.length);let x=0;for(let u=0;u<t.length;u+=12)partOf(t[u+3],v)===C&&(U.set(t.subarray(u,u+12),x),x+=12);return U.subarray(0,x)});let D=0;return{mesh:Ht(Ht(E[0],E[1]),E[2]),ends:E.map(C=>D+=C.length/4)}}export function welded(t,v){const E=t.length/4,D=new Uint32Array(t.buffer,t.byteOffset,t.length),C=v?new Uint32Array(v.buffer):new Uint32Array(E);let U=1024;for(;U<E*1.5;)U*=2;const x=new Int32Array(U).fill(-1),u=new Uint32Array(E),$=new Float32Array(t.length),g=new Uint32Array($.buffer),f=new Uint32Array(E);let h=0;for(let m=0;m<t.length;m+=4){const _=D[m],J=D[m+1],b=D[m+2],q=D[m+3],l=C[m/4];let S=Math.imul(_,73856093)^Math.imul(J,19349663)^Math.imul(b,83492791)^Math.imul(q,2654435761)^Math.imul(l,1597334677);S=Math.imul(S^S>>>15,2246822519);let oe=(S^S>>>13)&U-1;for(;;){const ie=x[oe];if(ie<0){x[oe]=h,$.set(t.subarray(m,m+4),4*h),f[h]=l,u[m/4]=h++;break}if(g[4*ie]===_&&g[4*ie+1]===J&&g[4*ie+2]===b&&g[4*ie+3]===q&&f[ie]===l){u[m/4]=ie;break}oe=oe+1&U-1}}return{vertices:$.subarray(0,4*h),normals:new Int8Array(f.buffer,0,4*h),index:u}}export function roomChunks(t){const v=[];for(let E=0;E<t.length;E+=1536){const D=Math.min(t.length,E+1536);let C=1/0,U=-1/0,x=1/0,u=-1/0;for(let $=E;$<D;$+=4)C=Math.min(C,t[$]),U=Math.max(U,t[$]),x=Math.min(x,t[$+1]),u=Math.max(u,t[$+1]);v.push({start:E/4,end:D/4,x:(C+U)/2e3,y:(x+u)/2e3,radius:Math.hypot(U-C,u-x)/2e3+.35})}return v}export function visibleRanges(t,v,E,D,C,U){const x=Math.sin(D),u=Math.cos(D),$=Math.hypot(1,C);let g=0,f=0;for(const h of t){const m=h.x-v,_=h.y-E;m*x+_*u+h.radius*$<Math.abs(m*u-_*x)*C&&(g<h.start&&U(g,h.start-g),g=h.end),f=h.end}g<f&&U(g,f-g)}export function frameBudget(){let t=[],v,E,D,C=0,U=0,x=0,u=3840,$=0,g=0,f=null,h=null,m=null,_=!1,J=0;const b=[];function q(A,j,K,N,se){t=[A,j,K,N,se],E=Math.min(Math.max(j,K)*N,3840,Math.max(j,K)*Math.sqrt(5e6/(j*K))),v=Math.min(Math.max(1920,x),E),D=Math.min(v,Math.max(j,K),1e3),$=g=U=C=J=0,X.light=!1,f&&(f={...f,limit:v,light:!1}),h=m=null,_=!1,X.resetSamples()}const l=()=>({limit:v,deep:X.deep,effects:X.effects,light:X.light}),S=A=>{v=A.limit,X.deep=A.deep,X.effects=A.effects,X.light=A.light};function oe(A,j){const K=j<=.05;if(K&&X.deep)X.deep=!1;else if(K&&X.effects)X.effects=!1;else{X.effects=X.deep=!1,A===6&&(v<=480||!K)&&(X.light=!0);const N=Math.max(.5,Math.min(.74,Math.sqrt(.018/j)));v=Math.max(Math.min(v,K?D:352),Math.round(v*N)),x=0}}function ie(A){return!m||A>=m.median*1.15?!1:(J=A,f=h=m=null,!0)}function ye(A){return!f||g||m||X.effects||A>.05||v>D?!1:(++$>=8&&!_&&Re(A),!0)}function ne(A){return(!h||A<h.median*.88)&&(h={...l(),median:A}),A>=.1||v>h.limit*.742?!1:(S(h),J=A,f=h=null,!0)}function fe(A,j){if(!(ie(j)||ye(j)))if($=0,g)v=u=g,g=0;else if(m)u=Math.max(m.limit,f.limit*.8),S(m),f=h=m=null,_=!0;else{if(j<J*1.3)return;j<=.05&&v>1920?(v=u=1920,x=0):ne(j)||(f??=l(),oe(A,j))}}function Re(A){$=0,m={...l(),median:A},S(f)}function ae(A){if(h=null,J=0,++$<8)return;if($=0,g){x=v,g=0;return}if(m){f=m=null;return}if(f&&!_)return Re(A);if(!X.deep&&v>=1920)return;const j=Math.min(v*1.25,E,u);j>v*1.02&&(g=v,v=Math.round(j))}const p=()=>b.length===12||b.length===4&&Math.min(...b)>.05||b.length===2&&Math.min(...b)>=.15,X={light:!1,effects:!0,deep:!0,resetSamples(){b.length=0},sample(A,j,K,N,se,re,de){if([A,j,K,N,se].some((me,Xe)=>me!==t[Xe])&&q(A,j,K,N,se),!se||!re)return this.resetSamples(),3840;if(de>0&&(b.push(de),U+=de,C=de>=.15?C+1:0),C>=3&&(this.effects||this.deep)&&(f??=l(),this.effects=this.deep=!1),p()){b.sort((Xe,Y)=>Xe-Y);const me=b[b.length>>1];me<=.021?ae(me):(me<=.05||me>=.15||U>=.6)&&fe(A,me),this.resetSamples()}return v}};return X}export function bufferSize(t,v,E){let D=Math.max(1,Math.round(t*E)),C=Math.max(1,Math.round(v*E));return D*C>8294400&&(D=Math.max(1,Math.floor(t*E)),C=Math.max(1,Math.floor(v*E))),[D,C]}const qn=[.62,.55,.5,.6,.16,.5,.62,.6,.1,.58,0,.62],no={11:async(...t)=>(await import("./starroom.js?v=496a94f4bb")).starroom(...t),12:async(...t)=>(await import("./mirrorroom.js?v=bb01f8e787")).mirrorroom(...t)};export async function createWalk(t,v,E,D,C,U){const x=document.createElement("canvas");x.setAttribute("role","img"),x.setAttribute("aria-label","Walk through the rotunda. Drag to look around."),x.className="walk-view";const u=await renderer(x,v,C,U),$=new AbortController,g={signal:$.signal};let f,h,m,_,J,b,q=!1,l=-1,S=0,oe=0,ie=0,ye=0,ne=0,fe=0,Re=0,ae=null,p=null,X=it,A=null,j,K=0,N=null,se=null;const re={};let de=null;function me(){const e=de?.told;de=null,e&&Xe()}function Xe(){we=void 0,q&&l<0&&t.dataset.space==="-1"&&E(La(),!0)}const Y=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)"),ue=t.querySelector(".pause-reef"),Fe=t.querySelector(".feed"),ke=t.querySelector(".begin"),Qe=t.querySelector(".sail"),Ne=t.querySelector(".gaze"),zt=t.querySelector(".guest-book"),$e=t.querySelector(".rest");let V=Y.matches;const pt=()=>l>=0&&!V;function rt(){if(!q)return;ue.textContent=V?"Play":"Pause",ue.setAttribute("aria-label",ue.textContent+" "+(l===6?"aquarium":l===7?"garden":"room"));const e=re[l]?.buttons;Fe.hidden=e?!e.feed:l!==7&&l!==9||V,ke.hidden=e?!e.play:l!==9&&(!Ie[l]||V),Qe.hidden=e?!e.sail:l!==3,q&&pt()&&Ue()}function st(e){V=e,rt(),q&&e&&re[l]?.halt?.()}ue.onclick=()=>st(!V),Y.addEventListener("change",()=>{st(Y.matches),q&&Y.matches&&Bo()},g);const ee=new Map;function Me(e,a){!q||ee.get(e)?.down||(["up","down","a","d"].includes(a)&&me(),ee.set(e,{action:a,down:!0,remaining:.1}),Ue())}function Je(e){const a=ee.get(e);a&&(a.down=!1,a.remaining<=0&&ee.delete(e))}let ze=null,lt=0;const Kt=e=>e===0?[...Ie[0].said,[_i(Va(0,C))*Ie[0].lasts/1.06,"Now the gap shows. From here each path takes its own turns."]]:Ie[e].said;function Et(){!Ie[l]||V||(ze={at:S,said:Kt(l)},lt=0,u.begin(S),We(),t.dispatchEvent(new CustomEvent("exhibit",{detail:l})),Ue())}function We(){if(!ze)return;const e=ze.said[lt];e&&S-ze.at>=e[0]&&(t.querySelector(".caption").textContent=e[1],lt++),S-ze.at>=Ie[l].lasts&&(ze=null)}function et(e){const a=re[l]?.buttons[e];return a?.[1](),!!a}ke.onclick=()=>et("play")||(l===9?n():Et()),Qe.onclick=()=>et("sail")||d();const Ee=Vo(t,u.poses),tt=Co(t);let Pe=-1;const Be=t.querySelector(".species"),pe=[".collection","strong",".caption"].map(e=>t.querySelector(e));let wt,we;function Te(...e){pe.forEach((a,o)=>{a.textContent=e[o]}),we={x:f,y:h}}let at=-1,Se;const _t=e=>{let a=0;for(;e>=St[a];)e-=St[a++];return a};function ot(e,a,o){const i=u.view,r=e*8,c=a[r]-i.x,s=a[r+1]-i.y,w=c*Math.sin(i.angle)+s*Math.cos(i.angle);if(w<.6)return null;const T=(c*Math.cos(i.angle)-s*Math.sin(i.angle))*i.sx/w,W=(a[r+2]-i.eye)*i.sy/w+i.lift;return Math.abs(T)>1||Math.abs(W)>1||!throughGlass(i,a[r],a[r+1],a[r+2])?null:{z:w,x:o.left+(T+1)/2*o.width,y:o.top+(1-W)/2*o.height,r:Math.max(16,ii[_t(e)]*a[r+3]*i.sx/w*o.width/2)}}function vt(e){if(Pe=e,ve=void 0,u.choose(e),e<0)return;const[a,o,,i]=Ft[at=_t(e)];Te("Species guide",a,o+" · "+i),V&&le()}function ct(e,a,o=a.width/2,i=a.height/2){const[,,r,c]=mt[e];let s;for(const[w,T,W]of r){const O=throughGlass(u.view,w,T,W)&&he([w,T,W],c,a),be=O&&Math.hypot(O.x-o,O.y-i);O&&(!s||be<s.gap)&&(s={...O,gap:be,spot:[w,T,W]})}return s}function Ce(e,{spot:a}){vt(-1),at=Ft.length+e,ve={bones:e,at:()=>a},Te("Species guide",mt[e][0],mt[e][1]+" · "+mt[e][4]),V&&le()}function ft(e){const a=u.poses(),o=x.getBoundingClientRect();let i=-1,r=1/0;for(let c=0;c<a.length/8;c++){const s=ot(c,a,o);s&&s.z<r&&Math.hypot(s.x-e.clientX,s.y-e.clientY)<s.r&&(r=s.z,i=c)}for(let c=0;c<mt.length;c++){const s=ct(c,o,e.clientX-o.left,e.clientY-o.top);if(s&&s.gap<s.r&&s.z<r)return Ce(c,s),!0}return i>=0&&vt(i),i>=0}const Ye=document.createElement("i");Ye.className="pin",Ye.hidden=!0,t.append(Ye);let ve,ht=new Set;function he(e,a,o){const i=u.view,r=e[0]-i.x,c=e[1]-i.y,s=r*Math.sin(i.angle)+c*Math.cos(i.angle);if(s<.7||s>13)return null;const w=(r*Math.cos(i.angle)-c*Math.sin(i.angle))*i.sx/s,T=(e[2]-i.eye)*i.sy/s+i.lift;return Math.abs(w)>.96||Math.abs(T)>.92?null:{z:s,x:(w+1)/2*o.width,y:(1-T)/2*o.height,r:Math.max(18,a*i.sx/s*o.width/2)}}function Ut(e){const a=[];li.forEach(([i,r,c,s,...w],T)=>{const W=he([i,r,c],s,e);W&&a.push({...W,key:"r"+T,text:w,at:()=>[i,r,c]})});let o=0;return qt.forEach(([i,r,c,s,w,T=0],W)=>{for(const O=o+c;o<O;o++){const be=o*8,Ae=()=>{const ha=u.poses();return[ha[be],ha[be+1],ha[be+2]+T]},Ca=he(Ae(),w,e);Ca&&a.push({...Ca,key:"v"+W,moving:o,text:[i,r,s],at:Ae})}}),a.sort((i,r)=>i.z-r.z)}function xt(e){ve=e,u.choose(e?.moving??-1);const[a,o,i]=e?.text??["Nothing to name here","","Turn toward the pond or the beds, then press Identify again."];Te("Garden guide",a,o?o+" · "+i:i),e&&ht.add(e.key),V&&le()}function He(e,a,o,i){const r=u.view,c=1-2*a/o.height-r.lift;if(c>=0)return null;const s=(i-r.eye)*r.sy/c,w=(2*e/o.width-1)*s/r.sx;return{z:s,x:r.x+w*Math.cos(r.angle)+s*Math.sin(r.angle),y:r.y-w*Math.sin(r.angle)+s*Math.cos(r.angle)}}function Vt(e,a,o){const i=He(e,a,o,ri.level);if(!i)return null;const{x:r,y:c,z:s}=i;return s<14&&Oa(r,c)<.95&&Math.abs(r)>(Math.abs(c-14.4)<1.8?2.25:1.05)?{x:r,y:c}:null}let Nt=-9;function $t({x:e,y:a}){V||S-Nt<1.2||(Nt=S,u.feed(e,a,S),xt({key:"v0",text:[qt[0][0],qt[0][1],qt[0][3]],at:()=>null}))}Fe.onclick=()=>{if(et("feed"))return;if(l===9)return M();const e={x:f+3.3*Math.sin(m),y:h+3.3*Math.cos(m)},a=Math.abs(e.x)>.3?Math.sign(e.x):1,o=Oa(e.x,e.y)<.8&&Math.abs(e.x)>2.4;$t(o?e:{x:a*3,y:Math.max(12,Math.min(16.8,e.y))}),(h<8.4||h>20.6)&&(t.querySelector(".caption").textContent="The koi are gathering beside the bridge. Walk out to watch them.")};function xe(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top,r=Ut(a).filter(w=>w.key!=="v0"&&(w.gap=Math.hypot(w.x-o,w.y-i))<w.r),c=r.find(w=>w.moving!==void 0||w.gap<w.r*.5),s=Vt(o,i,a);if(c)xt(c);else if(s&&!V)$t(s);else if(r.length)xt(r[0]);else return!1;return!0}function Pt(e){const{name:a,said:o}=u.waves.turn(S,e,V);return Te("Wave room",a,o),V?le():oa(),o}const n=()=>k([gt.x,gt.y,gt.top+.34],Xi,e=>u.waves.wake(e),{name:"Wave room",hours:{names:Wi.map(({name:e})=>e),now:()=>u.waves.hour,turn:Pt}}),d=()=>k(It.screen,It.keys,e=>u.helm.wake(e),{name:"Tide hall",lab:!0});function k(e,a,o,i){const r=l,c=()=>{const O=he(e,.17,x.getBoundingClientRect()),be=x.getBoundingClientRect();Ve(),t.dispatchEvent(new CustomEvent("computer",{detail:{computer:i,spot:O&&{x:be.left+O.x,y:be.top+O.y,r:2*O.r},wake(Ae){if(o(Ae),!(!q||l!==r)){if(Ve(),Ae||(ae=0),!V&&!Y.matches)return Ue();ae!==null&&Oe(ae),ae=null,le()}}}}))},s=A||p?.between?j:{x:f,y:h};let w=!0;for(let O=0;O<=20;O++)w&&=Ge(s.x+(a.x-s.x)*O/20,s.y+(a.y-s.y)*O/20);if(!w)return c();const T=Math.atan2(Math.sin(a.face-m),Math.cos(a.face-m)),W=()=>{Oe(.3),c()};P({x:a.x,y:a.y,face:m+T,arrived:W}),Y.matches&&W()}function y(e,a,o){const i=He(e,a,o,Lt.level);return!i||i.x<Lt.x[0]||i.x>Lt.x[1]||i.y<Lt.y[0]||i.y>Lt.y[1]||!en(f,h,i.x,i.y)?!1:(u.waves.touch(i.x,i.y,.05,.22),z("bell"+Za(i.x,i.y)),V&&le(),!0)}function M(){const[e,a]=Vi(f,h,m);u.waves.touch(e,a,.05,.22);const o=Za(e,a);z("bell"+o),Te("Wave room","A ring on the water","The ripple runs out to the walls and comes back.")}function L(e,a,o){const i=u.view,r=(2*e/o.width-1)/i.sx,c=Math.cos(i.angle),s=Math.sin(i.angle);return[s+r*c,c-r*s,(1-2*a/o.height-i.lift)/i.sy]}function R(e,a,o){return[[It.z,.4],[.6,.3]].some(([i,r])=>{const c=he([It.x,It.y,i],r,o);return c&&Math.hypot(c.x-e,c.y-a)<c.r})}function F(e,a,o){const i=u.view,[r,c,s]=L(e,a,o),w=he([gt.x,gt.y,gt.top+.3],.36,o);return!!w&&Math.hypot(w.x-e,w.y-a)<w.r&&va(i.x,i.y,i.x+r*w.z,i.y+c*w.z)||Zi(i.x,i.y,r,c,s,i.eye)}function G(e,a,o){return F(e,a,o)?(n(),!0):y(e,a,o)}const z=e=>t.dispatchEvent(new CustomEvent("cue",{detail:e}));let I,B;function H(){if(l!==9){I=B=void 0;return}const e=u.waves.time,a=tn(e),o=an(e);if(a-I===1&&z("lap"),o-B===1){const i=on(o);u.waves.touch(...nn[i],.03,.13),z("drip"+i)}[I,B]=[a,o]}const Z=document.createElement("i");Z.className="footing",Z.hidden=!0;function P(e){if(!p?.aboard){if(me(),A||p?.between)return qe(()=>P(e));oe=ie=ye=ne=0;for(const[a,o]of ee)o.down||ee.delete(a);if(Y.matches)return Ge(e.x,e.y)&&(f=e.x,h=e.y,m=e.face??m,e.face!==void 0&&(ae=null,Oe(0))),le();e.face!==void 0&&(ae=0),p={...e,from:Math.hypot(e.x-f,e.y-h),stuck:0},Ue()}}function te(e,a){p={...e,between:!0,from:Math.hypot(e.x-f,e.y-h),low:X,stuck:0,arrived:a},Y.matches?Ke():Ue(),Zt()}function Ke(){if(!p?.between)return;const{x:e,y:a,eye:o,face:i,arrived:r}=p;[f,h,X,m]=[e,a,o,i??m],p=null,Zt(),r?.(),le()}function Le(e){oe=ie=ye=ne=0,p?.between||(j={x:f,y:h}),A=e,ae=e.aim;const a=Math.atan2(Math.sin(e.face-m),Math.cos(e.face-m));te({...e,face:m+a}),Te(re[l]?.title??{9:"Wave room",10:"Upstairs"}[l]??"Living collections","Take your time","Drag to look round. Walk on, or press Stand up, when you are ready.")}function qe(e){if(!A){p&&(p.arrived=e);return}A=null,te({...j,eye:it},e),pe.forEach((a,o)=>{a.textContent=wt[o]}),we=void 0}const _e={10:{by:(e,a,o)=>se.benchBy(e,a,o),on:(e,a)=>se.onBench(e,a),way:(...e)=>se.upperWay(...e),tops:[.46]},6:{by:mi,on:ui,tops:[.84,.42]},9:{by:Hi,ahead:Qi,on:(e,a)=>Ji(e,a)&&va(f,h,e,a),way:Ki,tops:[.45,0]}};function De(e){document.activeElement===e&&t.querySelector(".walk").focus({preventScroll:!0})}const Bt=()=>_e[l]?.by(f,h)??_e[l]?.ahead?.(f,h);function Zt(){t.classList.toggle("seated",!!(A||p?.between));const e=!A&&(p?.between||!Bt())?"":A?"Stand up":"Sit down";($e.hidden?!e:$e.textContent===e)||(e||De($e),$e.hidden=!e,e&&($e.textContent=e))}$e.onclick=()=>{if(A)return qe();const e=!p?.between&&Bt();e?.eye?Le(e):e&&ga(e)};function Ct(e,a,o){if(A)return!1;const{by:i,on:r,tops:c}=_e[l],s=c.map(T=>He(e,a,o,K+T)).find(T=>T&&T.z<16&&r(T.x,T.y));if(!s)return!1;const w=i(f,h);return w&&Math.hypot(w.x-s.x,w.y-s.y)<1.2?(Le(w),!0):ga(s)}function ga(e){const{by:a,way:o}=_e[l],i=[];for(let T=0;T<6.28;T+=.2)for(const W of[.7,.95,1.2]){const O={x:e.x+W*Math.sin(T),y:e.y+W*Math.cos(T)};Ge(O.x,O.y)&&i.push({...O,off:Math.hypot(O.x-f,O.y-h)})}if(!i.length)return!1;const r=i.reduce((T,W)=>W.off<T.off?W:T),c=()=>{const T=a(f,h,2);T&&Math.hypot(T.x-e.x,T.y-e.y)<2&&Le(T)},s=p?.between?j:{x:f,y:h},w=!Y.matches&&o?.(s.x,s.y,r.x,r.y)||[[r.x,r.y]];return yt(w,c),Y.matches&&c(),!0}function yt(e,a,o={}){if(Y.matches)return P({...o,x:e.at(-1)[0],y:e.at(-1)[1]});const i=r=>{if(Y.matches)return yt(e,void 0,o),a?.();const[c,s]=e.shift();P({...e.length?{}:o,led:o.led,x:c,y:s,speed:r,passing:e.length>0,arrived:e.length?i:a})};i(0)}function ka(e,a,o){if(l<0||l===10)return!1;const i=u.view,[r,c,s]=L(e,a,o);if(!pn(l,i.x,i.y,r,c,s,i.eye))return!1;const w=ya.at(l);return l!==9||va(i.x,i.y,i.x+r*(w-i.y)/c,w)&&!F(e,a,o)}function ro(){const e=()=>t.dispatchEvent(new CustomEvent("leave")),a=u.view;if(Y.matches)return e();P({x:0,y:-5.8,face:a.angle+Math.atan2(Math.sin(Math.PI-a.angle),Math.cos(Math.PI-a.angle)),arrived:e})}function so(e,a,o){const i=(s,w)=>{const T=he(s,w,o);return T&&Math.hypot(T.x-e,T.y-a)<T.r?T.z:1/0},r=ut.map(s=>({...s,far:i([s.x,s.y,s.z],s.size*.51)}));r.push({far:Math.min(...[.6,1.5,2.4].map(s=>i([Q.x,Q.y,s],.72))),lift:!0}),zt.hidden||r.push({...Ze,far:i([Ze.x,Ze.y,Ze.z],Ze.reach),arrived:()=>zt.click()});const c=r.reduce((s,w)=>w.far<s.far?w:s);return c.far<1/0?c:null}function lo({turn:e,stand:a,arrived:o,lift:i}){if(i)return Jt();const r=u.view.angle,c=r+Math.atan2(Math.sin(e-r),Math.cos(e-r));P({x:a*Math.sin(e),y:a*Math.cos(e),face:c,arrived:o}),Y.matches&&o?.()}const Ma=1.5,Qt=t.querySelector(".enter-room"),za={},Ea=(e,a)=>za[e]??=a().finally(()=>{delete za[e]});function Ta(e){let a;const o=new Promise((i,r)=>{a=setTimeout(()=>r(Error("The rooms upstairs did not come in time")),3e4)});return Promise.race([co(e),o]).finally(()=>clearTimeout(a))}async function co(e){e>=10&&!se&&await Ea("gallery",async()=>{const a=await import("./upper.js?v=4690bdaa62");$.signal.aborted||(u.raise(a),se=a)}),no[e]&&!re[e]&&await Ea(e,async()=>{const a=await no[e](u,{time:()=>S,still:()=>V,here:()=>q&&l===e,sing:z,paint:()=>{V?le():Ue()},lookUp(o){V?Oe(o):ae=o},horizon:ao,space:ho,go:fo,rename(o,i){({play:ke,feed:Fe,sail:Qe,identify:Be})[o].textContent=i},say(o,i,r){Te(re[e].title,o,i),r&&(pe[2].append(Object.assign(document.createElement("span"),{className:"spoken",textContent:" "+r})),Ee.shown()||De(t.querySelector(".compass")))}});$.signal.aborted||(re[e]=a,_e[e]=a.seats)})}function fo({x:e,y:a,face:o},i){A||p?.between||N||(we&&(we={x:e,y:a}),yt(i(f,h,e,a),void 0,{face:dt(o),led:!0}))}function ho(){Tt(),Ee.reset();const{left:e,top:a,width:o,height:i}=x.getBoundingClientRect(),r=Math.min(720,o-(o>i?184:32)),c=(o-r)/2;let s=12,w=i-12;for(const be of t.querySelectorAll(".ways,.tools,.compass,.hud,.placard,.gallery-nav")){const Ae=be.getBoundingClientRect();!Ae.width||Ae.right-e<c||Ae.left-e>c+r||(Ae.top+Ae.bottom<2*a+i?s=Math.max(s,Ae.bottom-a):w=Math.min(w,Ae.top-a))}const T=Math.max(8,Math.min(30,(w-s)*.1-8)),W=s+T,O=Math.max(120,w-T-W);return{y:W,w:r,h:O,width:o,height:i}}const dt=e=>m+Math.atan2(Math.sin(e-m),Math.cos(e-m));function Aa(e){De(Qt),l=e,t.dispatchEvent(new CustomEvent("floor",{detail:e})),fa()}const Ra=e=>queueMicrotask(()=>z(e));function Jt(){if(N||p?.aboard)return;const e=l<0,a=de={told:!se},o=e?Q.stand:8.45,[i,r]=pa(0,o),c=e?Q.turn:Q.turn+Math.PI;a.told?Te("The lift","On its way","It will be here in a moment."):e&&we&&Xe(),Ta(10).then(()=>{if(!q||N||de!==a)return;if(me(),Y.matches)return A?qe(()=>bt(e)):bt(e);const s=()=>{j={x:i,y:r},te({x:Q.x,y:Q.y,eye:it,face:dt(c),aboard:!0},()=>Fa(e))};e?P({x:i,y:r,face:dt(c),arrived:s}):yt(se.upperWay(f,h,i,r),s,{face:dt(c)})}).catch(()=>{!q||de!==a||(de=null,Te("The lift","It is not running","The gallery did not load. Check the connection, then try again."))})}function Fa(e){N={up:e,t:0,rate:1,rung:!1},e&&Aa(10),De(Qt),Qt.hidden=!0,Ra("lift"),Te("The lift",e?"Going up":"Going down",e?"To minds and machines. Tap to go faster.":"To the hall. Tap to go faster."),Ue()}function mo(e){N.t+=e*N.rate;const{hoist:a,ground:o,inward:i,done:r}=wa(N.up,N.t);if(u.hoist.splice(0,3,...a),K=o,!N.turned){const c=dt(Q.turn+(i?Math.PI:0));m+=(c-m)*(1-Math.exp(-e*N.rate/.75))}!N.rung&&N.t>1.1+8.5&&(N.rung=!0,Ra("arrive")),r&&uo()}function uo(){const{up:e}=N,[a,o]=pa(0,e?8.2:Q.stand-.3);bt(e,!0),[f,h]=[Q.x,Q.y],te({x:a,y:o,eye:it,face:e?dt(Q.turn+Ma):m,slow:.6},()=>{})}function bt(e,a){N=null,e&&t.dispatchEvent(new CustomEvent("landed",{detail:10})),u.hoist.splice(0,3,...wa(e,99).hoist),K=e?Q.up:0,e!==(l===10)?Aa(e?10:-1):pe.forEach((o,i)=>{o.textContent=wt[i]}),we=void 0,!a&&([f,h]=pa(0,e?8.2:Q.stand-.3),m=e?Q.turn+Ma:Q.turn+Math.PI,le())}const po=(e,a,o)=>se.portals.find(({turn:i,r})=>[.7,1.5,2.2].map(s=>he([r*Math.sin(i),r*Math.cos(i),K+s],.85,o)).some(s=>s&&Math.hypot(s.x-e,s.y-a)<s.r));function wo({turn:e,stand:a,room:o}){const i=()=>t.dispatchEvent(new CustomEvent("through",{detail:o}));if(Y.matches)return i();yt(se.upperWay(f,h,a*Math.sin(e),a*Math.cos(e)),i,{face:dt(e)})}const vo=(e,a,o)=>[.6,1.5,2.3].some(i=>{const r=he([Q.x,Q.y,K+i],.72,o);return r&&Math.hypot(r.x-e,r.y-a)<r.r});function xo(e,a,o){const i=po(e,a,o);if(i)wo(i);else if(vo(e,a,o))Jt();else if(!Ct(e,a,o))return yo(e,a,o);return!0}function yo(e,a,o){const i=He(e,a,o,K);if(!i||i.z>24)return!0;const r=Math.hypot(i.x,i.y),c=Math.max(7.6,Math.min(9.6,r));return r<6||r>11.5||!Ge(i.x*c/r,i.y*c/r)||yt(se.upperWay(f,h,i.x*c/r,i.y*c/r),void 0,{marked:!0}),!0}const bo=(e,a,o)=>re[l].tap(e,a,[u.view.x,u.view.y,u.view.eye],L(e,a,o),i=>go(i,o));function go(e,a){const o=u.view,i=e[0]-o.x,r=e[1]-o.y,c=i*Math.sin(o.angle)+r*Math.cos(o.angle);if(c<.2)return null;const s=(i*Math.cos(o.angle)-r*Math.sin(o.angle))*o.sx/c,w=(e[2]-o.eye)*o.sy/c+o.lift;return Math.abs(s)>1||Math.abs(w)>1?null:{x:(s+1)/2*a.width,y:(1-w)/2*a.height}}function ko(e,a,o){const i=He(e,a,o,0);if(!(!i||i.z>16))for(let r=1;r>.1;r-=.03){const c={x:f+(i.x-f)*r,y:h+(i.y-h)*r,marked:!0};if(Ge(c.x,c.y))return P(c)}}const Mo={3:(e,a,o,i)=>{const r=R(a,o,i);return r&&d(),r},6:(e,a,o,i)=>ft(e)||Ct(a,o,i),7:e=>xe(e),9:(e,a,o,i)=>G(a,o,i)||Ct(a,o,i),10:(e,a,o,i)=>xo(a,o,i)};function zo(e){const a=x.getBoundingClientRect(),o=e.clientX-a.left,i=e.clientY-a.top;if(N){N.rate=4;return}if(ka(o,i,a))return ro();if(re[l]?bo(o,i,a)||Ct(o,i,a):Mo[l]?.(e,o,i,a))return;if(Ie[l]&&!V){const{at:c,reach:s}=Ie[l],w=he(c,s,a);if(w&&Math.hypot(w.x-o,w.y-i)<w.r)return Et()}const r=l<0&&so(o,i,a);r?lo(r):ko(o,i,a)}function Eo(){const e=Ut(x.getBoundingClientRect());e.length&&e.every(a=>ht.has(a.key))&&(ht=new Set(ve?[ve.key]:[])),xt(e.find(a=>!ht.has(a.key))??e[0])}Be.onclick=()=>{if(et("identify"))return;if(l===7)return Eo();const e=u.poses(),a=x.getBoundingClientRect();for(let o=1;o<=Ft.length+mt.length;o++){const i=(at+o)%(Ft.length+mt.length),r=i-Ft.length,c=r>=0&&ct(r,a);if(c)return Ce(r,c);if(r>=0)continue;const s=St.slice(0,i).reduce((W,O)=>W+O,0);let w=-1,T=1/0;for(let W=s;W<s+St[i];W++){const O=ot(W,e,a),be=O&&Math.hypot(O.x-a.left-a.width/2,O.y-a.top-a.height/2);O&&be<T&&(T=be,w=W)}if(w>=0)return vt(w)}vt(-1),at=-1,Te("Species guide","No animals in view","Turn toward the glass, then press Identify again."),V&&le()};function To(){if(!we||p?.led||Math.hypot(f-we.x,h-we.y)<3)return;const e=u.poses(),a=x.getBoundingClientRect(),o=()=>{for(let i=0;i<qt[0][2]*8;i+=8)if(he([e[i],e[i+1],e[i+2]],.3,a))return!0};if(!(l===6?ve?ct(ve.bones,a):Pe>=0&&ot(Pe,e,a):ve&&(ve.key==="v0"?o():he(ve.at(),.3,a)))){if(l<0)return Xe();pe.forEach((i,r)=>{i.textContent=wt[r]}),we=ve=void 0,Pe=-1,u.choose(-1)}}function Tt(e){t.classList.remove("observing"),e?.type==="keydown"&&t.classList.toggle("by-foot",q&&e.target.tagName!=="SELECT"&&Object.hasOwn(ra,e.code)),clearTimeout(Se),q&&xa(l)&&(Se=setTimeout(function a(){b||[...ee.values()].some(o=>o.down)?Se=setTimeout(a,1e3):t.classList.add("observing")},5e3))}for(const e of["pointerdown","pointermove","pointerup","lostpointercapture","keydown","keyup","focusin","wheel"])t.addEventListener(e,Tt,{passive:!0,...g});let Sa=0,Ia,ea,ta,aa;function oa(){clearTimeout(Ia);const e=performance.now(),a=120-(e-Sa);if(a>0){Ia=setTimeout(()=>{q&&oa()},a);return}Sa=e;let o=0;if(l===6){const r=u.poses();for(const c of[0,2])for(let s=Ga[c]*8;s<(Ga[c]+St[c])*8;s+=8)o=Math.max(o,1-(Math.hypot(r[s]-f,r[s+1]-h,r[s+2]-X)-1.4)/3.6);o=Math.min(1,Math.max(0,o))**2}t.dispatchEvent(new CustomEvent("stand",{detail:[f,h,m,l,o,l===7?Si(f,h):"stone",u.waves.hour]}));const i=(r,c,s)=>(r-c>0&&r-c<3&&t.dispatchEvent(new CustomEvent("cue",{detail:s})),r);l===7?(ea=i(Math.floor(S/Ii),ea,"spout"),ta=i(to(S),ta,"frog"+kn(to(S)))):ea=ta=void 0,l===1?aa=vn(S).map(([r,c],s)=>i(c,aa?.[s],r)):aa=void 0}function Ao(){const e=ve?.at(),a=e&&he(e,.3,x.getBoundingClientRect());Ye.hidden=!a,a&&(Ye.style.transform="translate("+a.x.toFixed(1)+"px,"+a.y.toFixed(1)+"px)");const o=p?.marked&&he([p.x,p.y,K],.3,x.getBoundingClientRect());Z.hidden=!o,o&&(Z.style.transform="translate("+o.x.toFixed(1)+"px,"+o.y.toFixed(1)+"px) scale("+Math.min(2.4,2.6/o.z).toFixed(3)+")")}function La(){let e=-1;const a=Math.hypot(Ze.x-f,Ze.y-h);return!zt.hidden&&a<1.5&&((Ze.x-f)*Math.sin(m)+(Ze.y-h)*Math.cos(m))/a>.85&&(e="book"),ut.forEach(({x:o,y:i,r,stand:c},s)=>{const w=Math.hypot(o-f,i-h);w<r-c+.7&&((o-f)*Math.sin(m)+(i-h)*Math.cos(m))/w>.92&&(e=s)}),ia(Q.x,Q.y,2.5,.9)&&(e="lift"),e}let qa;const Ro=setInterval(()=>{q&&!_&&!document.hidden&&da(l)&&qa!==ma()&&le()},1e3);$.signal.addEventListener("abort",()=>clearInterval(Ro),{once:!0});function le(e=0,a=ca){if(q){cancelAnimationFrame(Ot),qa=da(l)&&ma();try{u(f,h,m,l,S,ee.size||b||_a(),e,pt(),fe,K+X)}catch(o){console.warn("Unable to draw the 3D galleries",o),a("draw");return}if(Ee.draw(l,f,h,m,xa(l)?Math.floor(S*8):0),To(),Ao(),tt(we?at:-1,Pe<0?0:u.poses()[Pe*8+5]),H(),oa(),Zt(),!(N||p?.between&&l===10||t.dataset.space!==String(l))){if(l===10)return E(Fo());l<0&&E(La())}}}function ia(e,a,o,i){const r=Math.hypot(e-f,a-h);return r<o&&((e-f)*Math.sin(m)+(a-h)*Math.cos(m))/r>i}function Fo(){if(ia(Q.x,Q.y,4.6,.9))return"lift";const e=se.portals.find(({turn:a,r:o})=>ia(o*Math.sin(a),o*Math.cos(a),2.6,.8));return e?"door "+e.room:-1}function Ge(e,a){return l===7?ei(e,a):l===6?hi(e,a):l===8?fn(e,a):l===9?Yi(e,a):l===10?se.upperPath(e,a):re[l]?re[l].path(e,a):l<0?hn(e,a):ti(l,e,a)}let Dt=0;function So(e){const a=t.querySelector(".quality");Dt=a.value==="uhd"&&e>1e3?Dt+1:0,!(Dt<2)&&(Dt=0,a.value="auto",a.dispatchEvent(new Event("change")),t.querySelector(".caption").textContent="UHD is too slow on this device. Quality is back on Auto.")}function Io(e){const a=new Map;for(const[o,i]of ee){const r=i.down?e:Math.min(e,i.remaining);a.set(i.action,Math.max(r,a.get(i.action)||0)),i.remaining-=e,!i.down&&i.remaining<=0&&ee.delete(o)}return a}function Lo(e,a){if(Y.matches||e<=0)return a;const o=1-Math.exp(-e/.075),i=r=>Math.abs(r)<.004?0:r;return oe=i(oe+(a.forward/e-oe)*o),ie=i(ie+(a.right/e-ie)*o),ye=i(ye+(a.turn/e-ye)*o),Re=i(Re+(a.nod/e-Re)*o),!b&&ne&&(m+=ne*e,ne*=Math.exp(-e/.2),Math.abs(ne)<.015&&(ne=0)),{forward:oe*e,right:ie*e,turn:ye*e,nod:Re*e}}function qo(e,{turn:a,nod:o}){m+=a*1.85,Oe(fe+o*1.3),ae!==null&&(Oe(Y.matches?ae:fe+(ae-fe)*(1-Math.exp(-e/.24))),Math.abs(ae-fe)<.004&&(Oe(ae),ae=null))}function _o(e,{forward:a,right:o}){const i=Math.max(1,Math.ceil(e/.04)),r=2.7/i*Math.min(1,e/(Math.hypot(a,o)||1)),c=r*(a*Math.sin(m)+o*Math.cos(m)),s=r*(a*Math.cos(m)-o*Math.sin(m));for(let w=0;w<i;w++)Ge(f+c,h)&&(f+=c),Ge(f,h+s)&&(h+=s)}function Uo(e){p?.between&&e.turn&&(p.face=void 0);const a=!p||p.between&&Math.hypot(p.x-f,p.y-h)<.02;A&&a&&(e.forward||e.right)&&qe()}function No(e){const a=(i,r)=>(e.get(i)||0)-(e.get(r)||0);e.size&&!p?.between&&(p=null);const o={forward:a("up","down"),right:a("d","a"),turn:a("right","left"),nod:a("sink","rise")};return o.nod&&(ae=null),Uo(o),(p?.between||A||N)&&(o.forward=o.right=0),N&&(e.size||b)&&(N.turned=!!(o.turn||b)),o}function na(e){if(_=0,!q||sa||!t.open||document.hidden)return;if(!ee.size&&!b&&e-J<12){_=requestAnimationFrame(na);return}const a=Math.max(0,Math.min(.15,(e-J)/1e3));So(e-J),J=e;const o=Io(a),i=Lo(a,No(o));qo(a,i),p&&Po(a),N&&mo(a),_o(a,i);const r=pt();r&&(S+=a),We(),le(a),q&&(o.size||r||_a())&&(_=requestAnimationFrame(na))}const _a=()=>!!(p||N||oe||ie||ye||ne||Re||ae!==null);function Oe(e){fe=Math.max(-.95,Math.min(.95,e));const a=Math.abs(fe)>.25;a!==(Ne.dataset.away==="true")&&(Ne.dataset.away=a,Ne.textContent=a?"Look ahead":"Look up")}Ne.onclick=()=>{ae=Ne.dataset.away==="true"?0:-.8,Ue()};function $o(e,a){if(a<=1e-6)return 0;const o=[f,h],i=Math.max(1,Math.ceil(e/.1)),r=(p.x-f)/a*e/i,c=(p.y-h)/a*e/i;for(let s=0;s<i;s++){const w=f+r,T=h+c;(p.between||Ge(w,h))&&(f=w),(p.between||Ge(f,T))&&(h=T)}return Math.hypot(f-o[0],h-o[1])}function Po(e){const a=Math.hypot(p.x-f,p.y-h);p.face!==void 0&&(m+=(p.face-m)*(1-Math.exp(-e/(p.slow??.28)))),p.between&&(X=p.eye+(p.low-p.eye)*(p.from?Math.min(1,a/p.from):0)),p.speed=Math.min((p.speed??0)+e*(p.between?3:7),p.between?1.3:2.7,p.passing?2.7:.25+a*2.6);const o=Math.min(a,p.speed*e);p.stuck=$o(o,a)<o*.3?p.stuck+e:0,!(p.face!==void 0&&Math.abs(p.face-m)>=.004)&&(a<(p.passing?.3:.02)||!p.between&&p.stuck>.25)&&Ua()}function Ua(){if(p.between)return Ke();const{arrived:e,speed:a}=p;p=null,e?.(a)}function Bo(){p&&!p.between&&(Ge(p.x,p.y)&&([f,h]=[p.x,p.y]),m=p.face??m),p&&Ua(),N&&bt(N.up),le()}function Ue(){_||(J=performance.now(),_=requestAnimationFrame(na))}function Ve(){N&&bt(N.up),p?.aboard&&Object.assign(p,j),p?.between&&(p.arrived=void 0,Ke()),ee.clear(),At(),b=p=ae=null,oe=ie=ye=ne=Re=0,cancelAnimationFrame(_),_=0,Tt()}const ra={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",KeyW:"up",KeyS:"down",KeyA:"a",KeyD:"d",PageUp:"rise",PageDown:"sink"};function Na(e){if(Object.hasOwn(ra,e.code)){if(e.type==="keyup")return Je(e.code);e.target.tagName==="SELECT"||!q||!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.preventDefault(),Me(e.code,ra[e.code]))}}t.addEventListener("keydown",Na,g),t.addEventListener("keyup",Na,g),window.addEventListener("blur",Ve,g);let sa=!1;function la(){rt(),q&&!_&&le()}document.addEventListener("visibilitychange",()=>{Ve(),document.hidden||la()},g),window.addEventListener("focus",la,g);const Gt=[...t.querySelectorAll("[data-walk]")];function At(){const e=new Set([...ee.values()].filter(a=>a.touch&&a.down).map(a=>a.action));for(const a of Gt)a.classList.toggle("touch-held",e.has(a.dataset.walk))}for(const e of Gt)e.onpointerdown=a=>{a.button!==0||!q||(e.setPointerCapture(a.pointerId),Me(a.pointerId,e.dataset.walk),a.pointerType==="touch"&&(ee.get(a.pointerId).touch=!0,At()))},e.onpointermove=a=>{const o=ee.get(a.pointerId);if(!o?.touch||!o.down)return;const i=document.elementFromPoint(a.clientX,a.clientY)?.closest("[data-walk]"),r=Gt.includes(i)?i.dataset.walk:null;r!==o.action&&((r==="up"||r==="down")&&me(),o.action=r,o.remaining=0,At())},e.onpointerup=a=>{Je(a.pointerId),At()},e.onpointercancel=e.onlostpointercapture=a=>{ee.get(a.pointerId)?.down&&ee.delete(a.pointerId),At()},e.onclick=a=>{a.detail||!q||(Me(e,e.dataset.walk),Je(e))};const $a=e=>e.pointerType==="touch"?10:6;x.onpointerdown=e=>{b||e.button!==0||(x.setPointerCapture(e.pointerId),ne=0,ae=null,b={id:e.pointerId,x:e.clientX,y:e.clientY,stamp:e.timeStamp,rate:0,from:[e.clientX,e.clientY],turned:!1,tilted:!1})},x.onpointerup=e=>{const a=Math.abs(e.clientX-b?.from[0]);if(b?.id===e.pointerId){if(!b.turned&&!b.tilted&&a<$a(e))return zo(e);fe&&Math.abs(fe)<.1&&(ae=0),!Y.matches&&b.turned&&e.timeStamp-b.stamp<60&&(ne=Math.max(-2.6,Math.min(2.6,b.rate)))}},x.onpointermove=e=>{if(!b&&e.pointerType==="mouse"){const i=x.getBoundingClientRect();x.style.cursor=ka(e.clientX-i.left,e.clientY-i.top,i)?"pointer":""}if(b?.id!==e.pointerId)return;Math.abs(e.clientX-b.from[0])>=$a(e)&&(b.turned=!0),!b.tilted&&Math.abs(e.clientY-b.from[1])>=24&&(b.tilted=!0,b.y=e.clientY),b.tilted&&(Oe(fe-(e.clientY-b.y)*2/x.clientHeight),b.y=e.clientY);const a=(b.x-e.clientX)*3/x.clientWidth,o=Math.max(1,e.timeStamp-b.stamp)/1e3;m+=a,b.turned&&p&&(p.face=void 0),b.rate+=(a/o-b.rate)*Math.min(1,o/.05),b.stamp=e.timeStamp,b.x=e.clientX,Ue()},x.onlostpointercapture=e=>{b?.id===e.pointerId&&(b=null,Ue())},x.addEventListener("webglcontextlost",()=>ca("lost"),g),t.querySelector(".quality").addEventListener("change",()=>le(),g);let Ot;const Pa=new ResizeObserver(()=>{let e=!0;const a=o=>{e=!1,Ot=requestAnimationFrame(()=>ca(o))};le(0,a),q&&e&&re[l]?.reshaped()&&le(0,a)});Pa.observe(x);function Ba(){q=!1,cancelAnimationFrame(Ot),Ve(),$.abort(),Pa.disconnect(),Ee.remove(),tt.remove(),Ye.remove(),Z.remove(),x.remove();for(const e of[ue,Fe,ke,Qe,Ne,$e,Be,...Gt])e.onclick=e.onpointerdown=e.onpointermove=e.onpointerup=null,e.onpointercancel=e.onlostpointercapture=null;u.close()}function ca(e){D(e),Ba()}x.hidden=!0,t.prepend(x,Z);function fa(){ue.hidden=l<0;const e=re[l]?.buttons;Be.hidden=e?!e.identify:l!==6&&l!==7,Be.textContent=e?.identify?.[0]??"Identify",e?Be.removeAttribute("aria-label"):Be.setAttribute("aria-label",l===7?"Identify the next thing in view":"Identify the next species"),ve=we=void 0,wt=pe.map(a=>a.textContent),ht.clear(),at=Pe=-1,u.choose(-1),u.begin(null),ze=null,Ie[l]&&(ke.textContent=Ie[l].label),l===9&&(ke.textContent="Use the computer"),e?.play&&(ke.textContent=e.play[0]),Fe.textContent=e?.feed?.[0]??(l===9?"Touch the water":"Feed the koi"),Qe.textContent=e?.sail?.[0]??"Use the computer",x.setAttribute("aria-label",l<0?"Rotunda":t.querySelector("strong").textContent),rt()}return{dispose:Ba,prepare:Ta,takeLift:Jt,diagram:()=>re[l]?.diagram?.(),backUpstairs(){const{turn:e,stand:a}=se.portals.find(o=>o.room===l);Ve(),A=null,X=it,[f,h,m]=[a*Math.sin(e),a*Math.cos(e),e+Math.PI],u.hoist.splice(0,3,...wa(!0,99).hoist),K=Q.up,Oe(0),Ee.reset(),l=10,fa(),le(),q&&!Y.matches&&x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),Tt()},hold(e){sa!==e&&(sa=e,e?(me(),Ve()):la())},enter(e,a,o){N=de=null,Ve(),A=null,X=it,Ee.reset(),l=o,K=0,u.hoist.splice(0,3,0,1,0),fa();const{turn:i,stand:r}=ut[e];m=i,f=a?r*Math.sin(m):0,h=a?r*Math.cos(m):0;const c=re[l]?.stop??(l===6?fi:-4.4);l>=0&&(f=m=0,h=Y.matches?c:-5.8),Oe(0),Ne.hidden=!1,q=!0,rt(),x.hidden=!1,re[l]?.enter(V),l===10&&([f,h,m]=[Q.x,Q.y,Q.turn]),l===10&&Y.matches?bt(!0):l===10&&Fa(!0),le(),q&&!Y.matches&&(x.animate([{opacity:0},{opacity:1}],{duration:520,easing:"cubic-bezier(.3,0,.2,1)"}),l>=0&&l!==10&&P({x:0,y:c})),Tt()},exit(){tt(-1,0),ue.hidden=Be.hidden=Fe.hidden=ke.hidden=Qe.hidden=Ne.hidden=Ye.hidden=Z.hidden=!0,clearTimeout(Se),t.classList.remove("observing","by-foot"),q=!1,N=de=null,cancelAnimationFrame(Ot),Ve(),A=null,X=it,$e.hidden=!0,t.classList.remove("seated"),x.hidden=!0,u.rest()}}}
