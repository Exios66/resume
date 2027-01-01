// Every room of the museum has an address of its own, such as emergence.html#museum/mailroom, so a link can lead
// straight to it. The number is the room's in rooms.js.
const names = ["twin-orbits","flight-deck","axon-grove","tide-hall","spiral-pavilion","lattice","aquarium","garden","mailroom","wave-room","gallery","planetarium","mirrors"];
// The other words someone may write for a room: its project, its study, or what the museum calls it.
const also = {
  lorenz:0, "eternal-return":0, aeroglobe:1, neuron:2, "between-bursts":2, "wave-laboratory":3, "wave-lab":3, rossler:4, "a-fold-in-time":4, "langtons-ant":5, "the-lattice":5,
  "grand-aquarium":6, "glass-garden":7, "digital-mailroom":8, "sorting-hall":8, waves:9, upstairs:10, "the-gallery":10, "neuron-atlas":11, "hall-of-mirrors":12, "digital-twin":12, "psychometric-digital-twin":12
};

// The end of a room's address. The hall, and the walk through it, have the museum's own.
export const addressOf = room => "#museum"+(names[room] ? "/"+names[room] : "");

// The room an address leads to: -1 for the hall, or for a room nobody knows, and undefined if it is not the museum's.
export function roomAt(hash) {
  const [, name] = /^#museum(?:\/([^/]*))?\/?$/i.exec(hash) ?? [undefined, null];
  if (name === null) return undefined;
  const asked = (name ?? "").toLowerCase();
  return names.includes(asked) ? names.indexOf(asked) : Object.hasOwn(also,asked) ? also[asked] : -1;
}
