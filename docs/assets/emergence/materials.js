export const palette=[["brass",[.95,.58,.21]],["pale stone",[.88,.78,.68]],["lapis",[.12,.16,.255]],["malachite",[.07,.38,.37]],["cool light",[.56,1,1]],["warm light",[1,.86,.5]],["sky or mural",[0,0,0]],["dial",[0,0,0]],["rose light",[1,.35,.65]],["sea beyond glass",[0,0,0]],["slate",[.42,.57,.72]],["water",[.04,.4,.53]],["timber",[.47,.25,.145]],["blush",[1,.55,.66]],["leaf",[.21,.58,.29]],["new leaf",[.42,.73,.43]],["kelp's shadow",[0,0,0]],["violet",[.6,.42,.9]],["ivory",[.97,.92,.82]],["vermilion",[.78,.16,.1]],["ultramarine",[.2,.36,.92]],["bottle green",[.09,.36,.2]],["gravel",[.52,.47,.4]],["moss",[.16,.32,.13]],["glass",[.62,.85,.9]],["petals in the air",[0,0,0]],["lit window",[1,.74,.38]],["amber",[1,.5,.1]],["white paint",[.96,.95,.92]],["steel",[.4,.41,.42]],["red pine",[.72,.16,.08]],["blossom",[1,.7,.79]],["maple",[.72,.16,.08]],["bamboo",[.56,.62,.27]],["paper",[.95,.88,.76]],["seal",[1,.7,.3]],["walnut",[.3,.165,.09]]].map(([e,a])=>({name:e,colour:a})),library={verde:{colour:[.045,.2,.145],vein:[.66,.86,.7],scale:1.9,sheen:[52,.42],relief:.1,metal:!1},ivory:{colour:[.89,.735,.56],vein:[.52,.37,.23],scale:1.3,sheen:[20,.16],relief:.34,metal:!1},bronze:{colour:[.64,.4,.19],vein:[.2,.4,.34],scale:.95,sheen:[36,.55],relief:.16,metal:!0},grille:{colour:[.64,.4,.19],vein:[.01,.016,.024],scale:.8,sheen:[36,.4],relief:.9,metal:!0},gilt:{colour:[1,.69,.27],vein:[.5,.29,.1],scale:.6,sheen:[44,.7],relief:.1,metal:!0},copper:{colour:[.27,.47,.4],vein:[.21,.13,.08],scale:2.4,sheen:[14,.1],relief:.22,metal:!1},slate:{colour:[.115,.118,.132],vein:[.3,.3,.33],scale:1.1,sheen:[30,.22],relief:.2,metal:!1},glaze:{colour:[.022,.048,.17],vein:[.16,.3,.55],scale:1,sheen:[90,.6],relief:.05,metal:!1}};const r=Object.keys(library),n=256,s=10;export function made(e,a=0){const t=r.indexOf(e);if(t<0)throw new Error("No such material: "+e);return n+t+16*((a%s+s)%s)}export const isMade=e=>e>=n;const d=e=>{const a=String(+e.toFixed(4));return a.includes(".")?a:a+"."},i=e=>"vec"+e.length+"("+e.map(d).join(",")+")",o=(e,a,t)=>`const ${e} ${a}[${t.length}]=${e}[${t.length}](${t.join(",")});`;export const paletteSource=o("vec3","palette",palette.map(({colour:e})=>i(e))),librarySource=`
${o("vec3","grounds",r.map(e=>i(library[e].colour)))}
${o("vec3","veins",r.map(e=>i(library[e].vein)))}
// Tiles of grain to the metre, the two halves of the sheen, and the relief.
${o("vec4","finishes",r.map(e=>{const{scale:a,sheen:t,relief:l}=library[e];return i([1/a,...t,l])}))}
${o("bool","metals",r.map(e=>library[e].metal))}
const int ${r.map((e,a)=>e.toUpperCase()+"="+a).join(", ")};
uniform sampler2D grown;
// Where the grain is read smoothly, the card finds its own level of detail, which is many times cheaper without a graphics card.
#ifdef SMOOTH_GRAIN
#define grained(place,right,down) texture(grains,place)
#else
#define grained(place,right,down) textureGrad(grains,place,right,down)
#endif
// The colour of a library material at p, a place on its face in metres. Tilts n by its relief.
vec3 quarried(int id, int cut, vec2 p, vec3 side, float wide, inout vec3 n) {
  vec4 how=finishes[id];
  float turn=float(cut)*.314159, c=cos(turn), s=sin(turn);
  mat2 sawn=mat2(c,-s,s,c);
  // Each block comes from another part of the quarry. Indoors its grain is read in the same 11 mm steps as the older stone.
  vec2 q=sawn*p+vec2(3.71,1.93)*float(cut);
#ifdef SMOOTH_GRAIN
  vec2 texel=q*how.x;
#else
  vec2 texel=floor(q*88.)/88.*how.x;
#endif
  vec2 right=sawn*dFdx(p)*how.x, down=sawn*dFdy(p)*how.x;
  vec3 base=grounds[id], vein=veins[id];
#ifndef NO_GRILLE
  if (id==GRILLE) {
    // Pierced bronze. The pattern is grown, not drawn (skins.js): each cell backs its neighbours and holds back those
    // a little farther off. It is the rule behind the maze of a brain coral. Far away it settles into its own mean.
    float solid=texture(grown,p*how.x).b, e=max(fwidth(solid),.02), far=smoothstep(.006,.030,wide);
    float metal=mix(smoothstep(.5-e,.5+e,solid),.52,far);
    vec2 tilt=vec2(texture(grown,p*how.x+vec2(.012,0.)).b,texture(grown,p*how.x+vec2(0.,.012)).b)-solid;
    vec3 a, b;
    faceAxes(side,a,b);
    n=normalize(n-(a*tilt.x+b*tilt.y)*how.w*(1.-far));
    return mix(vein,base*(.72+.45*grained(texel,right,down).r),metal);
  }
#endif
#if hall>=0 && (!defined(SMOOTH_GRAIN) || defined(HONED))
  if (id==IVORY) {
    // In a room, where the world itself takes most of the time, one reading of the grain gives the beds and the
    // holes, and the stone is honed smooth.
    vec2 bed=vec2(.33,1.5);
    vec4 laid=grained(texel*bed,right*bed,down*bed);
    base*=.89+.20*laid.r;
    return mix(base,vein,smoothstep(.70,.92,laid.b)*smoothstep(.35,.75,laid.r)*.55);
  }
#endif
  vec4 grain=grained(texel,right,down), broad=grained(texel*.37+.3,right*.37,down*.37);
#ifdef SMOOTH_GRAIN
  // One more reading, stretched along the beds of travertine or down the runs of old copper.
  float sway=sin(q.x*2.1+sin(q.x*.83)*2.)*.018+.06*(broad.r-.5);
  float drawn=texture(grains,id==COPPER ? texel*vec2(6.,.35) : vec2(q.x*.007,(q.y+sway)*.297)).b;
#endif
  // Which parts of the grain stand up from the face.
  vec4 proud=vec4(0.,.2,.8,0.);
  if (id==VERDE) {
    // Serpentine: dark cloud on cloud, and pale veins at two scales that break and join.
    base*=.55+.95*broad.r*(.6+.4*grain.g);
    base=mix(base,vein,clamp(broad.a*1.05+grain.a*.35*broad.g,0.,1.)*.72);
    proud=vec4(0.,0.,.2,.8);
  } else if (id==IVORY) {
    // Travertine lies in beds, and water has left rows of small holes along them, filled and honed.
#ifdef SMOOTH_GRAIN
    // Close to, the beds are a hand's breadth apart, and the holes can be told one from the next.
    float near=1.-smoothstep(.004,.016,wide), bed=smoothstep(.22,.78,drawn), hole=texture(grains,vec2(q.x*.72,(q.y+sway)*2.34)).b;
    base*=(.97+.10*(broad.r-.5)+.06*grain.b)*(1.-.15*bed*(1.-.5*smoothstep(.02,.06,wide)));
    base*=1.-near*.24*smoothstep(.53,.74,hole)*smoothstep(.45,.8,bed);
#else
    vec2 bed=vec2(.22,1.);
    float layer=grained(texel*bed,right*bed,down*bed).r, hole=grained(texel*bed*2.3+.4,right*bed*2.3,down*bed*2.3).b;
    base*=.86+.20*layer+.06*grain.b;
    base=mix(base,vein,smoothstep(.70,.92,hole)*smoothstep(.35,.75,layer)*.55);
#endif
    proud=vec4(.2,0.,.5,.3);
  } else if (id==GILT) {
    // Leaf laid by hand over bronze, thin where the weather has worked at it.
    base=mix(base*(.86+.20*grain.b),vein,smoothstep(.72,.95,broad.r*.7+grain.g*.4)*.45);
    proud=vec4(.2,0.,.8,0.);
  } else if (id==COPPER) {
    // Copper a century old: green where rain has run down it, brown where it has not.
#ifdef SMOOTH_GRAIN
    float streak=smoothstep(.2,.8,drawn);
#else
    vec2 run=vec2(6.,.35);
    float streak=grained(texel*run,right*run,down*run).r;
#endif
    base*=.72+.52*streak;
    base=mix(base,vein,smoothstep(.60,.90,broad.g*.75+grain.b*.25)*.75);
    proud=vec4(.5,0.,.5,0.);
  } else if (id==SLATE) {
    base=mix(base*(.72+.55*broad.r),vein,grain.a*.35*broad.g);
    proud=vec4(.3,0.,.5,.2);
  } else if (id==GLAZE) {
    // Glass over a coloured ground: it pools darker in the middle of a tile and thins at the edges.
    base=mix(base*(.60+.80*broad.r),vein,.16*grain.g);
  } else {
    // Bronze: brushed, bright where hands and cloths reach, and green where they do not.
    float worn=broad.r, damp=smoothstep(.56,.86,broad.g*.7+grain.r*.4);
    base*=.70+.42*worn+.10*grain.b;
    base=mix(base,vein,damp*.42);
  }
#ifdef SMOOTH_GRAIN
  // The same tilt as relief() gives, from the grain that has been read already.
  vec2 e=vec2(1.5/256.,0.);
  vec2 slope=vec2(dot(texture(grains,texel+e),proud),dot(texture(grains,texel+e.yx),proud))-dot(grain,proud);
  vec3 across, upward;
  faceAxes(side,across,upward);
  n=normalize(n-(across*slope.x+upward*slope.y)*how.w*(1.-smoothstep(1.5,3.,wide*how.x*256.)));
#else
  n=relief(n,side,q,how.x,proud,how.w,wide);
#endif
  return base;
}`;
