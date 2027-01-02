// The Lattice's floor: squares in two marbles, the grid that the room's ant walks on. It is one floor from the sill of the
// doorway to the far end and from wall to wall. The mesh is flat; each tile's stone, edges and joints are worked out in the shader.

// pitch: from tile to tile. across, along: how many there are. half: how far it is to a wall. from: where the first row begins.
// level: how high they lie. Metres.
export const tiles = { pitch:.3875, across:13, along:36, half:2.56, from:-6.95, level:.0135 };
export const tilesEnd = tiles.from+tiles.pitch*tiles.along;
// wall: how far south the floor goes beside the sill. foot: how far the sill runs to either side.
export function chequer({ quad }, { wall, foot }) {
  const { half, from, level } = tiles, flat = (x, u, y, v) => quad([x,y,level],[u,y,level],[u,v,level],[x,v,level],2);
  flat(-half,half,from,tilesEnd);
  flat(-half,-foot,wall,from); flat(foot,half,wall,from);
}
const n = v => { const text = String(+v.toFixed(5)); return text.includes(".") ? text : text+"."; };
export const tilesSource = `
// The colour of the floor at a place. n: tilted by the chamfers. sheen: how tight and how strong its highlight is. metal: on the brass.
vec3 chequered(vec2 at, float wide, inout vec3 n, out vec2 sheen, out bool metal) {
  const float pitch=${n(tiles.pitch)}, reach=${n(tiles.pitch*tiles.across/2)};
  vec2 grid=vec2(at.x+reach,at.y-(${n(tiles.from)}))/pitch, cell=floor(grid), f=(grid-cell-.5)*pitch;
  // Beside the last tiles runs a band of the dark stone.
  bool band=abs(at.x)>reach;
  float pale=band ? 0. : mod(cell.x+cell.y,2.);
  // Every tile is sawn from a piece of its own, turned its own way, and a little lighter or darker than the next.
  vec3 own=fract(sin(vec3(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9))))*43758.5453);
  float turn=floor(own.z*4.)*1.570796+.35*(own.x-.5), c=cos(turn), s=sin(turn);
  mat2 sawn=mat2(c,-s,s,c);
  vec2 q=sawn*f+own.xy*9., right=sawn*dFdx(at), down=sawn*dFdy(at);
  vec4 broad=textureGrad(grains,q*.62,right*.62,down*.62), fine=textureGrad(grains,q*1.9+.37,right*1.9,down*1.9);
  float vein=clamp(broad.a*1.15+fine.a*.45*broad.g,0.,1.), cloud=broad.r*.65+fine.r*.35;
  vec3 stone=pale>.5
    // Ivory marble: warm clouds, and veins of taupe and gold.
    ? mix(vec3(.690,.600,.490)*(.76+.36*cloud),mix(vec3(.20,.145,.10),vec3(.40,.24,.10),fine.g),vein*.74)
    // Night-blue marble: deep clouds, and veins of pale blue with a little gold.
    : mix(vec3(.050,.070,.150)*(.50+1.05*cloud),mix(vec3(.36,.44,.60),vec3(.66,.49,.27),fine.g*.8),vein*.46);
  stone*=.93+.14*own.y;
  // The veins stand a hair proud of a polish that is not quite even.
  vec2 lie=vec2(fine.r-.5,fine.b-.5)*.020*(1.-smoothstep(.004,.02,wide));
  n=normalize(n+vec3(lie,0.));
  sheen=vec2(70.,.46); metal=false;
  if (band) f=vec2(0.,f.y);
  vec2 off=pitch*.5-abs(f);
  float edge=band ? min(off.y+1.,abs(at.x)-reach) : min(off.x,off.y);
  // A chamfer of six millimetres, which catches the light along one side, and a hairline of brass set in the joint.
  float cut=(1.-smoothstep(.0035,.0095,edge))*(1.-smoothstep(.003,.012,wide));
  vec2 out_=off.x<off.y || band ? vec2(sign(band ? -at.x : f.x),0.) : vec2(0.,sign(f.y));
  n=normalize(n+vec3(out_*.42*cut,0.));
  stone*=1.-.30*cut;
  float line=(1.-smoothstep(.0032-.5*wide,.0032+.5*wide,edge))*min(1.,.0064/max(wide,.0001));
  metal=line>.5;
  if (metal) sheen=vec2(48.,.82);
  return mix(stone,vec3(.95,.58,.21)*(.80+.25*fine.r),line);
}`;
