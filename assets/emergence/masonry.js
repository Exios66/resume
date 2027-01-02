// The museum's own stone and bronze for the rooms upstairs, whose meshes have shaders of their own (dome.js, glasshouse.js). walk.js
// shades the same doorway in the rooms downstairs; here the grain is read smoothly, which costs less.
import { librarySource, made } from "./materials.js";
import { faces } from "./surfaces.js";
import { door } from "./landmarks.js";

export const grainUnit = 5;
// In a shader: whether a place lies in the passage of a room's door. It begins behind the face of the stone, not at it, where rounding
// would choose between the two, and ends at its own walls: the room's wall beside it and the beam over it stand as far back.
export const inThePassage = (room, at) => `(${at}.y<${(door.at(room)-.02).toFixed(3)} && abs(${at}.x)<${(door.half+.12).toFixed(2)} && ${at}.z<${(door.spring+door.half+.12).toFixed(2)})`;
// Spliced into a fragment shader. masoned() gives the colour of a library material at a place and tilts the normal by its relief.
// wide: how much of the face one pixel covers, in metres. lit: how much of the doors' light the passage gets, which is never to outshine the room.
export const masonry = (room, lit = .36) => `
#define SMOOTH_GRAIN
#define HONED
#define NO_GRILLE
#define hall ${room}
uniform sampler2D grains;
${faces}
${librarySource}
bool isStone(int material) { return material>=${made("verde")}; }
vec3 masoned(int material, vec3 at, float wide, inout vec3 n) {
  vec3 side=abs(n);
  vec2 q=side.z>.7 ? at.xy : side.x>side.y ? at.yz : at.xz;
  int id=(material-256)&15;
  vec3 base=quarried(id,(material-256)>>4,q,side,wide,n);
  // By lamplight the beds of the travertine would look like the grain of a plank (cellar.js).
  return id==IVORY ? mix(base,vec3(.800,.680,.535),.62) : base;
}
// The passage is dim, so that the eye goes out to the room, and is lit by the glazed doors behind the visitor.
vec3 passaged(vec3 rgb, vec3 base, vec3 at, vec3 n) {
  const float front=${door.at(room).toFixed(3)};
  if (!${inThePassage(room,"at")}) return rgb;
  vec3 to=vec3(0.,front-.6,1.5)-at;
  float far=dot(to,to);
  return rgb*${(.61*lit).toFixed(3)}+base*vec3(1.,.84,.68)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*${lit.toFixed(2)}/(1.6+far);
}
`;
