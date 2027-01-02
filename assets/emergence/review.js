// The review desk of the sorting hall, in use: a visitor who has sat down goes through the papers on it (cases.js), says
// what each one is and stamps it, as the person does whom the Digital Mailroom asks when it is not sure. The papers are
// written for the museum. It loads the first time somebody takes the chair.
import { cases } from "./cases.js";
import { kinds, tints } from "./mailroom.js";
const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const one = ["a contract","correspondence","a merger agreement","an insurance claim","a corporate record"];
const styles = `
.review {
  --ink: #2a2433; --soft: #5b5160; --rule: #cdb78f; --teal: #0f5c64; --red: #a8261c;
  box-sizing: border-box; width: min(980px,calc(100vw - 40px)); max-width: none; max-height: calc(100dvh - 40px); margin: auto; padding: 0;
  border: 1px solid #7d5a32; border-radius: 10px; overflow: hidden; color: var(--ink); background: #f3e7cf; font: 16px/1.5 var(--sans,system-ui,sans-serif);
  box-shadow: 0 0 0 8px #3b2114,0 0 0 9px #c98d45,0 26px 90px #000c;
}
.review[open] { display: grid; grid-template: auto minmax(0,1fr) auto / minmax(0,1.08fr) minmax(0,1fr); }
.review::backdrop { background: #04081559; }
.review-bar { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 22px; border-bottom: 1px solid var(--rule); }
.review-bar h2 { margin: 0; font: 500 23px/1.2 var(--serif,Georgia,serif); letter-spacing: -.01em; }
.review-bar .count { color: var(--soft); white-space: nowrap; }
.review-bar button { white-space: nowrap; }
.review button { box-sizing: border-box; min-height: 44px; padding: 8px 14px; border: 1px solid #a98a5a; border-radius: 8px; background: #fffaf0; color: inherit; font: inherit; cursor: pointer; }
.review button:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.review-bar button { margin-left: auto; }
.review-paper { position: relative; margin: 20px 10px 20px 22px; padding: 20px 30px 14px; display: flex; flex-direction: column; overflow: auto; background: #fffaf0; box-shadow: 0 0 0 1px #e2d3b2,0 2px 3px #5b3a1826,0 10px 26px -8px #5b3a1870; }
.review-paper .from { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 16px; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 2px solid var(--teal); font-size: 14px; line-height: 1.5; color: var(--soft); }
.review-paper .from b { color: var(--teal); font-size: 15px; font-weight: 650; }
.review-paper .from.filed { border: 0; padding: 0; margin-bottom: 4px; justify-content: flex-end; font-weight: 600; }
.review-paper h4 { margin: 0 0 12px; font: 500 27px/1.16 var(--serif,Georgia,serif); letter-spacing: -.012em; color: var(--ink); text-wrap: balance; }
.review-paper .under { margin: -8px 0 4px; color: var(--soft); }
.review-paper:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.review-text { font-size: 15px; line-height: 1.5; }
.review-text > * { margin: 0 0 11px; }
.review-text p { text-wrap: pretty; }
.review-text h5 { margin: 12px 0 6px; font: 500 18px/1.25 var(--serif,Georgia,serif); color: var(--ink); }
.review-text .clause { display: grid; grid-template-columns: 2.1em minmax(0,1fr); font-variant-numeric: tabular-nums; }
.review-text dl { display: grid; grid-template-columns: max-content minmax(0,1fr); gap: 3px 16px; }
.review-text:has(table) dt { min-width: 7.6em; }
.review-text :is(dt,dd) { margin: 0; padding: 0; }
.review-text dt { color: var(--soft); font-weight: 400; }
.review-text dd { font-weight: 600; overflow-wrap: anywhere; }
.review-text table { display: table; width: 100%; margin-block: 12px; border-collapse: collapse; font-size: inherit; color: inherit; background: none; font-variant-numeric: tabular-nums; }
.review-text :is(th,td) { padding: 5px 8px; border: 0; border-bottom: 1px solid var(--rule); background: none; color: inherit; font-weight: 400; text-align: right; }
.review-text :is(th,td):first-child { text-align: left; }
.review-text thead th { background: #e3ece6; color: var(--teal); font-weight: 600; }
.review-text tfoot :is(th,td) { border-top: 2px solid var(--ink); border-bottom: 0; font-weight: 650; }
.review-text blockquote { margin-inline: 0; padding: 2px 0 2px 14px; border: 0; border-left: 3px solid #b98a45; background: none; color: var(--soft); font: 400 17px/1.4 var(--serif,Georgia,serif); }
.review-text .signed { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 18px; }
.review-text .signed p { flex: 1 1 130px; max-width: 240px; margin: 0; color: var(--soft); font-size: 14px; line-height: 1.4; }
.review-text .signed b { display: block; margin-bottom: 4px; padding: 0 4px 2px; border-bottom: 1px solid var(--ink); color: #27407a; font: italic 500 21px/1.3 var(--serif,Georgia,serif); }
.review-paper .made { margin: 8px 0 0; padding-top: 10px; border-top: 1px solid var(--rule); color: var(--soft); font-size: 14px; line-height: 1.4; }
.review-paper .place { flex: 1; display: grid; place-items: center end; min-height: 62px; padding: 4px 4px 0; }
.review-paper .stamp { padding: 7px 18px 6px; border: 3px solid currentColor; outline: 1.5px solid currentColor; outline-offset: -8px; border-radius: 3px; color: #a8261c; opacity: .86; font: 700 20px/1.25 var(--sans,system-ui,sans-serif); text-align: center; text-transform: uppercase; letter-spacing: .09em; rotate: -5deg; pointer-events: none; mix-blend-mode: multiply; }
.review-side { display: flex; flex-direction: column; gap: 12px; padding: 20px 22px 20px 12px; overflow: auto; }
.review-side h3 { margin: 0; font: 500 28px/1.15 var(--serif,Georgia,serif); letter-spacing: -.012em; color: var(--ink); text-wrap: balance; }
.review-side p { margin: 0; }
.review-side .doubt { color: var(--soft); }
.review-kinds { display: grid; gap: 7px; }
.review-kinds button { display: flex; align-items: center; gap: 10px; text-align: left; }
.review-kinds i { flex: none; width: 14px; height: 20px; border-radius: 2px; border: 1px solid #0005; background: var(--hue); }
.review-kinds [aria-pressed="true"] { border-color: var(--red); box-shadow: inset 0 0 0 2px var(--red); font-weight: 600; }
.review-kinds .right::after { content: "the museum’s answer"; margin-left: auto; color: var(--teal); font-size: 14px; font-weight: 600; }
.review-said { min-height: 5.2em; }
.review-said strong { color: var(--teal); }
.review-foot { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 10px 22px; border-top: 1px solid var(--rule); }
.review-foot span { flex: 1; color: var(--soft); font-size: 14px; line-height: 1.35; }
.review .next { background: var(--teal); border-color: var(--teal); color: #fff; font-weight: 600; }
@media (hover: hover) { .review button:not(.next):hover { background: #f8ecd2; border-color: var(--teal); } .review .next:hover { background: #0b474e; } }
@media (max-width: 700px), (max-height: 480px) {
  .review { width: calc(100vw - 20px); max-height: calc(100dvh - 20px); box-shadow: 0 0 0 5px #3b2114,0 0 0 6px #c98d45,0 26px 90px #000c; }
}
@media (max-width: 700px) {
  .review[open] { grid-template: auto minmax(0,1fr) auto / minmax(0,1fr); }
  .review-body { overflow-y: auto; }
  .review-bar { padding: 6px 8px 6px 14px; gap: 10px; }
  .review-bar h2 { font-size: 20px; white-space: nowrap; }
  .review-bar .count { font-size: 14px; }
  .review-paper { margin: 12px 14px; padding: 18px 18px 14px; overflow: visible; }
  .review-paper h4 { font-size: 25px; }
  .review-side { padding: 4px 14px 14px; overflow: visible; }
  .review-foot { padding: 8px 14px; }
}
/* On the narrowest phones the count goes under the name. */
@media (max-width: 359px) { .review-bar { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 0 10px; & .count { grid-row: 2; } & button { grid-area: 1 / 2 / 3; } } }
/* A paper that is longer than the desk scrolls, and what it says at its foot stays in sight. */
@media (min-width: 701px) { .review-body { display: contents; } .review-paper .made { position: sticky; bottom: -14px; padding-bottom: 14px; margin-bottom: -14px; background: #fffaf0; } }
@media print { .review[open] { display: none; } }`;

// The parts of a paper as a page has them (cases.js).
const cells = (tag, [name,...sums], scope) => make("tr", {}, make("th", { scope }, name), ...sums.map(sum => make(tag, tag === "th" ? { scope } : {}, sum)));
const set = {
  fields:rows => make("dl", {}, ...rows.flatMap(([name,said]) => [make("dt", {}, name),make("dd", {}, said)])),
  table:({ columns, rows, total }) => make("table", {}, make("thead", {}, cells("th",columns,"col")), make("tbody", {}, ...rows.map(row => cells("td",row,"row"))), make("tfoot", {}, cells("td",total,"row"))),
  heading:said => make("h5", {}, said),
  quote:said => make("blockquote", {}, said),
  text:said => make("p", {}, said),
  signed:names => make("div", { className:"signed" }, ...names.map(([name,role]) => make("p", {}, make("b", {}, name), role)))
};
function part(piece) {
  if (piece.clause) return make("p", { className:"clause" }, make("span", {}, piece.clause), make("span", {}, make("b", {}, piece.name)," "+piece.text));
  const [what] = Object.keys(piece);
  return set[what](piece[what]);
}

// show(k, stamp): what lies on the desk in the room. sound(name): what the stamp sounds like there. asleep(): it was closed.
export function createReview(gallery, { show, sound, asleep }) {
  document.head.append(make("style", { id:"review-styles", textContent:styles }));
  const marks = cases.map(() => null);
  let at = 0, opener, settled = false;
  const count = make("span", { className:"count" }), close = make("button", { type:"button", textContent:"Put away" });
  const from = make("p", {}), head = make("h4", {}), under = make("p", { className:"under" }), text = make("div", { className:"review-text" }), made = make("p", { className:"made", textContent:"Not a real record. Every name in it is made up." });
  const stamp = make("div", { className:"stamp", hidden:true, ariaHidden:"true" });
  const sheet = make("div", { className:"review-paper", tabIndex:0 }, from, head, under, text, make("div", { className:"place" }, stamp), made);
  sheet.setAttribute("role", "region");
  sheet.setAttribute("aria-label", "The paper");
  const title = make("h3", {}), doubt = make("p", { className:"doubt" }), said = make("p", { className:"review-said" });
  said.setAttribute("role", "status");
  const choices = kinds.map(([name], k) => {
    const chip = make("i", { ariaHidden:"true" }), button = make("button", { type:"button" }, chip, name);
    chip.style.setProperty("--hue", "rgb("+tints[k].map(v => Math.round(v*225)).join()+")");
    button.onclick = () => mark(k);
    return button;
  });
  const shelf = make("div", { className:"review-kinds" }, ...choices);
  shelf.setAttribute("role", "group");
  shelf.setAttribute("aria-label", "What is it?");
  const side = make("div", { className:"review-side" }, title, doubt, shelf, said);
  const note = make("span", {}), next = make("button", { type:"button", className:"next" });
  const panel = make("dialog", { className:"review" },
    make("div", { className:"review-bar" }, make("h2", { textContent:"The review desk" }), count, close),
    make("div", { className:"review-body" }, sheet, side),
    make("div", { className:"review-foot" }, note, next));
  panel.setAttribute("aria-label", "The review desk");
  gallery.after(panel);

  const right = k => marks[k] === cases[k].kind;
  function turn(k) {
    at = k;
    settled = false;
    const paper = cases[k];
    count.textContent = "Paper "+(k+1)+" of "+cases.length;
    title.textContent = paper.title;
    doubt.textContent = "Why it is here: "+paper.doubt[0].toLowerCase()+paper.doubt.slice(1);
    head.textContent = paper.head;
    from.className = paper.from ? "from" : "from filed";
    from.replaceChildren(...paper.from ? [make("b", {}, paper.from[0]),paper.from[1]] : [paper.filed]);
    under.hidden = !paper.under;
    under.textContent = paper.under ?? "";
    text.replaceChildren(...paper.body.map(part));
    note.textContent = "The mailroom sends a paper here when it is not sure enough of it.";
    fill();
    sheet.scrollTop = side.scrollTop = panel.querySelector(".review-body").scrollTop = 0;
    show(k, marks[k] === null ? "" : kinds[marks[k]][0]);
  }
  function fill() {
    const mine = marks[at], { kind, tell } = cases[at];
    choices.forEach((button, k) => {
      button.setAttribute("aria-pressed", String(mine === k));
      button.classList.toggle("right", mine !== null && mine !== kind && k === kind);
    });
    stamp.hidden = mine === null;
    stamp.textContent = mine === null ? "" : kinds[mine][0];
    if (mine === null) said.textContent = "What is it? Choose a kind to stamp it.";
    else said.replaceChildren(make("strong", { textContent:right(at) ? "Yes, "+one[kind]+". " : "The museum files it as "+one[kind]+". " }), tell);
    const done = marks.every(v => v !== null);
    next.textContent = done && at === cases.length-1 ? "Start again" : "Next paper";
    if (done && !settled) {
      settled = true;
      const n = cases.filter((_, k) => right(k)).length;
      note.textContent = "All six are stamped, "+(n === cases.length ? "and all as the museum has them." : n+" of them as the museum has them.");
    }
  }
  function mark(k) {
    marks[at] = k;
    fill();
    show(at, kinds[k][0]);
    sound("stamp");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) stamp.animate([{ scale:1.7, opacity:0 },{ scale:.96, opacity:1, offset:.7 },{ scale:1, opacity:1 }],{ duration:240, easing:"ease-in" });
    // On a phone what it says lies under the buttons that were pressed.
    said.scrollIntoView({ block:"nearest" });
  }
  next.onclick = () => {
    if (next.textContent === "Start again") marks.fill(null);
    turn((at+1)%cases.length);
    sound("sheet");
    title.scrollIntoView({ block:"nearest" });
    sheet.focus({ preventScroll:true });
  };
  close.onclick = () => panel.close();
  let pressed;
  panel.onpointerdown = event => { pressed = event.target === panel; };
  panel.onclick = event => { if (event.target === panel && pressed) panel.close(); };
  panel.addEventListener("close", () => {
    asleep();
    if (gallery.open && !gallery.contains(document.activeElement)) (opener?.checkVisibility?.() ? opener : gallery.querySelector(".walk"))?.focus({ preventScroll:true });
  });
  gallery.addEventListener("close", () => panel.close());

  return () => {
    if (panel.open || !gallery.open) return;
    opener = gallery.contains(document.activeElement) ? document.activeElement : gallery.querySelector(".sail");
    turn(at);
    panel.showModal();
    sheet.focus({ preventScroll:true });
  };
}
