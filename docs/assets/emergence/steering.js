// The case study replays the sweep, where every layer used the same prompt and strength.
// The dome's curated examples can use other settings. Never mix those with these controls.
import { layers, neurons } from "./planetarium.js?v=1c6785ae5a";

export function steering(stories, star, load) {
  const layer = Math.floor(star/neurons), neuron = star%neurons;
  const { text, plain } = stories.openings[stories.opening], { counts } = stories;
  const panel = document.createElement("section");
  panel.className = "steering";
  panel.setAttribute("aria-label","Steering a story");
  panel.innerHTML = `
    <style>
      .steering { margin: 18px 0 32px; border-block: 1px solid var(--rule); padding-block: 18px; }
      .steering p { margin: 0 0 14px; line-height: 1.5; }
      .steering .circuit { background: #09182c; color: #c5e4ff; border-radius: 16px; padding: 14px; }
      .steering .circuit header { display:flex; flex-wrap: wrap; justify-content: space-between; gap:4px; font: 600 14px/1.5 var(--sans); }
      .steering svg { display:block; width:100%; max-width: 480px; margin: 6px auto; }
      .steering .modes { display:flex; gap:6px; }
      .steering button { cursor:pointer; min-width:0; flex:1; min-height:44px; background: transparent; color:inherit; font:600 14px/1.25 var(--sans); border:1px solid #7185a0; border-radius:9px; padding:4px; }
      .steering button[aria-pressed=true] { background:#ffe1a0; border-color:#ffe1a0; color:#142036; }
      .steering button:focus-visible { outline-color:#fff; }
      .steering .output { font: 450 1.25rem/1.35 var(--serif); overflow-wrap:anywhere; margin-block:18px; }
      .steering .output span { color:var(--accent); }
      .steering .explain { font-size: .94rem; }
      @media (forced-colors:active) {
        .steering button[aria-pressed=true] { outline:3px double Highlight; }
        .steering svg { forced-color-adjust:none; background:#09182c; }
      }
      @media (prefers-reduced-motion:no-preference) {
        .steering .signal { stroke-dasharray:1; animation: steer-path .55s ease-out; }
        @keyframes steer-path { from { stroke-dashoffset:1; } }
      }
    </style>
    <p>TinyStories-8M writes children’s stories. Each star is one of its 8,192 neurons. Steering adds more of one neuron’s signal as the model writes. Compare three recordings with the same opening.</p>
    <div class="circuit">
      <header><span>Layer ${layer} · Neuron ${neuron}</span><span>8 layers × 1,024</span></header>
      <svg viewBox="0 0 340 144" role="img"></svg>
      <div class="modes" role="group" aria-label="Compare recorded continuations">
        <button type="button">No push</button><button type="button">Steer</button><button type="button">Random</button>
      </div>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <p class="output"><bdi></bdi> <span></span></p>
      <p class="explain"></p>
    </div>
    <p>The diagram sketches a few neurons per layer. Its lines illustrate the push, not measured connections. The dome’s handpicked stories can use different settings.</p>
    <p>A repeated-word test found themes in ${counts.themeNeurons}% of neuron pushes and ${counts.themeControls}% of random pushes. Of ${counts.above} neurons that beat every control in their layer, only ${counts.held} beat 95% of fresh controls on new prompts.</p>`;
  panel.querySelector("bdi").textContent = text;
  const diagram = panel.querySelector("svg"), buttons = [...panel.querySelectorAll("button")];
  const output = panel.querySelector(".output span"), explain = panel.querySelector(".explain");
  const notes = [
    "No push. Read the original continuation, then choose Steer to replay the same opening.",
    "Steered. The gold dot marks the selected neuron. Its output direction changes the signal used to predict the next word.",
    "Random control. A push of the same size goes in a random direction at the same layer. A vivid ending alone can be misleading."
  ];
  let revision = 0;
  async function select(mode) {
    const own = ++revision;
    buttons.forEach((button,i) => button.setAttribute("aria-pressed",String(i===mode)));
    network(diagram, layer, neuron, mode);
    if (!mode) {
      output.textContent = plain;
      explain.textContent = notes[0];
      return;
    }
    output.textContent = "Loading recording…";
    explain.textContent = "";
    try {
      const ring = await load(layer);
      if (own !== revision) return;
      // Keep the control fixed so switching back and forth gives a repeatable comparison.
      output.textContent = mode===1 ? ring.neurons[neuron][1] : ring.random[0][2];
      explain.textContent = notes[mode];
    } catch {
      if (own === revision) output.textContent = "Recording unavailable. Press the same button to retry.";
    }
  }
  buttons.forEach((button,i) => { button.onclick = () => select(i); });
  select(0);
  return panel;
}

// One column per layer. The highlighted point sits at the selected neuron's relative height.
function network(svg, layer, neuron, mode) {
  const x = i => 23+42*i, y = j => 12+14*j;
  const at = x(layer), level = y(7*neuron/(neurons-1));
  const accent = mode===2 ? "#7ef3e0" : "#ffe1a0";
  let lines = "", dots = "", signal = "";
  for (let i=0;i<layers;i++) {
    dots += `<text x="${x(i)}" y="138" font-size="15" text-anchor="middle" fill="${i===layer ? accent : "#b6cedf"}">${i}</text>`;
    for (let j=0;j<8;j++) {
      if (i) for (const k of [j,(j*3+i)%8])
        lines += `M${x(i-1)} ${y(k)}L${x(i)} ${y(j)}`;
      dots += `<circle cx="${x(i)}" cy="${y(j)}" r="2.9" fill="${i===layer ? "#fff2cf" : "#a4c9e3"}"/>`;
    }
  }
  if (mode) {
    const start = mode===1 ? level : 61;
    for (const j of [1,4,6]) signal += `M${at} ${start} Q${at+14} ${y(j)} ${Math.min(336,x(layer+1))} ${y(j)}`;
  }
  svg.setAttribute("aria-label",`Network schematic, layer ${layer}. ${["Neuron "+neuron+" selected, no push.","Steering neuron "+neuron+".","Random direction, no individual neuron."][mode]}`);
  svg.innerHTML = `<rect x="${at-16}" y="2" width="32" height="118" rx="14" fill="${accent}" opacity=".12"/>
    <path d="${lines}" stroke="#6599bf" stroke-opacity=".32" fill="none"/>
    <path class="signal" pathLength="1" d="${signal}" stroke="${accent}" stroke-width="2" fill="none"/>${dots}
    ${mode===2 ? `<path d="M${at-9} 61l9 -9 9 9 -9 9Z" fill="${accent}"/>` :
      `<circle cx="${at}" cy="${level}" r="8" fill="${mode ? accent : "#09182c"}" stroke="${accent}" stroke-width="2"/>`}`;
}
