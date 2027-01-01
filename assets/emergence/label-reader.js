// A second impression of a physical print, from its original drawing commands. Never enlarge a crop of the 3D view.
import { typefaces } from "./lettering.js";

export function readLabels(gallery, walk, labels, first) {
  const panel = document.createElement("dialog");
  panel.className = "label-reader";
  panel.setAttribute("aria-label","Exhibit labels");
  const make = (tag, parent, text = "") => {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  };
  const bar = make("div",panel);
  bar.className = "label-bar";
  const count = make("span",bar);
  const previous = make("button",bar,"←"), next = make("button",bar,"→");
  previous.setAttribute("aria-label","Previous label");
  next.setAttribute("aria-label","Next label");
  previous.hidden = next.hidden = labels.length === 1;
  const zoom = make("button",bar,"Zoom"), close = make("button",bar,"Close");
  close.className = "label-close";
  const body = make("div",panel), paper = make("div",body), canvas = make("canvas",paper);
  body.className = "label-body";
  paper.className = "label-paper";
  paper.tabIndex = 0;
  paper.setAttribute("role","region");
  paper.setAttribute("aria-label","Exhibit detail");
  canvas.setAttribute("aria-hidden","true");
  const text = make("div",body);
  text.className = "label-text";
  text.setAttribute("aria-live","polite");
  let index = first;
  function paint() {
    const { print } = labels[index];
    if (paper.hidden) return;
    canvas.width = 2000;
    canvas.height = Math.ceil(canvas.width*print.h/print.w);
    const ctx = canvas.getContext("2d");
    ctx.scale(2,2);
    print.draw(ctx,1000,1000*print.h/print.w);
  }
  function magnify(on) {
    zoom.setAttribute("aria-pressed",String(on));
    paper.classList.toggle("enlarged",on);
    paper.scrollLeft = 0;
  }
  function show(step) {
    index = (index+step+labels.length)%labels.length;
    count.textContent = (index+1)+" / "+labels.length;
    text.replaceChildren();
    const { notes, slug, series, rates, dt } = labels[index];
    zoom.hidden = paper.hidden = Boolean(slug || series);
    text.classList.toggle("origin",Boolean(slug || series));
    if (slug || series) make("small",text,series || "About the project");
    make("h2",text,labels[index].title);
    for (const note of notes) make("p",text,note);
    if (rates) {
      const method = make("details",text);
      make("summary",method,"How the curve is drawn");
      make("p",method,"Each line gives the rate of change of one variable. The museum follows all three together using fourth-order Runge–Kutta steps of "+dt+" model time units.");
      for (const rate of rates) make("div",method,rate);
    }
    if (slug) {
      const source = make("a",text,"Read the project study");
      source.href = "projects/"+slug+".html";
      source.setAttribute("aria-label","Read the project study in a new tab");
      source.target = "_blank";
      source.rel = "noopener";
    }
    magnify(false);
    paint();
    body.scrollTop = 0;
  }
  previous.onclick = () => show(-1);
  next.onclick = () => show(1);
  zoom.onclick = () => magnify(!paper.classList.contains("enlarged"));
  close.onclick = () => panel.close();
  const leave = () => panel.close();
  panel.onclose = () => {
    gallery.removeEventListener("close",leave);
    panel.remove();
    walk.hold(false);
  };
  show(0);
  gallery.addEventListener("close",leave);
  document.body.append(panel);
  panel.showModal();
  walk.hold(true);
  typefaces().then(() => { if (panel.open) paint(); });
}
