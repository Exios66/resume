// The rotunda's ceiling: a painted night over the hall. The room's mesh ends in a flat lid; a sight line is
// followed through it to the dome above, so the vault turns and deepens as a visitor walks under it.
// Over each way out stands its own constellation, and the moon's four faces fill the panels between.
const { sin, cos, PI } = Math;
const tau = PI*2, spiral = (n,f) => Array.from({ length:n },(_,i) => f(i/(n-1)));

// Each figure is one or more strokes of [across, up], within about a metre of its middle.
const figures = {
  butterfly: [spiral(13,t => { const a = t*tau; return [sin(a)*1.05,.55*sin(2*a)+.12*cos(a)]; })],
  aircraft: [[[0,.95],[.10,.35],[1.05,-.15],[.12,-.05],[.08,-.62],[.40,-.90],[0,-.78],[-.40,-.90],[-.08,-.62],[-.12,-.05],[-1.05,-.15],[-.10,.35],[0,.95]]],
  neuron: [[[-1.05,.72],[-.55,.30],[-.12,.10],[.35,-.12],[.80,-.10],[1.12,.30]],[[-.98,-.35],[-.50,-.12],[-.12,.10],[-.30,.85]],[[.80,-.10],[1.10,-.55]]],
  koi: [[[-1.0,.42],[-.62,.02],[-.18,.34],[.40,.34],[.95,.02],[.42,-.26],[-.16,-.22],[-.62,.02],[-1.0,-.42]],[[.12,.34],[-.08,.72]]],
  wave: [[[-1.1,-.45],[-.72,-.20],[-.30,.42],[.22,.70],[.62,.42],[.42,.08],[.16,.28]],[[-.42,-.52],[0,-.30],[.42,-.52],[.80,-.30],[1.1,-.45]]],
  spiral: [spiral(13,t => { const a = t*tau*1.75, r = .10+.92*t; return [r*sin(a),r*cos(a)*.85]; })],
  letter: [[[-.85,.55],[.85,.55],[.85,-.55],[-.85,-.55],[-.85,.55],[0,-.06],[.85,.55]]],
  ant: [[[-1.0,.0],[-.55,.24],[-.18,.05],[.18,.05],[.52,.26],[.92,.02]],[[-.30,.62],[-.12,.05],[-.40,-.62]],[[.02,.70],[.0,.05],[.04,-.72]],[[.36,.66],[.14,.05],[.42,-.62]]]
};
// Twelve panels, clockwise from north. The four between the bays hold the moon.
const panels = ["butterfly",0,"aircraft","koi","neuron",0,"wave",0,"spiral","letter","ant",0];
const strokes = panels.map(name => name ? figures[name].flatMap(line => line.slice(1).map((to,i) => [...line[i],...to])) : []);
const flat = strokes.flat(), starts = strokes.map((_,k) => strokes.slice(0,k).reduce((n,s) => n+s.length,0));
export const constellations = panels.map((name,k) => ({ name, turn:k*tau/12, strokes:strokes[k] }));

const number = v => v.toFixed(3);
export const vault = `
const vec4 chart[${flat.length}] = vec4[${flat.length}](${flat.map(s => "vec4("+s.map(number).join(",")+")").join(",")});
const ivec2 charted[12] = ivec2[12](${strokes.map((s,k) => "ivec2("+starts[k]+","+s.length+")").join(",")});
// A scatter of stars on a grid; each keeps its own size, warmth and slow twinkle.
vec3 scatter(vec2 p, float dense, float wide) {
  vec2 cell=floor(p), q=fract(p)-.5;
  float own=hash(cell+17.3);
  if (own<1.-dense) return vec3(0.);
  vec2 at=(vec2(hash(cell+3.7),hash(cell+8.1))-.5)*.7;
  float size=.035+.09*hash(cell+5.5)*hash(cell+6.2)*2., near=length(q-at);
  float spark=(1.-smoothstep(size*.25,size+wide,near))*min(1.,size/(wide+.02));
  return mix(vec3(.62,.78,1.),vec3(1.,.86,.62),hash(cell+1.9))*spark*(.75+.25*sin(clockTime*(.5+own)+own*90.));
}
vec4 nightVault(vec3 at, vec3 ray) {
  // From the gallery upstairs the same night springs from the gallery's own wall.
  const vec3 wide=hall==10 ? vec3(10.4,10.4,4.9) : vec3(7.62,7.62,3.7);
  vec3 o=(at-vec3(0.,0.,hall==10 ? 12.02 : 8.75))/wide, d=ray/wide;
  float b=dot(o,d), a=dot(d,d), t=(-b+sqrt(max(0.,b*b-a*(dot(o,o)-1.))))/a;
  vec3 h=o+d*t;
  float out_=length(h.xy), low=atan(out_,max(1e-3,h.z)), az=atan(h.x,h.y), round_=out_*wide.x;
  // From deep blue at the crown to violet, and warm where the cove lamps shine up from the cornice.
  vec3 rgb=mix(vec3(.030,.050,.150),vec3(.115,.085,.255),smoothstep(.2,1.35,low));
  // The river of stars, in washes of blue, violet and rose, with dark lanes brushed through its middle.
  float course=h.x*.62+h.y*.78+.10*sin(h.y*5.)-.05, river=exp(-pow(abs(course)*3.2,2.));
  vec2 g=h.xy*3.1+4.;
  float wash=noise(g)*.50+noise(g*2.3+7.)*.27+noise(g*5.1+2.)*.15+noise(g*11.3)*.08;
  float lanes=smoothstep(.40,.66,noise(vec2(course*15.+wash*3.,(h.y*.62-h.x*.78)*3.4))*.6+wash*.5)*exp(-pow(abs(course)*7.,2.));
  float body=river*smoothstep(.22,.80,wash);
  rgb+=(mix(vec3(.085,.115,.270),vec3(.235,.125,.250),smoothstep(.42,.70,noise(g*.8+9.)))*body*1.35+vec3(.30,.22,.20)*body*body*exp(-pow(abs(course)*8.,2.))*.7)*(1.-.72*lanes);
  // An all but even grid over the whole vault, so that no star is drawn out of round near the cornice.
  vec2 sky=normalize(h.xy+1e-5)*low;
  float blur=max(max(fwidth(sky.x),fwidth(sky.y)),.002);
  rgb+=scatter(sky*11.,.30,blur*11.)*.95+scatter(sky*21.+31.,.34,blur*21.)*.55*(1.+river)+scatter(sky*43.+11.,.16+.30*river,blur*43.)*.40;
  // The engraver's chart beneath the paint: hours round it, circles of height, all in thin gold.
  float hour=abs(fract(az/6.283185*24.+.5)-.5)*6.283185/24.*round_, ringed_=abs(fract(low*6.366+.5)-.5)/6.366*4.3, hair=max(max(fwidth(h.x),fwidth(h.y))*wide.x,.004);
  rgb+=vec3(.55,.42,.24)*.15*max(1.-smoothstep(.004,.004+hair,hour),1.-smoothstep(.004,.004+hair,ringed_))*min(1.,.010/hair)*smoothstep(.30,.40,low);
  // The panel overhead: which figure, and where in it, in metres.
  float turn=az/6.283185*12., side=mod(turn+.5,12.);
  int panel=int(side)%12;
  float across=(fract(side)-.5)*6.283185/12.*round_;
  vec2 q=vec2(across,(1.13-low)*4.3);
  float line=1e3, star=1e3, thin=max(fwidth(q.y),.004);
  ivec2 run=charted[panel];
  if (run.y>0 && abs(q.y)<1.4) {
    for (int i=run.x;i<run.x+run.y;i++) {
      vec2 e=chart[i].zw-chart[i].xy, w=q-chart[i].xy;
      line=min(line,length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.)));
      star=min(star,min(length(w),length(q-chart[i].zw)));
    }
    rgb+=vec3(.96,.70,.36)*(1.-smoothstep(.0,.012+thin,line))*.62*smoothstep(.05,.11,star);
    rgb=mix(rgb,vec3(1.,.93,.78),(1.-smoothstep(.020,.048+thin,star)));
    rgb+=vec3(1.,.72,.38)*exp(-star*star*90.)*.34;
  } else if (run.y==0) {
    // A young moon, waxing, full and waning, from one empty panel to the next.
    float k=float(panel), side_=panel==11 ? -1. : 1.;
    float disc=length(q), full=panel==7 ? -1.5 : panel==1 ? .74 : 0.;
    float lit_=smoothstep(-.02,.02,side_*q.x-full*sqrt(max(0.,.1764-q.y*q.y)));
    float face=(1.-smoothstep(.42-thin,.42+thin,disc));
    rgb=mix(rgb,mix(vec3(.06,.075,.19),vec3(1.,.90,.70)*(.86+.16*noise(q*7.+k)),lit_),face);
    rgb+=vec3(1.,.74,.42)*((1.-smoothstep(.0,.018+thin,abs(disc-.50)))*.55+exp(-pow(max(0.,disc-.42)*5.,2.))*.14*(1.-face)*lit_);
  }
  // Gilded ribs between the panels, and three hoops that carry them.
  float rib=abs(abs(fract(side)-.5)-.5)*6.283185/12.*round_, wideRib=max(max(fwidth(h.x),fwidth(h.y))*wide.x,.004);
  float gold=(1.-smoothstep(.050-wideRib,.050+wideRib,rib))*smoothstep(.27,.30,low);
  float hoop=min(min(abs(low-.30),abs(low-.54)),abs(low-1.40))*4.3, wideHoop=max(fwidth(low)*4.3,.004);
  gold=max(gold,(1.-smoothstep(.040-wideHoop,.040+wideHoop,hoop)));
  // A row of studs under the last hoop, like the lamps of an old theatre.
  vec2 stud=vec2((fract(az/6.283185*96.)-.5)*6.283185/96.*round_,(low-1.47)*4.3);
  float bulb=(1.-smoothstep(.045,.075+wideHoop,length(stud)));
  vec3 leaf_=mix(vec3(.42,.22,.08),vec3(1.,.72,.34),.35+.45*(1.-smoothstep(0.,.05,min(rib,hoop)))+.2*noise(vec2(az*40.,low*30.)));
  rgb=mix(rgb,leaf_,gold);
  // An eclipse at the crown, over the pool.
  float crown=low*4.3;
  rgb=mix(rgb,vec3(.018,.022,.07),(1.-smoothstep(.58,.62,crown)));
  rgb+=vec3(1.,.80,.50)*(exp(-pow(abs(crown-.66)*9.,2.))+.35*(1.-smoothstep(.66,1.25,crown))*step(.62,crown)*(.6+.4*pow(abs(cos(az*12.)),3.)));
  rgb+=vec3(1.,.55,.24)*(exp(-(1.56-low)*5.5)*.42);
  rgb=mix(rgb,vec3(1.,.90,.66),bulb);
  return vec4(rgb,clamp(.06+.55*bulb+.30*(1.-smoothstep(.02,.05,star))+.35*(1.-smoothstep(.62,1.,crown))*step(.60,crown),0.,.8));
}`;
