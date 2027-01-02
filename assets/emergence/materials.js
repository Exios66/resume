// What the museum is built of: every material a mesh can name, in one place. A material's number is stored in the
// meshes, in rotunda.bin among them, so a number never changes its meaning and a new one goes at the end of its list.

// The first materials, by number: what each is, and its colour. Rooms light some of them in a way of their own (walk.js).
export const palette = [
  ["brass",[.95,.58,.21]], ["pale stone",[.88,.78,.68]], ["lapis",[.12,.16,.255]], ["malachite",[.07,.38,.37]],
  ["cool light",[.56,1,1]], ["warm light",[1,.86,.50]], ["sky or mural",[0,0,0]], ["dial",[0,0,0]], ["rose light",[1,.35,.65]],
  ["sea beyond glass",[0,0,0]], ["slate",[.42,.57,.72]], ["water",[.04,.40,.53]], ["timber",[.47,.25,.145]], ["blush",[1,.55,.66]],
  ["leaf",[.21,.58,.29]], ["new leaf",[.42,.73,.43]], ["kelp's shadow",[0,0,0]], ["violet",[.60,.42,.90]], ["ivory",[.97,.92,.82]],
  ["vermilion",[.78,.16,.10]], ["ultramarine",[.20,.36,.92]], ["bottle green",[.09,.36,.20]], ["gravel",[.52,.47,.40]],
  ["moss",[.16,.32,.13]], ["glass",[.62,.85,.90]], ["petals in the air",[0,0,0]], ["lit window",[1,.74,.38]], ["amber",[1,.50,.10]],
  ["white paint",[.96,.95,.92]], ["steel",[.40,.41,.42]], ["red pine",[.72,.16,.08]], ["blossom",[1,.70,.79]], ["maple",[.72,.16,.08]],
  ["bamboo",[.56,.62,.27]], ["paper",[.95,.88,.76]], ["seal",[1,.70,.30]], ["walnut",[.30,.165,.09]]
].map(([name,colour]) => ({ name, colour }));

// The library: stones and metals with a cut and a finish of their own. Their numbers start at 256, clear of the 32 the
// lift adds for each of its moving parts (lift.js), and count up in steps of one; 16 is added for each turn of the cut.
//   colour: the ground of it. vein: what runs through it. scale: how many metres one tile of the grain covers.
//   sheen: how tight its highlight is, and how strong. relief: how far the grain tilts the light. metal: whether it mirrors the room.
export const library = {
  verde:   { colour:[.045,.200,.145], vein:[.66,.86,.70], scale:1.9, sheen:[52,.42], relief:.10, metal:false },
  ivory:   { colour:[.890,.735,.560], vein:[.52,.37,.23], scale:1.3, sheen:[20,.16], relief:.34, metal:false },
  bronze:  { colour:[.640,.400,.190], vein:[.20,.40,.34], scale:.95, sheen:[36,.55], relief:.16, metal:true },
  grille:  { colour:[.640,.400,.190], vein:[.010,.016,.024], scale:.80, sheen:[36,.40], relief:.90, metal:true },
  gilt:    { colour:[1.00,.690,.270], vein:[.50,.29,.10], scale:.60, sheen:[44,.70], relief:.10, metal:true },
  copper:  { colour:[.270,.470,.400], vein:[.21,.13,.08], scale:2.4, sheen:[14,.10], relief:.22, metal:false },
  slate:   { colour:[.115,.118,.132], vein:[.30,.30,.33], scale:1.1, sheen:[30,.22], relief:.20, metal:false },
  glaze:   { colour:[.022,.048,.170], vein:[.16,.30,.55], scale:1.0, sheen:[90,.60], relief:.05, metal:false }
};
const names = Object.keys(library), first = 256, turns = 10;
// The number to build with. cut turns the grain by tenths of a half circle, as a mason turns a block before sawing it.
export function made(name, cut = 0) {
  const at = names.indexOf(name);
  if (at < 0) throw new Error("No such material: "+name);
  return first+at+16*((cut%turns+turns)%turns);
}
export const isMade = material => material >= first;

const number = v => { const text = String(+v.toFixed(4)); return text.includes(".") ? text : text+"."; };
const vec = values => "vec"+values.length+"("+values.map(number).join(",")+")";
const list = (type, name, values) => `const ${type} ${name}[${values.length}]=${type}[${values.length}](${values.join(",")});`;
export const paletteSource = list("vec3","palette",palette.map(({ colour }) => vec(colour)));
// Spliced into the shaders of the rooms that are built with the library, after the relief of surfaces.js.
export const librarySource = `
${list("vec3","grounds",names.map(k => vec(library[k].colour)))}
${list("vec3","veins",names.map(k => vec(library[k].vein)))}
// Tiles of grain to the metre, the two halves of the sheen, and the relief.
${list("vec4","finishes",names.map(k => { const { scale, sheen, relief } = library[k]; return vec([1/scale,...sheen,relief]); }))}
${list("bool","metals",names.map(k => library[k].metal))}
const int ${names.map((name,i) => name.toUpperCase()+"="+i).join(", ")};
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
