// The owner's own simulators, the real ones, running behind the glass of the museum's computers: the Wave Laboratory on the
// Tide hall's pier (helm.js) and Langton's ant by the way into the lattice (anthill.js). Each is a site of its own, so it
// lies in a frame, which is made when it is asked for in the terminal and taken away again when the visitor leaves it.
// Nothing of it loads before.
const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const waves = { kind:"waves", name:"Wave Laboratory", short:"Wave Lab", home:"Tide hall", filling:"Filling the tank…" };
// The ant's glass keeps the colours of Morningstar's terminal, which it opens from. The sea's are in scope.css.
const night = `
.lab.ants {
  border-color: #cbb58d; color: #eee8f8; background: #0a0720; box-shadow: inset 0 0 0 2px #1b1533,0 0 0 2px #7d6a48,0 26px 90px #000a,0 0 120px #f472b63d;
  & .lab-bar { background: #120e2a; border-bottom-color: #3a3168; & i { background: #f9a8d4; box-shadow: 0 0 10px #f9a8d4; } & a { background: #1a1438; border-color: #3a3168; } & .lab-close { background: #f9a8d4; border-color: #f9a8d4; color: #1b1035; } }
}
@media (hover: hover) { .lab.ants .lab-bar { & a:hover { background: #261d50; } & .lab-close:hover { background: #fbcfe8; } } }`;
export const ants = { kind:"ants", name:"Langton’s ant simulator", short:"Langton’s ant", home:"the lattice", filling:"Letting the ant out…", styles:night };

// what: which of them, in words.
export function createLab(gallery, address, what = waves) {
  if (what.styles) document.head.append(make("style", { textContent:what.styles }));
  const close = make("button", { type:"button", className:"lab-close", textContent:"Exit to "+what.home });
  const link = make("a", { href:address, target:"_blank", rel:"noopener", textContent:"Own tab" });
  link.setAttribute("aria-label", "Open the "+what.name+" in a tab of its own");
  const word = make("p", { className:"lab-word" }), glass = make("div", { className:"lab-glass" }, word);
  word.setAttribute("role", "status");
  const panel = make("dialog", { className:"lab "+what.kind }, make("div", { className:"lab-bar" }, make("i", { ariaHidden:"true" }), make("h2", { textContent:what.short }), link, close), glass);
  panel.setAttribute("aria-label", what.name+", on the computer in "+(what === waves ? "the " : "")+what.home);
  (gallery.parentNode.querySelector(".reader") ?? gallery).after(panel);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let spot, opener, done, frame, late, growing, visit, asking;
  // The glass grows out of the machine on the desk. spot: its place in the window, or nothing.
  const small = () => {
    const box = panel.getBoundingClientRect();
    if (!spot || !box.width) return { opacity:0, transform:"scale(.96)" };
    return { opacity:.2, transform:"translate("+(spot.x-box.left-box.width/2)+"px,"+(spot.y-box.top-box.height/2)+"px) scale("+Math.max(.06, spot.r/box.height)+")" };
  };
  async function load() {
    const own = visit = {};
    word.textContent = what.filling;
    // Until the answer has come, the link would still open the laboratory the browser has kept.
    link.style.visibility = "hidden";
    // A frame says nothing when its page cannot be had, and would show the browser's own error behind the glass.
    // Asking anew also puts the laboratory that is published now in place of any the browser has kept. It may keep one for
    // ten minutes, and would run that in the frame after an update.
    // On the live site the laboratory shares the museum's address, so a missing page says so; from anywhere else only a lost connection does.
    // A server that never answers counts as one that cannot be reached.
    const ask = asking = new AbortController(), limit = setTimeout(() => ask.abort(), 12000);
    try {
      const answer = await fetch(address, { mode:"no-cors", cache:"reload", signal:ask.signal });
      if (answer.type !== "opaque" && !answer.ok) throw new Error(answer.status);
    } catch {
      if (visit !== own) return;
      link.style.visibility = "";
      word.textContent = "The "+what.name+" could not be reached. Check the connection and try again.";
      return;
    } finally {
      clearTimeout(limit);
    }
    if (visit !== own) return;
    link.style.visibility = "";
    frame = make("iframe", { src:address, title:what === waves ? "Wave Laboratory simulator" : what.name, allow:"fullscreen" });
    frame.onload = () => {
      clearTimeout(late);
      word.textContent = "";
      frame?.classList.add("ready");
    };
    late = setTimeout(() => { word.textContent = "This is taking a while. If nothing comes, check the connection, or try it in its own tab."; }, 12000);
    glass.append(frame);
  }
  close.onclick = () => panel.close();
  // In its own tab it has the device to itself, so the one here stops.
  link.onclick = () => panel.close();
  panel.addEventListener("close", () => {
    clearTimeout(late);
    asking?.abort();
    growing?.cancel();
    frame?.remove();
    frame = visit = undefined;
    const after = done;
    done = undefined;
    after?.();
    if (gallery.open && !gallery.contains(document.activeElement)) (opener?.checkVisibility?.() === false ? gallery.querySelector(".walk") : opener)?.focus({ preventScroll:true });
  });
  gallery.addEventListener("close", () => panel.close());

  // at: where the machine is in the window. then(): what to do once the visitor leaves it.
  return (at, then) => {
    if (panel.open) return;
    if (!gallery.open) return then();
    spot = at;
    done = then;
    opener = gallery.contains(document.activeElement) ? document.activeElement : gallery.querySelector(".sail");
    panel.showModal();
    close.focus({ preventScroll:true });
    load();
    if (!calm.matches) growing = panel.animate([small(), { opacity:1, transform:"none" }], { duration:380, easing:"cubic-bezier(.2,.8,.2,1)" });
  };
}
