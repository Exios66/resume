import{librarySource as i,made as o}from"./materials.js?v=66b1ed66d4";import{faces as r}from"./surfaces.js?v=6ae514c871";import{door as a}from"./landmarks.js?v=71885a66bd";export const grainUnit=5,inThePassage=(t,e)=>`(${e}.y<${(a.at(t)-.02).toFixed(3)} && abs(${e}.x)<${(a.half+.12).toFixed(2)} && ${e}.z<${(a.spring+a.half+.12).toFixed(2)})`,masonry=(t,e=.36)=>`
#define SMOOTH_GRAIN
#define HONED
#define NO_GRILLE
#define hall ${t}
uniform sampler2D grains;
${r}
${i}
bool isStone(int material) { return material>=${o("verde")}; }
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
  const float front=${a.at(t).toFixed(3)};
  if (!${inThePassage(t,"at")}) return rgb;
  vec3 to=vec3(0.,front-.6,1.5)-at;
  float far=dot(to,to);
  return rgb*${(.61*e).toFixed(3)}+base*vec3(1.,.84,.68)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*${e.toFixed(2)}/(1.6+far);
}
`;
