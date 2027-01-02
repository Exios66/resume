import{librarySource as a,made as r}from"./materials.js?v=54bcc9dbd9";import{faces as i}from"./surfaces.js?v=6ae514c871";import{door as o}from"./landmarks.js?v=71885a66bd";export const grainUnit=5,masonry=(e,t=.36)=>`
#define SMOOTH_GRAIN
#define NO_GRILLE
#define hall ${e}
uniform sampler2D grains;
${i}
${a}
bool isStone(int material) { return material>=${r("verde")}; }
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
  const float front=${o.at(e).toFixed(3)};
  if (at.y>front-.02) return rgb;
  vec3 to=vec3(0.,front-.6,1.5)-at;
  float far=dot(to,to);
  return rgb*${(.61*t).toFixed(3)}+base*vec3(1.,.84,.68)*(.25+.75*max(0.,dot(n,to*inversesqrt(far))))*${t.toFixed(2)}/(1.6+far);
}
`;
