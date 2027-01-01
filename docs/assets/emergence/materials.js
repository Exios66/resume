export const palette=[["brass",[.95,.58,.21]],["pale stone",[.88,.78,.68]],["lapis",[.12,.16,.255]],["malachite",[.07,.38,.37]],["cool light",[.56,1,1]],["warm light",[1,.86,.5]],["sky or mural",[0,0,0]],["dial",[0,0,0]],["rose light",[1,.35,.65]],["sea beyond glass",[0,0,0]],["slate",[.42,.57,.72]],["water",[.04,.4,.53]],["timber",[.47,.25,.145]],["blush",[1,.55,.66]],["leaf",[.21,.58,.29]],["new leaf",[.42,.73,.43]],["kelp's shadow",[0,0,0]],["violet",[.6,.42,.9]],["ivory",[.97,.92,.82]],["vermilion",[.78,.16,.1]],["ultramarine",[.2,.36,.92]],["bottle green",[.09,.36,.2]],["gravel",[.52,.47,.4]],["moss",[.16,.32,.13]],["glass",[.62,.85,.9]],["petals in the air",[0,0,0]],["lit window",[1,.74,.38]],["amber",[1,.5,.1]],["white paint",[.96,.95,.92]],["steel",[.4,.41,.42]],["red pine",[.72,.16,.08]],["blossom",[1,.7,.79]],["maple",[.72,.16,.08]],["bamboo",[.56,.62,.27]],["paper",[.95,.88,.76]],["seal",[1,.7,.3]],["walnut",[.3,.165,.09]]].map(([e,t])=>({name:e,colour:t})),library={verde:{colour:[.045,.2,.145],vein:[.66,.86,.7],scale:1.9,sheen:[52,.42],relief:.1,metal:!1},ivory:{colour:[.89,.735,.56],vein:[.52,.37,.23],scale:1.3,sheen:[20,.16],relief:.34,metal:!1},bronze:{colour:[.64,.4,.19],vein:[.2,.4,.34],scale:.95,sheen:[36,.55],relief:.16,metal:!0},grille:{colour:[.64,.4,.19],vein:[.01,.016,.024],scale:.8,sheen:[36,.4],relief:.9,metal:!0}};const a=Object.keys(library),s=256,n=10;export function made(e,t=0){const r=a.indexOf(e);if(r<0)throw new Error("No such material: "+e);return s+r+16*((t%n+n)%n)}export const isMade=e=>e>=s;const d=e=>{const t=String(+e.toFixed(4));return t.includes(".")?t:t+"."},i=e=>"vec"+e.length+"("+e.map(d).join(",")+")",o=(e,t,r)=>`const ${e} ${t}[${r.length}]=${e}[${r.length}](${r.join(",")});`;export const paletteSource=o("vec3","palette",palette.map(({colour:e})=>i(e))),librarySource=`
${o("vec3","grounds",a.map(e=>i(library[e].colour)))}
${o("vec3","veins",a.map(e=>i(library[e].vein)))}
// Tiles of grain to the metre, the two halves of the sheen, and the relief.
${o("vec4","finishes",a.map(e=>{const{scale:t,sheen:r,relief:l}=library[e];return i([1/t,...r,l])}))}
${o("bool","metals",a.map(e=>library[e].metal))}
const int VERDE=${a.indexOf("verde")}, IVORY=${a.indexOf("ivory")}, BRONZE=${a.indexOf("bronze")}, GRILLE=${a.indexOf("grille")};
uniform sampler2D grown;
// The colour of a library material at p, a place on its face in metres. Tilts n by its relief.
vec3 quarried(int id, int cut, vec2 p, vec3 side, float wide, inout vec3 n) {
  vec4 how=finishes[id];
  float turn=float(cut)*.314159, c=cos(turn), s=sin(turn);
  mat2 sawn=mat2(c,-s,s,c);
  // Each block comes from another part of the quarry. Its grain is read in the same 11 mm steps as the older stone.
  vec2 q=sawn*p+vec2(3.71,1.93)*float(cut), texel=floor(q*88.)/88.*how.x, right=sawn*dFdx(p)*how.x, down=sawn*dFdy(p)*how.x;
  vec3 base=grounds[id], vein=veins[id];
  if (id==GRILLE) {
    // Pierced bronze. The pattern is grown, not drawn (skins.js): each cell backs its neighbours and holds back those
    // a little farther off. It is the rule behind the maze of a brain coral. Far away it settles into its own mean.
    float solid=texture(grown,p*how.x).b, e=max(fwidth(solid),.02), far=smoothstep(.006,.030,wide);
    float metal=mix(smoothstep(.5-e,.5+e,solid),.52,far);
    vec2 tilt=vec2(texture(grown,p*how.x+vec2(.012,0.)).b,texture(grown,p*how.x+vec2(0.,.012)).b)-solid;
    vec3 a, b;
    faceAxes(side,a,b);
    n=normalize(n-(a*tilt.x+b*tilt.y)*how.w*(1.-far));
    return mix(vein,base*(.72+.45*textureGrad(grains,texel,right,down).r),metal);
  }
#if hall>=0
  if (id==IVORY) {
    // In a room, where the world itself takes most of the time, one reading of the grain gives the beds and the
    // holes, and the stone is honed smooth.
    vec2 bed=vec2(.33,1.5);
    vec4 laid=textureGrad(grains,texel*bed,right*bed,down*bed);
    base*=.89+.20*laid.r;
    return mix(base,vein,smoothstep(.70,.92,laid.b)*smoothstep(.35,.75,laid.r)*.55);
  }
#endif
  vec4 grain=textureGrad(grains,texel,right,down), broad=id==IVORY ? vec4(0.) : textureGrad(grains,texel*.37+.3,right*.37,down*.37);
  if (id==VERDE) {
    // Serpentine: dark cloud on cloud, and pale veins at two scales that break and join.
    base*=.55+.95*broad.r*(.6+.4*grain.g);
    base=mix(base,vein,clamp(broad.a*1.05+grain.a*.35*broad.g,0.,1.)*.72);
    n=relief(n,side,q,how.x,vec4(0.,0.,.2,.8),how.w,wide);
  } else if (id==IVORY) {
    // Travertine lies in beds, and water has left rows of small holes along them, filled and honed.
    vec2 bed=vec2(.22,1.);
    float layer=textureGrad(grains,texel*bed,right*bed,down*bed).r, hole=textureGrad(grains,texel*bed*2.3+.4,right*bed*2.3,down*bed*2.3).b;
    base*=.86+.20*layer+.06*grain.b;
    base=mix(base,vein,smoothstep(.70,.92,hole)*smoothstep(.35,.75,layer)*.55);
    n=relief(n,side,q,how.x,vec4(.2,0.,.5,.3),how.w,wide);
  } else {
    // Bronze: brushed, bright where hands and cloths reach, and green where they do not.
    float worn=broad.r, damp=smoothstep(.56,.86,broad.g*.7+grain.r*.4);
    base*=.70+.42*worn+.10*grain.b;
    base=mix(base,vein,damp*.42);
    n=relief(n,side,q,how.x,vec4(0.,.2,.8,0.),how.w,wide);
  }
  return base;
}`;
