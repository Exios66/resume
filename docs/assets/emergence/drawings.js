// The line drawings in the gallery's arches, one over each bench: six ideas about minds and machines, drawn in gilt with
// a small light at each joint, as the constellations on the vault above them are. A drawing is given two pens. line goes
// through a list of points and dot lights one; both take metres across the panel from its middle and up from its sill.
// A panel has room for 1.4 to either side and from .15 up to about 1.5.
const { sin, cos, PI, abs } = Math;
const span = (n, from, to) => Array.from({ length:n },(_, i) => from+(to-from)*(n>1 ? i/(n-1) : .5));
const ring = (x, z, r, n = 18, from = 0, turn = 2*PI) => span(n+1,from,from+turn).map(a => [x+r*cos(a),z+r*sin(a)]);

export const drawings = {
  // A network of layers, each unit joined to all of the next.
  0({ line, dot }) {
    const layers = [3,5,5,2].map((n, i) => span(n,.82-(n-1)*.145,.82+(n-1)*.145).map(z => [-1.05+i*.70,z]));
    layers.slice(1).forEach((layer, i) => { for (const to of layer) for (const from of layers[i]) line([from,to],.4); });
    for (const at of layers.flat()) dot(at,1.3);
    for (const [x,z] of layers[0]) line([[x-.30,z],[x-.05,z]]);
    for (const [x,z] of layers[3]) line([[x+.05,z],[x+.30,z]]);
  },
  // Turing's machine: a head over an endless tape.
  2({ line, dot }) {
    for (const z of [.42,.74]) line([[-1.42,z],[1.42,z]]);
    for (const x of span(9,-1.28,1.28)) line([[x,.42],[x,.74]]);
    "1011 001".split("").forEach((mark, i) => {
      const x = -1.12+i*.32;
      if (mark==="1") line([[x,.50],[x,.66]]);
      if (mark==="0") line(ring(x,.58,.065,12));
    });
    line([[-.13,.98],[0,.80],[.13,.98]]);
    line([[-.34,.98],[.34,.98],[.34,1.38],[-.34,1.38],[-.34,.98]]); line(ring(0,1.18,.13)); dot([0,1.18],1.5);
    for (const s of [-1,1]) { line([[s*.50,1.18],[s*.92,1.18]]); line([[s*.80,1.25],[s*.92,1.18],[s*.80,1.11]]); }
  },
  // A punched card, the first memory of looms and of computers. Its holes are lights.
  4({ line, dot }) {
    line([[-1.02,1.42],[1.20,1.42],[1.20,.28],[-1.20,.28],[-1.20,1.22],[-1.02,1.42]]);
    const holes = ["100100100010","010010001001","001001010100","100010100010","010100001001"];
    holes.forEach((row, j) => [...row].forEach((hole, i) => {
      const x = -1.02+i*.185, z = 1.22-j*.185;
      if (hole==="1") dot([x,z],1.15);
      else line([[x,z-.035],[x,z+.035]],.6);
    }));
  },
  // The tree a machine looks through at chess, with the line it plays.
  6({ line, dot }) {
    const row = (n, wide, z) => span(n,-wide,wide).map(x => [x,z]);
    const rows = [row(1,0,1.44),row(3,.92,1.06),row(9,1.24,.66),row(27,1.36,.26)];
    rows.slice(1).forEach((below, i) => below.forEach((to, k) => line([rows[i][k/3|0],to],.45)));
    rows.slice(0,3).flat().forEach(at => dot(at,.8));
    const played = [rows[0][0],rows[1][1],rows[2][5],rows[3][15]];
    line(played,1.5); for (const at of played) dot(at,1.5);
  },
  // Logic: two numbers added, by gates.
  8({ line, dot }) {
    const and = (x, z) => line([[x+.02,z-.17],[x-.18,z-.17],[x-.18,z+.17],[x+.02,z+.17],...ring(x+.02,z,.17,10,PI/2,-PI).slice(1)]);
    const or = (x, z) => {
      const side = s => span(9,0,1).map(t => [x-.20+.42*t,z+s*.18*(1-t*t)]);
      line([...side(1),...side(-1).reverse()]);
      for (const back of [-.20,-.27]) line(span(7,-1,1).map(t => [x+back+.07*(1-t*t),z+t*.18]));
    };
    or(.28,1.16); and(.28,.52);
    for (const [z, fork, to] of [[1.25,-.62,.61],[1.07,-.36,.43]]) {
      line([[-1.28,z],[.08,z]]); line([[fork,z],[fork,to],[.10,to]]);
      dot([fork,z],1); dot([-1.30,z],1.3);
    }
    for (const [x, z] of [[.50,1.16],[.47,.52]]) { line([[x,z],[1.26,z]]); dot([1.30,z],1.3); }
  },
  // Attention: the words of a sentence, and how far each looks back.
  10({ line, dot }) {
    const at = span(9,-1.25,1.25), low = .34;
    line([[-1.42,low],[1.42,low]],.6);
    for (const [from, to, bold] of [[0,2,.6],[1,2,.6],[1,4,.6],[2,5,1],[0,7,.5],[4,5,.6],[3,8,.6],[5,8,1.4],[6,7,.6],[7,8,.6]]) {
      const middle = (at[from]+at[to])/2, half = abs(at[to]-at[from])/2;
      line(ring(middle,low,1,24,0,PI).map(([x, z]) => [middle+(x-middle)*half,low+(z-low)*half**.8*.98]),bold);
    }
    at.forEach((x, i) => dot([x,low],i===8 ? 1.6 : 1.1));
  }
};
