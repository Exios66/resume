import{layers as y,neurons as m}from"./planetarium.js?v=5f1933692a";export function steering(d,s,f){const o=Math.floor(s/m),r=s%m,{text:a,plain:i}=d.openings[d.opening],{counts:c}=d,t=document.createElement("section");t.className="sweep",t.setAttribute("aria-label","Steering a story"),t.innerHTML=`
    <style>
      .sweep { margin: 18px 0 32px; border-block: 1px solid var(--rule); padding-block: 18px; }
      .sweep p { margin: 0 0 14px; line-height: 1.5; }
      .sweep .circuit { background: #09182c; color: #c5e4ff; border-radius: 16px; padding: 14px; }
      .sweep .circuit header { display:flex; flex-wrap: wrap; justify-content: space-between; gap:4px; font: 600 14px/1.5 var(--sans); }
      .sweep svg { display:block; width:100%; max-width: 480px; margin: 6px auto; }
      .sweep .modes { display:flex; gap:6px; }
      .sweep button { cursor:pointer; min-width:0; flex:1; min-height:44px; background: transparent; color:inherit; font:600 14px/1.25 var(--sans); border:1px solid #7185a0; border-radius:9px; padding:4px; }
      .sweep button[aria-pressed=true] { background:#ffe1a0; border-color:#ffe1a0; color:#142036; }
      .sweep button:focus-visible { outline-color:#fff; }
      .sweep .output { font: 450 1.25rem/1.35 var(--serif); overflow-wrap:anywhere; margin-block:18px; }
      .sweep .output span { color:var(--accent); }
      .sweep .explain { font-size: .94rem; }
      @media (forced-colors:active) {
        .sweep button[aria-pressed=true] { outline:3px double Highlight; }
        .sweep svg { forced-color-adjust:none; background:#09182c; }
      }
      @media (prefers-reduced-motion:no-preference) {
        .sweep .signal { stroke-dasharray:1; animation: steer-path .55s ease-out; }
        @keyframes steer-path { from { stroke-dashoffset:1; } }
      }
    </style>
    <p>TinyStories-8M writes children’s stories. Each star is one of its 8,192 neurons. Steering adds more of one neuron’s signal as the model writes. Compare three recordings with the same opening.</p>
    <div class="circuit">
      <header><span>Layer ${o} · Neuron ${r}</span><span>8 layers × 1,024</span></header>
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
    <p>A repeated-word test found themes in ${c.themeNeurons}% of neuron pushes and ${c.themeControls}% of random pushes. Of ${c.above} neurons that beat every control in their layer, only ${c.held} beat 95% of fresh controls on new prompts.</p>`,t.querySelector("bdi").textContent=a;const g=t.querySelector("svg"),u=[...t.querySelectorAll("button")],p=t.querySelector(".output span"),e=t.querySelector(".explain"),n=["No push. Read the original continuation, then choose Steer to replay the same opening.","Steered. The gold dot marks the selected neuron. Its output direction changes the signal used to predict the next word.","Random control. A push of the same size goes in a random direction at the same layer. A vivid ending alone can be misleading."];let h=0;async function w(l){const x=++h;if(u.forEach((b,$)=>b.setAttribute("aria-pressed",String($===l))),v(g,o,r,l),!l){p.textContent=i,e.textContent=n[0];return}p.textContent="Loading recording…",e.textContent="";try{const b=await f(o);if(x!==h)return;p.textContent=l===1?b.neurons[r][1]:b.random[0][2],e.textContent=n[l]}catch{x===h&&(p.textContent="Recording unavailable. Press the same button to retry.")}}return u.forEach((l,x)=>{l.onclick=()=>w(x)}),w(0),t}function v(d,s,f,o){const r=e=>23+42*e,a=e=>12+14*e,i=r(s),c=a(7*f/(m-1)),t=o===2?"#7ef3e0":"#ffe1a0";let g="",u="",p="";for(let e=0;e<y;e++){u+=`<text x="${r(e)}" y="138" font-size="15" text-anchor="middle" fill="${e===s?t:"#b6cedf"}">${e}</text>`;for(let n=0;n<8;n++){if(e)for(const h of[n,(n*3+e)%8])g+=`M${r(e-1)} ${a(h)}L${r(e)} ${a(n)}`;u+=`<circle cx="${r(e)}" cy="${a(n)}" r="2.9" fill="${e===s?"#fff2cf":"#a4c9e3"}"/>`}}if(o){const e=o===1?c:61;for(const n of[1,4,6])p+=`M${i} ${e} Q${i+14} ${a(n)} ${Math.min(336,r(s+1))} ${a(n)}`}d.setAttribute("aria-label",`Network schematic, layer ${s}. ${["Neuron "+f+" selected, no push.","Steering neuron "+f+".","Random direction, no individual neuron."][o]}`),d.innerHTML=`<rect x="${i-16}" y="2" width="32" height="118" rx="14" fill="${t}" opacity=".12"/>
    <path d="${g}" stroke="#6599bf" stroke-opacity=".32" fill="none"/>
    <path class="signal" pathLength="1" d="${p}" stroke="${t}" stroke-width="2" fill="none"/>${u}
    ${o===2?`<path d="M${i-9} 61l9 -9 9 9 -9 9Z" fill="${t}"/>`:`<circle cx="${i}" cy="${c}" r="8" fill="${o?t:"#09182c"}" stroke="${t}" stroke-width="2"/>`}`}
