// The reading panel: an exhibit's case study or study notes, opened beside it without leaving the museum.
// A case study is the project's own page, fetched and shown as it is, so the two can never disagree.
const make = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
// Pages already asked for, by address. A failed one is forgotten, so asking again tries again.
const pages = new Map();
function page(url) {
  if (!pages.has(url)) {
    const asked = fetch(url).then(response => {
      if (!response.ok) throw new Error(response.status);
      return response.text();
    }).then(text => new DOMParser().parseFromString(text, "text/html").querySelector("main .page") || Promise.reject(new Error("no page")));
    asked.catch(() => pages.delete(url));
    pages.set(url, asked);
  }
  return pages.get(url);
}
// As the site does (assets/js/site.js): on a phone a wide chart gives way to the narrow drawing it carries. The one
// not in use waits in the template, so turning the phone swaps them back.
const phone = matchMedia("(max-width: 600px)");
function fit(figure) {
  const body = figure.querySelector(".chart-body"), shown = body?.querySelector("svg");
  const holder = figure.querySelector("template.chart-narrow")?.content, other = holder?.querySelector("svg");
  if (!shown || !other || figure.classList.contains("is-narrow") === phone.matches) return;
  // A reader on one of the bars stays on that bar in the other drawing.
  const row = shown.contains(document.activeElement) && document.activeElement.closest(".mark")?.dataset.sourceRow;
  shown.replaceWith(other);
  holder.append(shown);
  if (row) other.querySelector(`.mark[data-source-row="${row}"]`)?.focus();
  figure.classList.toggle("is-narrow", phone.matches);
  const label = (body.getAttribute("aria-label") || "").replace(/, scrollable$/, "");
  body.setAttribute("aria-label", label+(phone.matches ? "" : ", scrollable"));
}
// A copy of the page's article, with its addresses made whole and what only works on the page itself left out. It is
// put right before it joins this page: Safari starts fetching pictures at once, from wherever they then point.
function article(source, url) {
  const copy = source.cloneNode(true), whole = value => new URL(value, url).href;
  copy.querySelectorAll("script,.back,.project-pager,.page-toc,.chart-tools,.chart-return").forEach(node => node.remove());
  copy.querySelectorAll("figure.chart").forEach(fit);
  copy.querySelectorAll("svg.icon").forEach(icon => {
    const id = icon.querySelector("use")?.getAttribute("href");
    if (!id || !document.querySelector(id)) icon.remove();
  });
  // The site hands a video its still picture as it scrolls near.
  copy.querySelectorAll("video[data-poster]").forEach(video => video.setAttribute("poster", video.dataset.poster));
  for (const name of ["src","href","poster"]) {
    copy.querySelectorAll("["+name+"]").forEach(node => {
      const value = node.getAttribute(name);
      if (!value.startsWith("#")) node.setAttribute(name, whole(value));
    });
  }
  copy.querySelectorAll("[srcset]").forEach(node => {
    node.setAttribute("srcset", node.getAttribute("srcset").split(",").map(part => {
      const [address, size] = part.trim().split(/\s+/);
      return whole(address)+(size ? " "+size : "");
    }).join(", "));
  });
  copy.querySelectorAll("a[href]").forEach(link => {
    // The project's own pages open here; everything else gets a tab of its own, so the museum stays open.
    if (link.getAttribute("href").startsWith("#") || inside(link.href)) return;
    link.target = "_blank";
    link.rel = "noopener";
  });
  return document.importNode(copy, true);
}
const site = new URL("../../projects/", import.meta.url);
const inside = href => href.startsWith(site.href) && /\.html(#.*)?$/.test(href);
const bare = href => href.split("#")[0];

// models: the studies' own drawing (assets/js/emergence.js). enterSky(i) leaves the museum for study i.
export function createReader(gallery, models, { enterSky, hold, diagram }) {
  const back = make("button", { className:"reader-back", textContent:"← Back", hidden:true });
  const full = make("a", { className:"reader-full", textContent:"Open full page ↗", target:"_blank", rel:"noopener" });
  const close = make("button", { className:"reader-close", textContent:"Close" });
  const body = make("div", { className:"reader-body", tabIndex:0, autofocus:true });
  const panel = make("dialog", { className:"reader" }, make("div", { className:"reader-bar" }, back, full, close), body);
  gallery.after(panel);
  // The addresses read since the panel opened, so an appendix leads back to its case study.
  let trail = [], turn = 0;
  const show = (...content) => { body.replaceChildren(...content); body.scrollTop = 0; };
  function name(title) { panel.setAttribute("aria-label", title); }
  async function read(url, title) {
    const mine = ++turn;
    back.hidden = trail.length < 2;
    full.hidden = false;
    full.href = url;
    if (title) name(title);
    // A page already here is shown at once; a slow one says what it is waiting for.
    const waiting = setTimeout(() => { if (mine === turn) show(make("p", { className:"reader-note", role:"status", textContent:"Opening "+(title || "the page")+"…" })); }, 120);
    try {
      const copy = article(await page(bare(url)), url);
      if (mine !== turn || !panel.open) return;
      const figure = diagram?.(bare(url));
      if (figure) copy.querySelector("h1")?.after(figure);
      show(copy);
      name(copy.querySelector("h1")?.textContent.trim() || title);
      const place = url.split("#")[1];
      if (place) jump(place);
      body.focus({ preventScroll:true });
    } catch {
      if (mine !== turn || !panel.open) return;
      const again = make("button", { className:"btn primary", textContent:"Try again" });
      again.onclick = () => read(url, title);
      show(make("div", { className:"reader-note", role:"alert" }, make("p", { textContent:(title || "This page")+" did not load. Check the connection and try again, or open the full page." }), again));
    } finally { clearTimeout(waiting); }
  }
  // As in any page: a name it does not have goes nowhere, and no name goes to the top.
  function jump(id) {
    if (!id) { body.scrollTop = 0; return; }
    try { id = decodeURIComponent(id); } catch { /* Not an encoded name, so it is looked for as it is written. */ }
    body.querySelector("#"+CSS.escape(id))?.scrollIntoView({ block:"start" });
  }
  function draw(canvas, study, i) {
    const css = getComputedStyle(document.documentElement), pen = canvas.getContext("2d");
    const plain = matchMedia("(forced-colors: active)").matches;
    // The notes have no tilt to turn, so they draw their own copy at a set one and leave the page's figure as it was.
    const paths = study.notes ? models.runs(i).map(path => path.map(sample => [...sample])) : models.runs(i);
    if (study.notes) models.tiltPaths(paths, study.notes.tilt);
    const bounds = models.boundsOf(study, paths), unit = 640/(canvas.clientWidth || 640);
    canvas.width = 1280; canvas.height = 810;
    pen.setTransform(2, 0, 0, 2, 0, 0);
    for (const strip of [false, true]) paths.forEach((path, k) => {
      let at;
      pen.beginPath();
      path.forEach((sample, j) => { at = models.place(sample, j, path.length, bounds, strip); pen.lineTo(...at); });
      const ink = name => plain ? css.color : css.getPropertyValue(name).trim();
      pen.strokeStyle = ink(k ? "--point" : "--brand");
      // A run by itself is marked in the accent colour, as in the page's own figure and as the caption says.
      pen.fillStyle = ink(k || paths.length===1 ? "--point" : "--brand");
      pen.globalAlpha = .9;
      pen.lineWidth = (strip ? 1.1 : .82)*unit;
      pen.stroke();
      pen.globalAlpha = 1;
      pen.beginPath(); pen.arc(...at, 3.3*unit, 0, 2*Math.PI); pen.fill();
    });
  }
  function notes(i) {
    const study = models.studies[i];
    turn++;
    trail = [];
    back.hidden = full.hidden = true;
    name(study.title);
    const canvas = make("canvas", { role:"img", ariaLabel:study.title+", complete" });
    const sums = document.createElementNS("http://www.w3.org/1998/Math/MathML", "math");
    sums.setAttribute("display", "block");
    const term = (tag, text, ...children) => {
      const node = document.createElementNS(sums.namespaceURI, tag);
      if (text) node.textContent = text;
      node.append(...children);
      return node;
    };
    sums.append(term("mtable", "", ...study.equations.map((sum, k) => term("mtr", "",
      term("mtd", "", term("mover", "", term("mi", "xyz"[k]), term("mo", "˙"))), term("mtd", "", term("mo", "=")), term("mtd", "", term("mtext", sum))))));
    sums.firstChild.setAttribute("columnalign", "right center left");
    const sky = make("button", { className:"btn primary", textContent:"See it in the sky" });
    sky.onclick = () => { panel.close(); enterSky(i); };
    show(make("div", { className:"page" },
      make("h1", { className:"page-title", textContent:study.title }),
      make("p", { textContent:(study.notes || study).intro }),
      make("figure", {}, canvas, make("figcaption", { textContent:(study.notes || study).caption })),
      make("h2", { textContent:"Equations" }), sums,
      make("h2", { textContent:"Method" }),
      make("p", { textContent:study.method+" Fourth-order Runge–Kutta, step "+study.dt+"; time is in model units." }),
      make("div", { className:"actions" }, sky)));
    draw(canvas, study, i);
    body.focus({ preventScroll:true });
  }
  back.onclick = () => { trail.pop(); read(trail.at(-1)); };
  close.onclick = () => panel.close();
  // A press on the museum beside the panel goes back to it.
  let pressed;
  panel.onpointerdown = event => { pressed = event.target === panel; };
  panel.onclick = event => {
    if (event.target === panel && pressed) return panel.close();
    const link = event.target.closest(".reader-body a[href]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute("href");
    if (href.startsWith("#")) { event.preventDefault(); jump(href.slice(1)); return; }
    if (!inside(link.href)) return;
    event.preventDefault();
    if (bare(link.href) === bare(trail.at(-1))) {
      const place = link.href.split("#")[1];
      if (place !== undefined) jump(place);
      return;
    }
    // A page already on the way here is gone back to, so its tabs can be switched without end.
    const before = trail.findIndex(url => bare(url) === bare(link.href));
    if (before >= 0) trail.length = before;
    trail.push(link.href);
    read(link.href, link.textContent.trim());
  };
  panel.addEventListener("close", () => {
    turn++;
    // The page leaves with the panel, and is let go of once that has slid away.
    Promise.allSettled(panel.getAnimations().map(slide => slide.finished)).then(() => { if (!panel.open) body.replaceChildren(); });
    hold(false);
    // Safari leaves focus nowhere after a mouse press, so it is handed back to what opened the panel.
    if (gallery.open && !gallery.contains(document.activeElement)) opener?.focus({ preventScroll:true });
  });
  gallery.addEventListener("close", () => panel.close());
  phone.addEventListener("change", () => body.querySelectorAll("figure.chart").forEach(fit));
  let opener;
  const open = () => { opener = document.activeElement; hold(true); if (!panel.open) panel.showModal(); };
  return {
    get open() { return panel.open; },
    close: () => panel.close(),
    // Ask for a page a moment early, as a pointer or the keyboard reaches its link.
    expect: url => { if (!navigator.connection?.saveData) page(bare(url)).catch(() => {}); },
    read(url, title) { trail = [url]; open(); read(url, title); },
    notes(i) { open(); notes(i); }
  };
}
