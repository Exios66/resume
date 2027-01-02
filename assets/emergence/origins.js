// The opening questions and design histories in projects/<slug>.qmd.
// Keep a single text for the enamel original and the reflowable gallery guide.
import { enamel, inks, line, lines, rule, serif } from "./lettering.js";

export const origins = {
  "aeroglobe":["AeroGlobe","A live tracker answers a fleeting question. Where is the plane now? AeroGlobe grew from wanting to follow yesterday’s flights. Its first recording lasted half a minute. The globe now replays a full day of volunteer observations."],
  "wave-laboratory":["Wave Laboratory","Oceanographers describe a sea by how its energy is shared among waves. Wave Laboratory began with a wish to turn those published curves into water, set a ship on it and measure how the hull moves."],
  "langtons-ant":["Langton’s Ant","In 1986 Christopher Langton described an ant whose two simple turns eventually draw a road. This simulator lets anyone retrace the same walk on a grid without edges, then change a rule and share the resulting pattern."],
  "digital-mailroom":["Digital Mailroom","Which pages deserve a second reading? This UW–Madison master’s capstone asked how to reserve costly language models for difficult documents. At the desk, the next decision is yours."],
  "neuron-atlas":["Neuron Atlas","Turning up one neuron can change a story. Would a random push do the same? Neuron Atlas grew around that comparison. Each star opens a recorded example from a small language model trained to tell stories."],
  "psychometric-digital-twin":["The Psychometric Digital Twin","Could a language model answer a questionnaire on someone else’s behalf? For PSYCH 755 at UW–Madison, the project compared simulated answers with reports from 241 people. The gaps in the mirrors give those errors a shape."],
  "loss-ledger":["Loss Ledger","How much trust should an insurer place in a forecast? Loss Ledger turns the clock back to 2007. It rebuilds estimates from the books available then and checks them against the payments made over the next nine years."],
  "telematics-risk":["Telematics Risk Model","How much should the way you drive change your insurance bill? This study used synthetic policy records to separate the value of driving data from the choice of model, then translated the predictions into five pricing tiers a regulator could review."],
  "llm-island":["LLM Island","DeepMind’s Concordia Island inspired a change of scale. Instead of studying one simulated resident, LLM Island follows a town. When food runs short, who gets blamed? The island is built to investigate that question. Results are still to come."],
  "degen-llms":["The Mandalay Bay","The resort began as a test of continuity. Could a player leave a text terminal, walk into a pixel world and find the same balance waiting? The satire gave dozens of games a shared economy and a single save format."]
};

export function origin(slug, mount = {}) {
  const [title,story] = origins[slug];
  return { ...tablet(title,story,mount,"About the project"), slug };
}

export function tablet(title,story,mount,series) {
  const w = mount.w ?? 1;
  const print = { ...mount, w, h:w*.5, light:1, draw(ctx,width,height) {
    enamel(ctx,width,height);
    line(ctx,series.toUpperCase(),68,81,23,{ apart:4,weight:600,color:"#edc589" });
    line(ctx,title,65,159,64,{ font:serif,weight:500,color:inks.cream,wide:865 });
    rule(ctx,68,186,864,"#deb87899",2);
    lines(ctx,story,68,242,31,{ wide:864,lead:1.32,color:"#eee6da" });
  } };
  return { print, title, notes:[story] };
}

// Beside the doors of the planetarium and the hall of mirrors. The planetarium's follows the tangent of its round wall.
export const upstairsLabels = {
  11:[origin("neuron-atlas",{ at:[2.90,-6.49,1.53], w:1.30, face:-.420 })],
  12:[origin("psychometric-digital-twin",{ at:[2.24,-7.01,1.52], w:1.25, face:0 })]
};

// These rooms have no assigned project. Their guide describes the rules in reef.js, pond.js and ripples.js.
const collection = (title,story) => [{ title, series:"Museum of Emergence", notes:[story] }];
export const livingLabels = {
  6:collection("A ring without a leader","Stand under the dome and follow one sardine. Each fish circles at its own speed, keeping clear of the glass and larger animals. Now let your eyes soften until you see the whole shoal. The ring endures even as the spaces between its members change."),
  7:collection("After the splash","Drop food into the koi pond. The nearest fish respond first. Others arrive late or keep swimming on their own. A single disturbance gathers a crowd, then the pull of the food fades. Watch for the moment the crowd becomes individual fish again."),
  9:collection("Where two ripples meet","Touch the pool twice. At each step, a patch of water moves toward the average height of its four neighbours. From that small exchange come widening rings, reflections and crossings. Look for the arc that travels back from the far wall.")
};
